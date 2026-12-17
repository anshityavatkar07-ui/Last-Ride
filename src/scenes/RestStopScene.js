import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { getChapterById } from '../data/chapters.js';
import { REST_STOP_DATA } from '../data/story.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { attachBikeCustomVisuals } from '../game/BikeVisualBuilder.js';
import { createButton, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class RestStopScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.REST_STOP });
  }

  init(data) {
    this.chapterId = data?.chapterId || 1;
    this.returnScene = data?.returnScene || SCENE_KEYS.LEVEL_SELECT;
    this.nextLevelId = data?.nextLevelId || null;
    this.resumeAtX = data?.resumeAtX || null;
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    const chapter = getChapterById(this.chapterId);
    const stopData = REST_STOP_DATA[this.chapterId] || REST_STOP_DATA[1];
    saveSystem.markRestStopVisited(this.chapterId);

    // 1. Scenic Roadside Background + Warm Dusk Overlay
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, stopData.bgKey).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x070a12, 0.56);

    // Roadside gravel turnout ground
    const ground = this.add.graphics();
    ground.fillStyle(0x1f242d, 0.96);
    ground.fillRect(0, 725, GAME_WIDTH, 355);
    ground.lineStyle(3, 0xf59e0b, 0.4);
    ground.beginPath();
    ground.moveTo(0, 725);
    ground.lineTo(GAME_WIDTH, 725);
    ground.strokePath();

    // 2. Campfire & Ambient Flickering Light
    const fireX = 760;
    const fireY = 735;
    const fireGlow = this.add.image(fireX, fireY - 45, 'soft_glow')
      .setScale(4.2)
      .setTint(0xff8c2b)
      .setAlpha(0.55)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.tweens.add({
      targets: fireGlow,
      alpha: 0.35,
      scale: 4.8,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Campfire logs & animated flame sprites
    const logs = this.add.graphics();
    logs.fillStyle(0x5c3a1e, 1);
    logs.fillRoundedRect(fireX - 42, fireY - 8, 84, 14, 5);
    logs.fillRoundedRect(fireX - 32, fireY - 16, 64, 12, 5);

    const flame = this.add.sprite(fireX, fireY - 36, 'vfx_sheet', 4)
      .setScale(0.52)
      .setRotation(-Math.PI / 2)
      .setTint(0xffaa33);
    flame.play('vfx_nitro');

    // 3. Motorcycle Parking Animation -> Kai Dismounting Animation!
    const bikeContainer = this.add.container(-220, 668);
    const custom = saveSystem.getData().customization;
    const bikeSprite = this.add.sprite(0, -14, 'bike_only', 0).setScale(0.84);
    bikeContainer.add(bikeSprite);
    attachBikeCustomVisuals(this, bikeContainer, custom, 'game');
    bikeContainer.setScale(1.12);

    const kaiSprite = this.add.image(430, 628, 'kai_hero').setScale(0.34).setAlpha(0);

    // Roll in & park bike, then Kai steps off beside it
    this.tweens.add({
      targets: bikeContainer,
      x: 340,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: bikeContainer,
          angle: -4,
          y: 678,
          duration: 240,
          onComplete: () => {
            this.tweens.add({
              targets: kaiSprite,
              alpha: 1,
              x: 560,
              duration: 550,
              ease: 'Quad.easeOut'
            });
          }
        });
      }
    });

    // Header
    this.add.text(80, 46, stopData.campName, {
      fontFamily: FONTS.display,
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 3
    });
    this.add.text(82, 98, `${chapter.title}  •  ROADSIDE REST STOP`, {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });

    // Right Interactive Story / Exploration Panel
    createPanel(this, 1340, 480, 960, 690, {
      fillColor: 0x0c121e,
      fillAlpha: 0.92,
      borderColor: 0x334155
    });

    this.activeTab = 'dialogue';
    this.dialogueIdx = 0;
    this.tabContent = this.add.container(0, 0);
    this.tabButtons = this.add.container(0, 0);

    this.renderTabs();
    this.renderTabContent(stopData);

    // Bottom Navigation Bar
    createButton(this, 1080, 888, 290, 62, 'REPAIR & REFUEL', () => {
      saveSystem.setNextRunBuff(true);
      audioSystem.playUpgrade();
      this.showCampToast('BIKE TUNED! +25% FUEL & SHIELD NEXT RIDE', '#4ade80');
      this.renderTabContent(stopData);
    }, { fontSize: 19 });

    createButton(this, 1520, 888, 330, 62, this.nextLevelId ? 'RESUME JOURNEY' : 'BACK TO CHAPTERS', () => {
      if (this.nextLevelId) {
        fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.nextLevelId, startAtX: this.resumeAtX });
      } else {
        fadeToScene(this, this.returnScene, { chapterId: this.chapterId });
      }
    }, { primary: true, fontSize: 20 });
  }

  renderTabs() {
    this.tabButtons.removeAll(true);
    const tabs = [
      { key: 'dialogue', label: 'CAMPFIRE TALK' },
      { key: 'diary', label: 'STORY DIARY' },
      { key: 'photos', label: 'PHOTOGRAPHS' }
    ];
    tabs.forEach((t, idx) => {
      const btn = createButton(
        this,
        1040 + idx * 290,
        195,
        265,
        50,
        t.label,
        () => {
          this.activeTab = t.key;
          this.renderTabs();
          this.renderTabContent(REST_STOP_DATA[this.chapterId] || REST_STOP_DATA[1]);
        },
        { primary: this.activeTab === t.key, fontSize: 17 }
      );
      this.tabButtons.add(btn);
    });
  }

  renderTabContent(stopData) {
    this.tabContent.removeAll(true);
    const cx = 1340;

    if (this.activeTab === 'dialogue') {
      const entry = stopData.dialogue[this.dialogueIdx % stopData.dialogue.length];
      const speaker = this.add.text(920, 275, entry.speaker, {
        fontFamily: FONTS.hud,
        fontSize: '26px',
        fontStyle: 'bold',
        color: COLORS.accentOrangeHex,
        letterSpacing: 2
      });
      const line = this.add.text(920, 325, `"${entry.line}"`, {
        fontFamily: FONTS.body,
        fontSize: '24px',
        color: '#f8fafc',
        lineSpacing: 12,
        wordWrap: { width: 820 }
      });

      const nextLineBtn = createButton(this, cx, 575, 290, 54, 'NEXT DIALOGUE', () => {
        this.dialogueIdx = (this.dialogueIdx + 1) % stopData.dialogue.length;
        this.renderTabContent(stopData);
      }, { primary: true, fontSize: 18 });

      const buffActive = saveSystem.getData().restStopData.nextRunBuff;
      const buffInfo = this.add.text(
        cx,
        665,
        buffActive ? 'REPAIR BAY STATUS: TUNED (+25% Starting Fuel & Shield Ready)' : 'Tip: Use Repair & Refuel below to prepare Shadow 07 before leaving camp.',
        {
          fontFamily: FONTS.hud,
          fontSize: '19px',
          color: buffActive ? '#4ade80' : '#94a3b8'
        }
      ).setOrigin(0.5);

      this.tabContent.add([speaker, line, nextLineBtn, buffInfo]);
      return;
    }

    if (this.activeTab === 'diary') {
      const unlocked = saveSystem.getData().restStopData.unlockedDiaryEntries;
      const title = this.add.text(920, 265, stopData.diaryTitle, {
        fontFamily: FONTS.display,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#fde68a'
      });
      const body = this.add.text(920, 320, stopData.diaryText, {
        fontFamily: FONTS.body,
        fontSize: '21px',
        color: '#e2e8f0',
        lineSpacing: 10,
        wordWrap: { width: 820 }
      });
      const countTxt = this.add.text(920, 620, `DIARY ENTRIES DISCOVERED: ${unlocked.length} / 5`, {
        fontFamily: FONTS.hud,
        fontSize: '21px',
        fontStyle: 'bold',
        color: COLORS.accentOrangeHex
      });
      this.tabContent.add([title, body, countTxt]);
      return;
    }

    // Collectible Photographs tab
    const photos = saveSystem.getData().restStopData.collectedPhotos;
    const isCollected = photos.includes(stopData.photoId);

    const frame = this.add.rectangle(cx, 415, 440, 250, 0xf8fafc).setStrokeStyle(4, 0x94a3b8);
    const photoImg = this.add.image(cx, 405, stopData.bgKey).setDisplaySize(400, 200);
    if (!isCollected) photoImg.setTint(0x334155).setAlpha(0.5);

    const pTitle = this.add.text(cx, 575, isCollected ? stopData.photoTitle : 'HIDDEN ROADSIDE PHOTOGRAPH', {
      fontFamily: FONTS.hud,
      fontSize: '22px',
      fontStyle: 'bold',
      color: isCollected ? '#fde047' : '#cbd5e1'
    }).setOrigin(0.5);

    const pCap = this.add.text(
      cx,
      622,
      isCollected ? stopData.photoCaption : 'Search the campfire supplies to recover this photograph.',
      {
        fontFamily: FONTS.body,
        fontSize: '16px',
        color: '#e2e8f0',
        align: 'center',
        wordWrap: { width: 760 }
      }
    ).setOrigin(0.5);

    const count = this.add.text(cx, 748, `PHOTOGRAPHS COLLECTED: ${photos.length} / 5`, {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#38bdf8'
    }).setOrigin(0.5);

    this.tabContent.add([frame, photoImg, pTitle, pCap, count]);

    if (!isCollected) {
      const searchBtn = createButton(this, cx, 690, 320, 52, 'COLLECT PHOTOGRAPH', () => {
        saveSystem.collectPhoto(stopData.photoId);
        audioSystem.playPickup('photo');
        this.showCampToast('PHOTOGRAPH DISCOVERED & SAVED!', '#fde047');
        this.renderTabContent(stopData);
      }, { primary: true, fontSize: 18 });
      this.tabContent.add(searchBtn);
    }
  }

  showCampToast(msg, color = '#fde047') {
    const t = this.add.text(GAME_WIDTH / 2, 130, msg, {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color,
      backgroundColor: '#090e18',
      padding: { x: 18, y: 8 }
    }).setOrigin(0.5).setDepth(90);

    this.tweens.add({
      targets: t,
      y: 100,
      alpha: 0,
      duration: 1600,
      delay: 700,
      onComplete: () => t.destroy()
    });
  }
}
