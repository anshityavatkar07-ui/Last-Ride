import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { getLevelById } from '../data/levels.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { getComputedBikeStats } from '../data/upgrades.js';
import { getRivalProfile } from '../data/rivals.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { PIXELS_PER_METER, TerrainSystem } from '../game/TerrainSystem.js';
import { MotorcyclePhysics } from '../game/MotorcyclePhysics.js';
import { TrackBuilder } from '../game/TrackBuilder.js';
import { HudOverlay } from '../game/HudOverlay.js';
import { RivalController } from '../game/RivalController.js';
import { StuntSystem } from '../game/StuntSystem.js';
import { WeatherSystem } from '../game/WeatherSystem.js';
import { CameraSystem } from '../game/CameraSystem.js';
import { TouchControls } from '../ui/TouchControls.js';
import { createButton, createPanel, fadeInScene, fadeToScene } from '../ui/UIComponents.js';

const ENDLESS_WEATHER_CYCLE = ['clear', 'fog', 'rain', 'thunderstorm', 'sandstorm', 'snow'];

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.GAME });
  }

  init(data) {
    this.isEndless = Boolean(data?.isEndless);
    this.levelId = data?.levelId || 1;
    this.startAtX = data?.startAtX || null;
    this.level = getLevelById(this.levelId);
    const chId = this.isEndless ? (data?.chapterId || 1) : this.level.chapterId;
    this.chapter = getChapterById(chId);

    if (this.isEndless) {
      // Configure endless baseline parameters from chosen starting chapter
      this.level = {
        ...this.level,
        id: 0,
        name: `Endless: ${this.chapter.shortName}`,
        fuelRate: 2.35,
        hillAmp: 118,
        hillFreq: 0.0028,
        steepness: 1.25,
        obstaclePool: ['rock', 'boulder', 'crate', 'barrier', 'cone', 'oil_spill', 'broken_bridge', 'ramp', 'spikes', 'fallen_tree'],
        rivalId: null,
        checkpoints: 0
      };
    }
  }

  create() {
    fadeInScene(this);
    audioSystem.ensureContext();
    audioSystem.startMusic(this.chapter.id);
    audioSystem.startEngine();

    const saveData = saveSystem.getData();
    this.bikeStats = getComputedBikeStats(saveData.upgrades, saveData.customization);
    this.terrain = new TerrainSystem(this, this.level, this.chapter, { isEndless: this.isEndless });

    // Three-layer parallax environment
    this.createParallax();

    // Camera & Atmospheric Weather & Stunt Systems
    this.cameraSystem = new CameraSystem(this, this.terrain.worldWidth);
    const startWeather = this.isEndless
      ? (this.chapter.id === 3 ? 'rain' : this.chapter.id === 4 ? 'snow' : this.chapter.id === 2 ? 'sandstorm' : 'clear')
      : (this.level.weatherSchedule?.[0]?.type || 'clear');
    this.weatherSystem = new WeatherSystem(this, startWeather);
    this.stuntSystem = new StuntSystem(this, this.cameraSystem);

    // Populate track
    this.track = new TrackBuilder(this, this.terrain, this.level, { isEndless: this.isEndless });
    this.track.build();
    this.terrain.drawAroundCamera(0, true);

    // Player motorcycle physics
    this.bike = new MotorcyclePhysics(this, this.terrain, this.bikeStats, this.chapter, {
      weatherSystem: this.weatherSystem,
      cameraSystem: this.cameraSystem,
      stuntSystem: this.stuntSystem,
      isEndless: this.isEndless
    });
    this.bike.onCrashCallback = (reason) => this.handleCrash(reason);

    // Apply Rest Stop repair/refuel buff if prepared
    if (saveSystem.consumeNextRunBuff()) {
      this.bike.fuel = Math.min(this.bikeStats.fuelCapacity * 1.25, this.bike.fuel + 25);
      this.bike.invulnTimer = 3.0;
      this.showFloatingToast('REST STOP TUNE-UP ACTIVE!', '#4ade80');
    }

    // Resume at Checkpoint / Rest Stop X if provided
    let initialCheckpointsHit = 0;
    if (!this.isEndless && this.startAtX && this.startAtX > this.terrain.startX) {
      this.bike.x = this.startAtX;
      this.bike.y = this.terrain.getY(this.startAtX) - 52;
      this.bike.setCheckpoint(this.startAtX);
      for (const cp of this.track.checkpoints) {
        if (cp.x <= this.startAtX + 40) {
          cp.triggered = true;
          initialCheckpointsHit += 1;
          cp.banner.setFillStyle(0x16a34a);
          cp.glow.setFillStyle(0x4ade80);
        }
      }
      if (this.track.restStopSpot && this.startAtX >= this.track.restStopSpot.x) {
        this.track.restStopSpot.used = true;
      }
    }

    // Rival AI on rival / boss stages
    this.rival = !this.isEndless && this.level.rivalId
      ? new RivalController(
          this,
          this.terrain,
          this.level.rivalId,
          this.bikeStats.maxSpeedPx,
          this.chapter.friction,
          this.level.isBossRace
        )
      : null;

    // HUD & Multi-touch Mobile Controls
    this.hud = new HudOverlay(this, this.level, this.chapter, this.bikeStats, { isEndless: this.isEndless });
    this.touchControls = new TouchControls(this);

    // Controls
    this.setupControls();

    // Intro banners & Boss/Rival cinematic
    this.raceIntroActive = false;
    if (!this.isEndless && this.rival) {
      this.showRivalIntroCinematic();
    } else if (!this.isEndless && this.level.isTutorial) {
      this.showTutorialBanner();
    } else {
      this.showStageIntroBanner();
    }

    // Gameplay session state
    this.elapsedTime = 0;
    this.coinsCollected = 0;
    this.keysCollected = 0;
    this.checkpointsHit = initialCheckpointsHit;
    this.nearMisses = 0;
    this.stageFinished = false;
    this.weatherStepIdx = 0;
    this.lastEndlessBiomeIdx = 0;
    this.restPromptBanner = this.add.text(GAME_WIDTH / 2, 132, 'ROADSIDE CAMP AHEAD — PRESS [E] TO ENTER REST STOP', {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#fde68a',
      backgroundColor: '#0b1019',
      padding: { x: 18, y: 8 }
    }).setOrigin(0.5).setScrollFactor(0).setDepth(104).setVisible(false);

    this.events.once('shutdown', () => {
      this.time.timeScale = 1.0;
      audioSystem.stopEngine();
    });
  }

  createParallax() {
    this.bgFar = this.add.tileSprite(GAME_WIDTH / 2, 430, GAME_WIDTH + 120, 960, this.chapter.farKey)
      .setScrollFactor(0)
      .setDepth(1);

    this.skyAtmosphere = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH + 120, GAME_HEIGHT + 120, this.chapter.skyTint, 0.05)
      .setScrollFactor(0)
      .setDepth(2);

    this.bgMid = this.add.tileSprite(GAME_WIDTH / 2, 520, GAME_WIDTH + 120, 620, this.chapter.midKey)
      .setScrollFactor(0)
      .setDepth(4);

    const fgTint = this.chapter.id === 3 ? 0x334155 : (this.chapter.id === 4 ? 0xcbd5e1 : 0xffffff);
    this.bgFg = this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT - 68, GAME_WIDTH + 120, 240, 'fg_roadside')
      .setScrollFactor(0)
      .setTint(fgTint)
      .setAlpha(0.88)
      .setDepth(45);
  }

  setupControls() {
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT
    });

    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.SPACE
    ]);

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.stageFinished && !this.bike.crashed) {
        this.pauseGame();
      }
    });
  }

  showRivalIntroCinematic() {
    const profile = getRivalProfile(this.level.rivalId);
    this.raceIntroActive = true;

    const overlay = this.add.container(0, 0).setScrollFactor(0).setDepth(115);
    const shade = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050810, 0.72);
    const card = createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 920, 360, {
      fillColor: 0x0d1424,
      fillAlpha: 0.96,
      borderColor: profile.bikeTint
    });

    const badge = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 125,
      this.level.isBossRace ? `CHAPTER ${this.chapter.id} BOSS CHALLENGE` : 'RIVAL DUEL',
      {
        fontFamily: FONTS.hud,
        fontSize: '22px',
        fontStyle: 'bold',
        color: profile.accentHex,
        letterSpacing: 5
      }
    ).setOrigin(0.5);

    const name = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 72, `${profile.name.toUpperCase()} — ${profile.title}`, {
      fontFamily: FONTS.display,
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);

    const style = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16, profile.personality, {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#cbd5e1'
    }).setOrigin(0.5);

    const quote = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, profile.quote, {
      fontFamily: FONTS.display,
      fontSize: '22px',
      fontStyle: 'italic',
      color: '#fde68a',
      wordWrap: { width: 780 },
      align: 'center'
    }).setOrigin(0.5);

    const goBtn = createButton(this, GAME_WIDTH / 2, GAME_HEIGHT / 2 + 122, 260, 52, 'RACE NOW [SPACE]', () => {
      dismiss();
    }, { primary: true, fontSize: 18 });

    overlay.add([shade, card, badge, name, style, quote, goBtn]);

    const dismiss = () => {
      if (!this.raceIntroActive) return;
      this.raceIntroActive = false;
      this.tweens.add({
        targets: overlay,
        alpha: 0,
        duration: 280,
        onComplete: () => overlay.destroy()
      });
    };

    this.input.keyboard.once('keydown-SPACE', dismiss);
    this.time.delayedCall(2800, dismiss);
  }

  showTutorialBanner() {
    const box = this.add.container(GAME_WIDTH / 2, 190).setScrollFactor(0).setDepth(95);
    const bg = this.add.graphics();
    bg.fillStyle(0x0b101a, 0.88);
    bg.fillRoundedRect(-470, -56, 940, 112, 14);
    bg.lineStyle(2, COLORS.accentOrange, 0.9);
    bg.strokeRoundedRect(-470, -56, 940, 112, 14);

    const t1 = this.add.text(0, -24, 'CONTROLS & STUNT GUIDE — SILENT VALLEY', {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 2
    }).setOrigin(0.5);

    const t2 = this.add.text(
      0,
      16,
      'D/RIGHT: Throttle  •  A/LEFT: Brake  •  SPACE: Jump  •  W/S: Flips & Wheelies  •  SHIFT: Nitro',
      {
        fontFamily: FONTS.body,
        fontSize: '17px',
        color: '#f1f5f9'
      }
    ).setOrigin(0.5);

    box.add([bg, t1, t2]);
    this.time.delayedCall(7000, () => {
      this.tweens.add({ targets: box, alpha: 0, y: 165, duration: 600, onComplete: () => box.destroy() });
    });
  }

  showStageIntroBanner() {
    const banner = this.add.container(GAME_WIDTH / 2, 185).setScrollFactor(0).setDepth(95);
    const bg = this.add.graphics();
    bg.fillStyle(0x0b101a, 0.85);
    bg.fillRoundedRect(-360, -48, 720, 96, 14);
    bg.lineStyle(2, COLORS.accentOrange, 0.9);
    bg.strokeRoundedRect(-360, -48, 720, 96, 14);

    const title = this.add.text(
      0,
      -14,
      this.isEndless ? 'ENDLESS HIGHWAY — GO THE DISTANCE' : `LEVEL ${this.level.id}: ${this.level.name.toUpperCase()}`,
      { fontFamily: FONTS.display, fontSize: '27px', fontStyle: 'bold', color: '#ffffff' }
    ).setOrigin(0.5);

    const obj = this.add.text(
      0,
      22,
      this.isEndless ? 'Chain stunts, near-misses, and fuel cans as weather evolves!' : this.level.objective,
      { fontFamily: FONTS.body, fontSize: '17px', color: '#fde68a' }
    ).setOrigin(0.5);

    banner.add([bg, title, obj]);
    this.time.delayedCall(3400, () => {
      this.tweens.add({ targets: banner, alpha: 0, duration: 500, onComplete: () => banner.destroy() });
    });
  }

  showFloatingToast(text, color = '#fde047') {
    this.toastSlot = ((this.toastSlot || 0) + 1) % 3;
    const startY = 360 + this.toastSlot * 38;
    const toast = this.add.text(GAME_WIDTH / 2, startY, text, {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color,
      stroke: '#090d16',
      strokeThickness: 5
    }).setOrigin(0.5).setScrollFactor(0).setDepth(104);

    this.tweens.add({
      targets: toast,
      y: startY - 40,
      alpha: 0,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => toast.destroy()
    });
  }

  pauseGame() {
    this.time.timeScale = 1.0;
    this.scene.pause();
    this.scene.launch(SCENE_KEYS.PAUSE, {
      levelId: this.levelId,
      isEndless: this.isEndless,
      chapterId: this.chapter.id,
      levelName: this.isEndless ? 'Endless Highway' : `${this.chapter.shortName} — ${this.level.name}`
    });
  }

  update(_, delta) {
    const dt = delta / 1000;
    const cam = this.cameras.main;

    this.weatherSystem.update(dt, this.terrain, cam.scrollX, this.bike.x, this.bike.grounded);

    if (this.stageFinished || this.bike.crashed || this.raceIntroActive) {
      return;
    }

    this.elapsedTime += dt;

    const touchInput = this.touchControls.getInputState();
    const input = {
      accelerate: this.keys.d.isDown || this.keys.right.isDown || touchInput.accelerate,
      brake: this.keys.a.isDown || this.keys.left.isDown || touchInput.brake,
      leanForward: this.keys.w.isDown || this.keys.up.isDown || touchInput.leanForward,
      leanBack: this.keys.s.isDown || this.keys.down.isDown || touchInput.leanBack,
      nitro: this.keys.shift.isDown || touchInput.nitro,
      jumpJustPressed: Phaser.Input.Keyboard.JustDown(this.keys.space) || touchInput.jumpJustPressed
    };

    // Update Bike Physics
    this.bike.update(dt, input);

    // Update Rival Physics
    if (this.rival) {
      this.rival.update(
        dt,
        this.elapsedTime,
        this.bike,
        this.track.obstacles,
        this.weatherSystem.getPhysicsModifiers()
      );
    }

    // Update Cinematic Camera
    this.cameraSystem.update(dt, this.bike, this.bikeStats.maxSpeedPx);

    // Stream endless terrain & prune behind camera
    if (this.isEndless) {
      this.track.generateEndlessAhead(this.bike.x + 3600);
      this.track.pruneBehind(cam.scrollX - 900);
    }

    // Draw terrain & parallax
    this.terrain.drawAroundCamera(cam.scrollX);
    this.bgFar.tilePositionX = cam.scrollX * 0.14;
    this.bgFar.y = 430 - cam.scrollY * 0.12;
    this.bgMid.tilePositionX = cam.scrollX * 0.38;
    this.bgMid.y = 520 - cam.scrollY * 0.3;
    this.bgFg.tilePositionX = cam.scrollX * 1.12;
    this.bgFg.y = GAME_HEIGHT - 68 - cam.scrollY * 0.55;

    // Collisions & Rest Stop check
    this.checkCollectibles();
    this.checkObstacles();
    this.checkCheckpoints();
    this.checkRestStopPrompt();

    // Dynamic Weather Transitions
    const distMeters = Math.max(0, (this.bike.x - this.terrain.startX) / PIXELS_PER_METER);
    if (this.isEndless) {
      const stageIdx = Math.floor(distMeters / 650);
      if (stageIdx > this.lastEndlessBiomeIdx) {
        this.lastEndlessBiomeIdx = stageIdx;
        const nextWeather = ENDLESS_WEATHER_CYCLE[stageIdx % ENDLESS_WEATHER_CYCLE.length];
        this.weatherSystem.setWeather(nextWeather, true);
      }
    } else if (this.level.weatherSchedule?.length) {
      const progress = (this.bike.x - this.terrain.startX) / (this.terrain.finishX - this.terrain.startX);
      for (const step of this.level.weatherSchedule) {
        if (progress >= step.at && step.type !== this.weatherSystem.currentType && step.at > this.weatherStepIdx) {
          this.weatherStepIdx = step.at;
          this.weatherSystem.setWeather(step.type, true);
        }
      }
    }

    // Update HUD
    const progress = this.isEndless
      ? 0
      : (this.bike.x - this.terrain.startX) / (this.terrain.finishX - this.terrain.startX);
    const rivalProgress = this.rival
      ? (this.rival.x - this.terrain.startX) / (this.terrain.finishX - this.terrain.startX)
      : null;

    const endlessScore = Math.floor(distMeters * 10 + this.stuntSystem.totalStuntScore + this.coinsCollected * 2);

    this.hud.update({
      speedPx: Math.max(0, this.bike.vx),
      fuel: this.bike.fuel,
      nitro: this.bike.nitro,
      health: this.bike.health,
      progress,
      rivalProgress,
      playerAhead: this.rival ? this.bike.x >= this.rival.x : true,
      coins: this.coinsCollected,
      checkpointsHit: this.checkpointsHit,
      elapsedTime: this.elapsedTime,
      distanceMeters: distMeters,
      endlessScore
    });

    if (!this.isEndless && this.bike.x >= this.terrain.finishX) {
      this.handleVictory();
    }
  }

  checkRestStopPrompt() {
    const spot = this.track.restStopSpot;
    if (!spot || spot.used) {
      this.restPromptBanner?.setVisible(false);
      return;
    }
    const dist = Math.abs(this.bike.x - spot.x);
    this.restPromptBanner?.setVisible(dist < 380);
    if (dist < 320 && Phaser.Input.Keyboard.JustDown(this.keys.e)) {
      spot.used = true;
      this.restPromptBanner?.setVisible(false);
      audioSystem.playClick();
      fadeToScene(this, SCENE_KEYS.REST_STOP, {
        chapterId: this.chapter.id,
        returnScene: SCENE_KEYS.LEVEL_SELECT,
        nextLevelId: this.levelId,
        resumeAtX: spot.x + 180
      });
    }
  }

  checkCollectibles() {
    const bx = this.bike.x;
    const by = this.bike.y;
    for (let i = 0; i < this.track.collectibles.length; i++) {
      const item = this.track.collectibles[i];
      if (item.collected) continue;
      if (Math.abs(item.x - bx) < 76 && Math.abs(item.y - by) < 74) {
        item.collected = true;
        this.tweens.killTweensOf([item.sprite, item.glow]);

        if (item.type === 'coin') {
          this.coinsCollected += 10;
          audioSystem.playCoin();
        } else if (item.type === 'fuel') {
          this.bike.fuel = Math.min(this.bikeStats.fuelCapacity, this.bike.fuel + 36);
          audioSystem.playPickup('fuel');
          this.showFloatingToast('+FUEL REFUELED', '#fca5a5');
        } else if (item.type === 'nitro') {
          this.bike.nitro = Math.min(this.bikeStats.nitroCapacity, this.bike.nitro + 42);
          audioSystem.playPickup('nitro');
          this.showFloatingToast('+NITRO CHARGED', '#38bdf8');
        } else if (item.type === 'key') {
          this.keysCollected += 1;
          this.coinsCollected += 50;
          audioSystem.playPickup('key');
          this.showFloatingToast('MYSTERY KEY FOUND! (+50 COINS)', '#fde047');
        }

        this.tweens.add({
          targets: [item.sprite, item.glow],
          y: item.y - 55,
          scale: 1.4,
          alpha: 0,
          duration: 240,
          onComplete: () => {
            item.sprite.destroy();
            item.glow.destroy();
          }
        });
      }
    }
  }

  checkObstacles() {
    const bx = this.bike.x;
    const by = this.bike.y + 8;
    for (let i = 0; i < this.track.obstacles.length; i++) {
      const obs = this.track.obstacles[i];
      if (obs.hit || obs.cfg.isRamp) continue;

      const dx = Math.abs(obs.x - bx);
      const dy = Math.abs(obs.y - by);

      if (dx < obs.radiusX + 44 && dy < obs.radiusY + 34) {
        obs.hit = true;

        if (obs.cfg.isOil) {
          this.bike.oilSlipTimer = 1.6;
          this.bike.vx *= obs.cfg.slow;
          audioSystem.playBrake();
          this.showFloatingToast('OIL SLICK!', '#cbd5e1');
          continue;
        }

        this.bike.vx *= obs.cfg.slow;
        if (obs.cfg.breakable) {
          this.tweens.add({
            targets: obs.sprite,
            x: obs.sprite.x + 180,
            y: obs.sprite.y - 110,
            angle: 260,
            alpha: 0,
            duration: 460,
            ease: 'Quad.easeOut'
          });
        }
        this.bike.applyDamage(obs.cfg.dmg, `Hit ${obs.kind.replace('_', ' ')}!`);
      } else if (!obs.nearMissed && bx > obs.x + 48 && bx < obs.x + 125 && dy < 130 && this.bike.vx > 320) {
        // Near-Miss bonus for cleanly jumping over or skimming past an unhit obstacle at speed!
        obs.nearMissed = true;
        this.nearMisses += 1;
        this.bike.nitro = Math.min(this.bikeStats.nitroCapacity, this.bike.nitro + 6);
        this.stuntSystem.registerNearMiss();
      }
    }
  }

  checkCheckpoints() {
    for (let i = 0; i < this.track.checkpoints.length; i++) {
      const cp = this.track.checkpoints[i];
      if (!cp.triggered && this.bike.x >= cp.x) {
        cp.triggered = true;
        this.checkpointsHit += 1;
        this.bike.setCheckpoint(cp.x);
        this.bike.fuel = Math.min(this.bikeStats.fuelCapacity, this.bike.fuel + 18);
        this.bike.health = Math.min(100, this.bike.health + 12);

        cp.banner.setFillStyle(0x16a34a);
        cp.glow.setFillStyle(0x4ade80);

        audioSystem.playCheckpoint();
        this.showFloatingToast(`CHECKPOINT ${i + 1} REACHED`, '#4ade80');
      }
    }
  }

  handleCrash(reason) {
    if (this.stageFinished) return;
    this.stageFinished = true;
    this.time.timeScale = 1.0;

    const distMeters = Math.max(0, (this.bike.x - this.terrain.startX) / PIXELS_PER_METER);
    const stuntSummary = this.stuntSystem.getSummary();
    saveSystem.recordStuntRun(stuntSummary);

    const stuntCoins = stuntSummary.stuntCoins;
    const earned = this.coinsCollected + stuntCoins;
    if (earned > 0) saveSystem.addCoins(earned);

    const endlessScore = Math.floor(distMeters * 10 + stuntSummary.stuntScore + this.coinsCollected * 2);
    if (this.isEndless) {
      saveSystem.recordEndlessRun({
        distance: distMeters,
        score: endlessScore,
        stuntScore: stuntSummary.stuntScore
      });
    }

    this.time.delayedCall(950, () => {
      this.scene.start(SCENE_KEYS.RESULT, {
        victory: false,
        isEndless: this.isEndless,
        chapterId: this.chapter.id,
        levelId: this.levelId,
        checkpointX: !this.isEndless && this.checkpointsHit > 0 ? this.bike.lastCheckpointX : null,
        reason,
        timeTaken: this.elapsedTime,
        distanceMeters: distMeters,
        totalDistance: this.isEndless ? Math.round(distMeters) : this.level.distanceMeters,
        coinsEarned: earned,
        stuntSummary,
        endlessScore,
        nearMisses: this.nearMisses,
        keysFound: this.keysCollected,
        rivalName: this.rival ? this.rival.profile.name : null
      });
    });
  }

  handleVictory() {
    if (this.stageFinished) return;
    this.stageFinished = true;
    this.cameraSystem.triggerFinishCinematic();
    audioSystem.updateEngine(0, false, false, true);
    audioSystem.playVictory();

    const beatRival = this.rival ? (!this.rival.finished || this.elapsedTime <= this.rival.finishTime) : true;
    const [t3, t2] = this.level.starTimes;
    let stars = 1;
    if (this.elapsedTime <= t2) stars = 2;
    if (this.elapsedTime <= t3 && beatRival) stars = 3;

    const stuntSummary = this.stuntSystem.getSummary();
    saveSystem.recordStuntRun(stuntSummary);

    const rivalBonus = beatRival && this.rival ? (this.level.isBossRace ? 120 : 60) : 0;
    const totalCoinsEarned = this.coinsCollected + this.level.rewardCoins + stuntSummary.stuntCoins + rivalBonus;
    saveSystem.addCoins(totalCoinsEarned);

    if (this.keysCollected > 0) {
      saveSystem.addMysteryKey(this.keysCollected);
    }
    saveSystem.recordLevelComplete(this.levelId, {
      stars,
      time: this.elapsedTime,
      coins: this.coinsCollected
    });

    this.time.delayedCall(750, () => {
      this.time.timeScale = 1.0;
      this.scene.start(SCENE_KEYS.RESULT, {
        victory: true,
        isEndless: false,
        levelId: this.levelId,
        timeTaken: this.elapsedTime,
        distanceMeters: this.level.distanceMeters,
        totalDistance: this.level.distanceMeters,
        coinsEarned: this.coinsCollected,
        rewardCoins: this.level.rewardCoins + rivalBonus,
        stuntSummary,
        nearMisses: this.nearMisses,
        stars,
        keysFound: this.keysCollected,
        beatRival,
        rivalName: this.rival ? this.rival.profile.name : null
      });
    });
  }
}
