import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { getLevelById } from '../data/levels.js';
import { getChapterById } from '../data/chapters.js';
import { createButton, createCoinBadge, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.MAIN_MENU });
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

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
    vignette.fillGradientStyle(0x06090f, 0x06090f, 0x06090f, 0x06090f, 0.88, 0.15, 0.92, 0.25);
    vignette.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    const sunGlow = this.add.image(440, 260, 'soft_glow').setBlendMode(Phaser.BlendModes.ADD);
    sunGlow.setScale(6.2).setTint(0xffaa44).setAlpha(0.32);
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
        0xffd28a,
        Phaser.Math.FloatBetween(0.12, 0.42)
      );
      this.motes.push({
        sprite: mote,
        vx: Phaser.Math.FloatBetween(12, 34),
        vy: Phaser.Math.FloatBetween(-10, -2)
      });
    }

    const leftX = 130;
    this.add.text(leftX, 92, 'A MOTORCYCLE ADVENTURE', {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 6
    });

    this.add.text(leftX - 4, 120, 'LAST RIDE', {
      fontFamily: FONTS.display,
      fontSize: '102px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 8
    }).setShadow(0, 8, 'rgba(0,0,0,0.75)', 18);

    this.add.text(leftX, 236, 'BEYOND THE HORIZON', {
      fontFamily: FONTS.hud,
      fontSize: '34px',
      fontStyle: 'bold',
      color: '#fde68a',
      letterSpacing: 9
    }).setShadow(0, 3, 'rgba(0,0,0,0.8)', 8);

    const accentBar = this.add.graphics();
    accentBar.fillStyle(COLORS.accentOrange, 1);
    accentBar.fillRoundedRect(leftX, 294, 240, 4, 2);

    // Top-right player stats bar
    const saveData = saveSystem.getData();
    createCoinBadge(this, GAME_WIDTH - 165, 68, saveData.coins);

    const statsPill = this.add.graphics();
    statsPill.fillStyle(0x0e131e, 0.85);
    statsPill.fillRoundedRect(GAME_WIDTH - 690, 42, 395, 52, 26);
    statsPill.lineStyle(1.5, 0x334155, 0.9);
    statsPill.strokeRoundedRect(GAME_WIDTH - 690, 42, 395, 52, 26);
    const photoCount = saveData.restStopData?.collectedPhotos?.length || 0;
    this.add.text(
      GAME_WIDTH - 492,
      68,
      `★ ${saveSystem.getTotalStars()}/45  •  PHOTOS ${photoCount}/5  •  BEST STUNT ${saveData.stuntRecords.bestStuntScore}`,
      {
        fontFamily: FONTS.hud,
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#e2e8f0'
      }
    ).setOrigin(0.5);

    const btnX = leftX + 190;
    const continueId = saveSystem.getContinueLevelId();
    const contLevel = getLevelById(continueId);
    const contChapter = getChapterById(contLevel.chapterId);

    const startAudioAndMusic = () => {
      audioSystem.ensureContext();
      audioSystem.startMusic(1);
    };

    createButton(this, btnX, 372, 380, 68, saveData.introSeen ? 'PLAY NEW RIDE' : 'PLAY STORY', () => {
      startAudioAndMusic();
      if (!saveData.introSeen) {
        fadeToScene(this, SCENE_KEYS.STORY, { mode: 'opening', targetLevelId: 1 });
      } else {
        fadeToScene(this, SCENE_KEYS.STORY, { mode: 'chapter_intro', chapterId: 1, targetLevelId: 1 });
      }
    }, { primary: true, fontSize: 25 });

    createButton(this, btnX, 456, 380, 68, 'CONTINUE', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.GAME, { levelId: continueId });
    }, {
      fontSize: 22,
      sublabel: `Ch.${contChapter.id} • Lv.${contLevel.id}: ${contLevel.name}`
    });

    createButton(this, btnX, 540, 380, 68, 'ENDLESS HIGHWAY', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.ENDLESS_MENU);
    }, { fontSize: 22, sublabel: `Best: ${saveData.endlessRecords.bestDistance} m` });

    createButton(this, btnX, 624, 380, 64, 'GARAGE', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.GARAGE);
    }, { fontSize: 22, sublabel: 'Customize & Upgrade' });

    createButton(this, btnX, 704, 380, 64, 'CHAPTERS & CAMPS', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.LEVEL_SELECT);
    }, { fontSize: 22, sublabel: '15 Stages • Rest Stops' });

    createButton(this, btnX, 784, 380, 60, 'SETTINGS', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.SETTINGS);
    }, { fontSize: 20 });

    createButton(this, leftX + 120, 868, 240, 48, 'WATCH PROLOGUE', () => {
      startAudioAndMusic();
      fadeToScene(this, SCENE_KEYS.STORY, { mode: 'opening', targetLevelId: 1, replayOnly: true });
    }, { fontSize: 16 });

    this.add.text(leftX, GAME_HEIGHT - 56, '"The road doesn\'t end where the map ends. Find me beyond the horizon."', {
      fontFamily: FONTS.display,
      fontSize: '20px',
      fontStyle: 'italic',
      color: '#cbd5e1'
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
