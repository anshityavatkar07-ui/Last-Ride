import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { getLevelById } from '../data/levels.js';
import { getChapterById } from '../data/chapters.js';
import { getRivalProfile } from '../data/rivals.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createPanel, fadeInScene, fadeToScene } from '../ui/UIComponents.js';

export class MissionBriefingScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.MISSION_BRIEFING });
  }

  init(data) {
    this.levelId = data?.levelId || 1;
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    const lv = getLevelById(this.levelId);
    const ch = getChapterById(lv.chapterId);

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, ch.keyArt).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, THEME.colors.deepCharcoal, 0.78);

    createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 1180, 740, {
      fillColor: THEME.colors.deepCharcoal,
      fillAlpha: 0.94,
      borderColor: THEME.colors.racingOrange
    });

    // Top Location Tag & Difficulty
    const diffNames = ['ROOKIE', 'CHALLENGING', 'HARD', 'EXPERT', 'LEGENDARY'];
    const diffColors = ['#4ade80', '#facc15', '#E78B42', '#f97316', '#ef4444'];
    const diffIdx = Math.min(4, lv.chapterId - 1);

    this.add.text(440, 225, `MISSION BRIEFING  •  ${ch.title}`, {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });

    this.add.text(1480, 225, `DIFFICULTY: ${diffNames[diffIdx]}`, {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      fontStyle: 'bold',
      color: diffColors[diffIdx],
      backgroundColor: '#202C35',
      padding: { x: 14, y: 5 }
    }).setOrigin(1, 0);

    this.add.text(440, 266, `LEVEL ${String(lv.id).padStart(2, '0')}: ${lv.name.toUpperCase()}`, {
      fontFamily: FONTS.display,
      fontSize: '44px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex
    });

    this.add.text(440, 324, lv.subtitle, {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#9db1b8'
    });

    // Left: Chapter Preview Card
    this.add.image(660, 490, ch.keyArt).setDisplaySize(440, 248);
    this.add.rectangle(660, 490, 440, 248).setStrokeStyle(2, THEME.colors.racingOrange, 0.7);

    // Right: Objectives & Rewards
    createPanel(this, 1200, 490, 560, 260, { fillColor: THEME.colors.darkSlate, fillAlpha: 0.9, borderColor: 0x3b4d5a });

    const rivalText = lv.rivalId
      ? `Beat ${getRivalProfile(lv.rivalId).name} to the finish line`
      : `Finish under ${lv.starTimes[0]}s for 3 Stars`;

    const details = [
      `PRIMARY OBJECTIVE:`,
      `• ${lv.objective}`,
      '',
      `OPTIONAL OBJECTIVES:`,
      `• ${rivalText}`,
      `• Collect the hidden Mystery Key (+50 Coins)`,
      '',
      `REWARDS:  +${lv.rewardCoins} COINS  •  UP TO 3 STARS  •  STUNT BONUS`
    ].join('\n');

    this.add.text(945, 385, details, {
      fontFamily: FONTS.body,
      fontSize: '16px',
      color: THEME.colors.softCreamHex,
      lineSpacing: 6,
      wordWrap: { width: 510 }
    });

    // Bottom Actions
    createButton(this, 600, 790, 240, 62, 'BACK', () => {
      fadeToScene(this, SCENE_KEYS.LEVEL_SELECT, { chapterId: ch.id });
    }, { fontSize: 20 });

    createButton(this, 900, 790, 240, 62, 'GARAGE', () => {
      fadeToScene(this, SCENE_KEYS.GARAGE);
    }, { fontSize: 20 });

    createButton(this, 1270, 790, 380, 68, 'START RACE', () => {
      audioSystem.startMusic(ch.id);
      if (lv.levelInChapter === 1 && !saveSystem.hasChapterStorySeen(ch.id)) {
        fadeToScene(this, SCENE_KEYS.STORY, {
          mode: 'chapter_intro',
          chapterId: ch.id,
          targetLevelId: lv.id
        });
      } else {
        fadeToScene(this, SCENE_KEYS.GAME, { levelId: lv.id });
      }
    }, { primary: true, fontSize: 25 });
  }
}
