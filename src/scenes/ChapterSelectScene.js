import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { CHAPTERS } from '../data/chapters.js';
import { getLevelsForChapter } from '../data/levels.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createCoinBadge, createPanel, createProgressBar, fadeInScene, fadeToScene } from '../ui/UIComponents.js';

export class ChapterSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.CHAPTER_SELECT });
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.24);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, THEME.colors.deepCharcoal, 0.82);

    this.add.text(84, 48, 'CHAPTER SELECT', {
      fontFamily: FONTS.display,
      fontSize: '46px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex,
      letterSpacing: 4
    });
    this.add.text(86, 102, 'FIVE REGIONS BEYOND THE HORIZON  •  CHOOSE YOUR ROUTE', {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });

    createCoinBadge(this, GAME_WIDTH - 340, 74, saveSystem.getCoins());
    createButton(this, GAME_WIDTH - 135, 74, 175, 52, 'BACK', () => {
      fadeToScene(this, SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 20 });

    // Five Chapter Cards across two balanced rows (3 top, 2 bottom centered) for crisp mobile touch targets
    const positions = [
      { x: 350, y: 375 },
      { x: 960, y: 375 },
      { x: 1570, y: 375 },
      { x: 645, y: 780 },
      { x: 1275, y: 780 }
    ];

    CHAPTERS.forEach((ch, idx) => {
      const pos = positions[idx];
      this.buildChapterCard(ch, pos.x, pos.y);
    });
  }

  buildChapterCard(ch, cx, cy) {
    const levels = getLevelsForChapter(ch.id);
    const firstLevelId = levels[0].id;
    const unlocked = saveSystem.isLevelUnlocked(firstLevelId);

    let completedCount = 0;
    let starsEarned = 0;
    levels.forEach((lv) => {
      const st = saveSystem.getLevelStat(lv.id);
      if (st.completed) completedCount += 1;
      starsEarned += st.stars || 0;
    });
    const pct = Math.round((completedCount / levels.length) * 100);

    createPanel(this, cx, cy, 560, 360, {
      fillColor: unlocked ? THEME.colors.deepCharcoal : 0x0d1218,
      fillAlpha: 0.94,
      borderColor: unlocked ? (pct === 100 ? THEME.colors.warmGold : THEME.colors.racingOrange) : 0x26323d
    });

    // Location Artwork Thumbnail
    const thumb = this.add.image(cx, cy - 82, ch.keyArt).setDisplaySize(520, 165);
    if (!unlocked) thumb.setTint(0x475569).setAlpha(0.45);

    const frame = this.add.rectangle(cx, cy - 82, 520, 165).setStrokeStyle(2, unlocked ? THEME.colors.racingOrange : 0x334155, 0.7);

    // Chapter Badge & Status
    const statusPill = this.add.text(
      cx - 246,
      cy - 150,
      unlocked ? `CHAPTER ${ch.id}  •  UNLOCKED` : `CHAPTER ${ch.id}  •  LOCKED`,
      {
        fontFamily: FONTS.hud,
        fontSize: '15px',
        fontStyle: 'bold',
        color: unlocked ? '#111820' : '#94a3b8',
        backgroundColor: unlocked ? THEME.colors.warmGoldHex : '#1f2937',
        padding: { x: 10, y: 4 }
      }
    );

    const starText = this.add.text(cx + 248, cy - 150, `★ ${starsEarned} / 9`, {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      fontStyle: 'bold',
      color: unlocked ? THEME.colors.warmGoldHex : '#64748b',
      backgroundColor: '#111820',
      padding: { x: 10, y: 3 }
    }).setOrigin(1, 0);

    const title = this.add.text(cx - 246, cy + 14, ch.shortName.toUpperCase(), {
      fontFamily: FONTS.display,
      fontSize: '27px',
      fontStyle: 'bold',
      color: unlocked ? THEME.colors.softCreamHex : '#64748b'
    });

    const compTxt = this.add.text(cx + 246, cy + 20, `${pct}% COMPLETE`, {
      fontFamily: FONTS.hud,
      fontSize: '18px',
      fontStyle: 'bold',
      color: pct === 100 ? '#4ade80' : '#9db1b8'
    }).setOrigin(1, 0);

    const bar = createProgressBar(this, cx, cy + 62, 492, 12, pct / 100, pct === 100 ? 0x22c55e : THEME.colors.racingOrange);

    const selectBtn = createButton(
      this,
      cx - 82,
      cy + 124,
      325,
      54,
      unlocked ? 'SELECT CHAPTER' : `CLEAR CH.${ch.id - 1}`,
      () => {
        fadeToScene(this, SCENE_KEYS.LEVEL_SELECT, { chapterId: ch.id });
      },
      { primary: unlocked, disabled: !unlocked, fontSize: 19 }
    );

    const campBtn = createButton(
      this,
      cx + 168,
      cy + 124,
      155,
      54,
      'REST STOP',
      () => {
        fadeToScene(this, SCENE_KEYS.REST_STOP, { chapterId: ch.id, returnScene: SCENE_KEYS.CHAPTER_SELECT });
      },
      { disabled: !unlocked, fontSize: 16 }
    );

    // Keep reference clean
    void [frame, statusPill, starText, title, compTxt, bar, selectBtn, campBtn];
  }
}
