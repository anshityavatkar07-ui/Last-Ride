import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { getLevelById } from '../data/levels.js';
import { getChapterById } from '../data/chapters.js';
import { createButton, createCoinBadge, createPanel, fadeInScene, fadeToScene } from '../ui/UIComponents.js';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.MAIN_MENU });
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    // Prevent any landing-screen click from bleeding through into MainMenuScene buttons
    const landing = document.getElementById('landing-screen');
    if (landing && !landing.classList.contains('hidden')) {
      this.input.enabled = false;
      window.addEventListener(
        'last-ride-launched',
        () => {
          setTimeout(() => {
            if (this.scene.isActive()) this.input.enabled = true;
          }, 360);
        },
        { once: true }
      );
    }

    const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg');
    bg.setDisplaySize(GAME_WIDTH * 1.04, GAME_HEIGHT * 1.04);
    this.tweens.add({
      targets: bg,
      scaleX: bg.scaleX * 1.03,
      scaleY: bg.scaleY * 1.03,
      x: GAME_WIDTH / 2 - 14,
      duration: 9000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const vignette = this.add.graphics();
    vignette.fillGradientStyle(0x111820, 0x111820, 0x111820, 0x111820, 0.9, 0.16, 0.94, 0.25);
    vignette.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const sunGlow = this.add.image(440, 260, 'soft_glow').setBlendMode(Phaser.BlendModes.ADD);
    sunGlow.setScale(6.2).setTint(THEME.colors.racingOrange).setAlpha(0.32);
    this.tweens.add({
      targets: sunGlow,
      alpha: 0.46,
      scale: 6.8,
      duration: 3400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.motes = [];
    for (let i = 0; i < 28; i++) {
      const mote = this.add.circle(
        Phaser.Math.Between(40, GAME_WIDTH - 40),
        Phaser.Math.Between(40, GAME_HEIGHT - 40),
        Phaser.Math.FloatBetween(1.5, 3.8),
        THEME.colors.warmGold,
        Phaser.Math.FloatBetween(0.14, 0.44)
      );
      this.motes.push({
        sprite: mote,
        vx: Phaser.Math.FloatBetween(12, 34),
        vy: Phaser.Math.FloatBetween(-10, -2)
      });
    }

    const leftX = 120;
    this.add.text(leftX, 82, 'A MOTORCYCLE ADVENTURE', {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 6
    });

    this.add.text(leftX - 4, 110, 'LAST RIDE', {
      fontFamily: FONTS.display,
      fontSize: '102px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex,
      letterSpacing: 8
    }).setShadow(0, 8, 'rgba(0,0,0,0.75)', 18);

    this.add.text(leftX, 226, 'BEYOND THE HORIZON', {
      fontFamily: FONTS.hud,
      fontSize: '34px',
      fontStyle: 'bold',
      color: THEME.colors.warmGoldHex,
      letterSpacing: 9
    }).setShadow(0, 3, 'rgba(0,0,0,0.8)', 8);

    const accentBar = this.add.graphics();
    accentBar.fillStyle(THEME.colors.racingOrange, 1);
    accentBar.fillRoundedRect(leftX, 284, 260, 4, 2);

    // Top-Right Player Profile & Coin Balance
    const saveData = saveSystem.getData();
    createCoinBadge(this, GAME_WIDTH - 165, 68, saveData.coins);

    createPanel(this, GAME_WIDTH - 515, 68, 440, 62, {
      fillColor: THEME.colors.deepCharcoal,
      fillAlpha: 0.9,
      borderColor: 0x3b4d5a,
      radius: 31
    });
    const photoCount = saveData.restStopData?.collectedPhotos?.length || 0;
    this.add.text(
      GAME_WIDTH - 515,
      68,
      `RIDER KAI  •  ★ ${saveSystem.getTotalStars()}/45  •  PHOTOS ${photoCount}/5`,
      {
        fontFamily: FONTS.hud,
        fontSize: '19px',
        fontStyle: 'bold',
        color: THEME.colors.softCreamHex
      }
    ).setOrigin(0.5);

    const btnX = leftX + 195;
    const continueId = saveSystem.getContinueLevelId();
    const contLevel = getLevelById(continueId);
    const contChapter = getChapterById(contLevel.chapterId);

    const startAudioAndMusic = () => {
      audioSystem.ensureContext();
      audioSystem.startMusic(1);
    };

    createButton(this, btnX, 368, 390, 68, 'CONTINUE', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.GAME, { levelId: continueId });
    }, {
      primary: true,
      fontSize: 25,
      sublabel: `Ch.${contChapter.id} • Lv.${contLevel.id}: ${contLevel.name}`
    });

    createButton(this, btnX, 452, 390, 64, 'NEW GAME', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.STORY, { mode: 'opening', targetLevelId: 1 });
    }, { fontSize: 22, sublabel: 'Prologue & Chapter 1' });

    createButton(this, btnX, 532, 390, 64, 'ENDLESS HIGHWAY', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.ENDLESS_MENU);
    }, { fontSize: 22, sublabel: `Best: ${saveData.endlessRecords.bestDistance} m` });

    createButton(this, btnX, 612, 390, 64, 'GARAGE', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.GARAGE);
    }, { fontSize: 22, sublabel: 'Customize & Upgrade' });

    createButton(this, btnX, 692, 390, 64, 'CHAPTERS', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.CHAPTER_SELECT);
    }, { fontSize: 22, sublabel: '5 Regions • 15 Stages' });

    createButton(this, btnX, 772, 390, 60, 'SETTINGS', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.SETTINGS);
    }, { fontSize: 20 });

    createButton(this, leftX + 125, 862, 250, 48, 'WATCH PROLOGUE', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.STORY, { mode: 'opening', targetLevelId: 1, replayOnly: true });
    }, { fontSize: 16 });

    this.add.text(leftX, GAME_HEIGHT - 54, '"The road doesn\'t end where the map ends. Find me beyond the horizon."', {
      fontFamily: FONTS.display,
      fontSize: '20px',
      fontStyle: 'italic',
      color: THEME.colors.softCreamHex
    }).setAlpha(0.85);

    this.input.once('pointerdown', () => startAudioAndMusic());
  }

  update(_, delta) {
    const dt = delta / 1000;
    for (const m of this.motes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      if (m.sprite.x > GAME_WIDTH + 10) m.sprite.x = -10;
      if (m.sprite.y < -10) m.sprite.y = GAME_HEIGHT + 10;
    }
  }
}
