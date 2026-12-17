import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { getLevelsForChapter } from '../data/levels.js';
import { getRivalProfile } from '../data/rivals.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { createButton, createCoinBadge, createPanel, fadeInScene, fadeToScene } from '../ui/UIComponents.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.LEVEL_SELECT });
  }

  init(data) {
    this.selectedChapterId = data?.chapterId || getChapterById(Math.ceil(saveSystem.getContinueLevelId() / 3)).id;
  }

  create() {
    fadeInScene(this);

    this.bgImage = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'ch1_key').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, THEME.colors.deepCharcoal, 0.78);

    this.add.text(84, 46, 'STAGE SELECT  •  15 LEVELS', {
      fontFamily: FONTS.display,
      fontSize: '44px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex,
      letterSpacing: 3
    });

    createCoinBadge(this, GAME_WIDTH - 355, 72, saveSystem.getCoins());
    createButton(this, GAME_WIDTH - 140, 72, 190, 52, 'CHAPTERS', () => {
      fadeToScene(this, SCENE_KEYS.CHAPTER_SELECT);
    }, { fontSize: 18 });

    // Chapter tabs across top
    this.tabsContainer = this.add.container(0, 0);
    this.renderChapterTabs();

    createPanel(this, GAME_WIDTH / 2, 290, 1740, 118, {
      fillColor: THEME.colors.deepCharcoal,
      fillAlpha: 0.9,
      borderColor: 0x3b4d5a
    });

    this.chTitleTxt = this.add.text(130, 254, '', {
      fontFamily: FONTS.hud,
      fontSize: '30px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });
    this.chSubTxt = this.add.text(130, 294, '', {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#cbd5e1'
    });

    this.storyBtnContainer = this.add.container(0, 0);
    this.cardsContainer = this.add.container(0, 0);

    this.renderChapter();
  }

  renderChapterTabs() {
    this.tabsContainer.removeAll(true);
    const tabStartX = 248;
    const tabGap = 356;

    CHAPTERS.forEach((ch, idx) => {
      const tx = tabStartX + idx * tabGap;
      const firstLv = (ch.id - 1) * 3 + 1;
      const unlocked = saveSystem.isLevelUnlocked(firstLv);
      const btn = createButton(
        this,
        tx,
        170,
        336,
        64,
        `CH.${ch.id}: ${ch.shortName.toUpperCase()}`,
        () => {
          this.selectedChapterId = ch.id;
          this.renderChapterTabs();
          this.renderChapter();
        },
        {
          primary: ch.id === this.selectedChapterId,
          fontSize: 17,
          disabled: !unlocked,
          sublabel: unlocked ? (ch.id === this.selectedChapterId ? 'Selected' : 'Unlocked') : `Complete Ch.${ch.id - 1}`
        }
      );
      this.tabsContainer.add(btn);
    });
  }

  renderChapter() {
    const ch = getChapterById(this.selectedChapterId);
    this.bgImage.setTexture(ch.keyArt).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.chTitleTxt.setText(ch.title);
    this.chSubTxt.setText(ch.subtitle);

    this.storyBtnContainer.removeAll(true);
    const storyBtn = createButton(this, GAME_WIDTH - 220, 290, 220, 54, 'CHAPTER STORY', () => {
      fadeToScene(this, SCENE_KEYS.STORY, {
        mode: 'chapter_intro',
        chapterId: ch.id,
        targetLevelId: (ch.id - 1) * 3 + 1
      });
    }, { fontSize: 17 });

    const restBtn = createButton(this, GAME_WIDTH - 460, 290, 220, 54, 'REST STOP CAMP', () => {
      fadeToScene(this, SCENE_KEYS.REST_STOP, {
        chapterId: ch.id,
        returnScene: SCENE_KEYS.LEVEL_SELECT
      });
    }, { fontSize: 17 });
    this.storyBtnContainer.add([storyBtn, restBtn]);

    this.cardsContainer.removeAll(true);
    const levels = getLevelsForChapter(ch.id);
    const cardW = 540;
    const cardH = 545;
    const startX = 390;
    const gap = 570;

    levels.forEach((lv, idx) => {
      const cx = startX + idx * gap;
      const cy = 668;
      const unlocked = saveSystem.isLevelUnlocked(lv.id);
      const stat = saveSystem.getLevelStat(lv.id);

      const panel = createPanel(this, cx, cy, cardW, cardH, {
        fillColor: unlocked ? THEME.colors.deepCharcoal : 0x0b1016,
        fillAlpha: 0.94,
        borderColor: unlocked ? (stat.completed ? THEME.colors.racingOrange : 0x3b4d5a) : 0x1e293b
      });
      this.cardsContainer.add(panel);

      // Level Thumbnail Image
      const thumb = this.add.image(cx, cy - 165, ch.keyArt).setDisplaySize(492, 130);
      if (!unlocked) thumb.setTint(0x475569).setAlpha(0.45);
      const thumbBorder = this.add.rectangle(cx, cy - 165, 492, 130).setStrokeStyle(1.5, 0x425666);

      const lvTag = this.add.text(
        cx - 228,
        cy - 218,
        `LEVEL ${String(lv.id).padStart(2, '0')}  •  STAGE ${lv.levelInChapter}/3`,
        {
          fontFamily: FONTS.hud,
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#111820',
          backgroundColor: unlocked ? THEME.colors.warmGoldHex : '#475569',
          padding: { x: 10, y: 3 }
        }
      );

      const lvName = this.add.text(cx - 232, cy - 82, lv.name, {
        fontFamily: FONTS.display,
        fontSize: '30px',
        fontStyle: 'bold',
        color: unlocked ? THEME.colors.softCreamHex : '#64748b'
      });

      const lvSub = this.add.text(cx - 232, cy - 42, lv.subtitle, {
        fontFamily: FONTS.body,
        fontSize: '15px',
        color: '#9db1b8'
      });

      const objTxt = this.add.text(cx - 232, cy - 4, lv.objective, {
        fontFamily: FONTS.body,
        fontSize: '16px',
        color: '#e2e8f0',
        wordWrap: { width: 464 }
      });

      const rivalInfo = lv.rivalId
        ? `${lv.isBossRace ? 'BOSS DUEL' : 'RIVAL DUEL'}: ${getRivalProfile(lv.rivalId).name.toUpperCase()}`
        : 'SOLO TIME & STUNT RUN';

      const metaTxt = this.add.text(
        cx - 232,
        cy + 58,
        `DISTANCE: ${lv.distanceMeters} m   •   REWARD: ${lv.rewardCoins} COINS\n${rivalInfo}`,
        {
          fontFamily: FONTS.hud,
          fontSize: '19px',
          color: '#cbd5e1',
          lineSpacing: 6
        }
      );

      const starsStr = [0, 1, 2].map((s) => (s < (stat.stars || 0) ? '★' : '☆')).join('  ');
      const starTxt = this.add.text(cx - 232, cy + 128, starsStr, {
        fontFamily: FONTS.hud,
        fontSize: '32px',
        color: stat.stars > 0 ? THEME.colors.warmGoldHex : '#475569'
      });

      const bestTimeStr = stat.bestTime !== null ? `BEST: ${stat.bestTime.toFixed(1)}s` : 'NOT COMPLETED';
      const timeTxt = this.add.text(cx + 232, cy + 136, bestTimeStr, {
        fontFamily: FONTS.hud,
        fontSize: '20px',
        color: stat.bestTime !== null ? '#4ade80' : '#64748b'
      }).setOrigin(1, 0);

      const playBtn = createButton(
        this,
        cx,
        cy + 216,
        450,
        58,
        unlocked ? (stat.completed ? 'BRIEFING & RACE' : 'START MISSION') : 'LOCKED',
        () => {
          saveSystem.setLastPlayedLevel(lv.id);
          fadeToScene(this, SCENE_KEYS.MISSION_BRIEFING, { levelId: lv.id });
        },
        { primary: unlocked, disabled: !unlocked, fontSize: 21 }
      );

      this.cardsContainer.add([thumb, thumbBorder, lvTag, lvName, lvSub, objTxt, metaTxt, starTxt, timeTxt, playBtn]);
    });
  }
}
