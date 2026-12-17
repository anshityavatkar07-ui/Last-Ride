import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { getLevelsForChapter } from '../data/levels.js';
import { getRivalProfile } from '../data/rivals.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createCoinBadge, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.LEVEL_SELECT });
  }

  init(data) {
    this.selectedChapterId = data?.chapterId || getChapterById(Math.ceil(saveSystem.getContinueLevelId() / 3)).id;
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    this.bgImage = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'ch1_key');
    this.bgImage.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x070b12, 0.74);

    this.add.text(90, 48, 'CHAPTERS & ROUTES', {
      fontFamily: FONTS.display,
      fontSize: '46px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 4
    });

    createCoinBadge(this, GAME_WIDTH - 340, 74, saveSystem.getCoins());
    createButton(this, GAME_WIDTH - 135, 74, 175, 52, 'BACK', () => {
      fadeToScene(this, SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 20 });

    // Chapter tabs across top
    this.tabsContainer = this.add.container(0, 0);
    this.renderChapterTabs();

    this.chapterBanner = createPanel(this, GAME_WIDTH / 2, 295, 1740, 128, {
      fillColor: 0x0b111d,
      fillAlpha: 0.88,
      borderColor: 0x334155
    });

    this.chTitleTxt = this.add.text(135, 256, '', {
      fontFamily: FONTS.hud,
      fontSize: '30px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });
    this.chSubTxt = this.add.text(135, 298, '', {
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
        172,
        336,
        66,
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
          sublabel: unlocked ? (ch.id === this.selectedChapterId ? 'Selected' : 'Unlocked') : `Complete Ch.${ch.id - 1} to unlock`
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

    // Rebuild chapter intro story + rest stop buttons
    this.storyBtnContainer.removeAll(true);
    const storyBtn = createButton(this, GAME_WIDTH - 220, 295, 220, 56, 'CHAPTER STORY', () => {
      fadeToScene(this, SCENE_KEYS.STORY, {
        mode: 'chapter_intro',
        chapterId: ch.id,
        targetLevelId: (ch.id - 1) * 3 + 1
      });
    }, { fontSize: 17 });
    const restBtn = createButton(this, GAME_WIDTH - 460, 295, 220, 56, 'REST STOP CAMP', () => {
      fadeToScene(this, SCENE_KEYS.REST_STOP, {
        chapterId: ch.id,
        returnScene: SCENE_KEYS.LEVEL_SELECT
      });
    }, { fontSize: 17 });
    this.storyBtnContainer.add([storyBtn, restBtn]);

    // Rebuild 3 level cards
    this.cardsContainer.removeAll(true);
    const levels = getLevelsForChapter(ch.id);
    const cardW = 540;
    const cardH = 520;
    const startX = 390;
    const gap = 570;

    levels.forEach((lv, idx) => {
      const cx = startX + idx * gap;
      const cy = 665;
      const unlocked = saveSystem.isLevelUnlocked(lv.id);
      const stat = saveSystem.getLevelStat(lv.id);

      const panel = createPanel(this, cx, cy, cardW, cardH, {
        fillColor: unlocked ? 0x0e1523 : 0x090d14,
        fillAlpha: 0.92,
        borderColor: unlocked ? (stat.completed ? 0xf58220 : 0x3b4963) : 0x1e293b
      });
      this.cardsContainer.add(panel);

      const lvTag = this.add.text(cx - 225, cy - 225, `LEVEL ${String(lv.id).padStart(2, '0')}  •  STAGE ${lv.levelInChapter}/3`, {
        fontFamily: FONTS.hud,
        fontSize: '18px',
        fontStyle: 'bold',
        color: unlocked ? COLORS.accentOrangeHex : '#64748b',
        letterSpacing: 2
      });

      const lvName = this.add.text(cx - 225, cy - 190, lv.name, {
        fontFamily: FONTS.display,
        fontSize: '32px',
        fontStyle: 'bold',
        color: unlocked ? '#ffffff' : '#64748b'
      });

      const lvSub = this.add.text(cx - 225, cy - 144, lv.subtitle, {
        fontFamily: FONTS.body,
        fontSize: '16px',
        color: '#94a3b8'
      });

      const objTxt = this.add.text(cx - 225, cy - 92, `OBJECTIVE:\n${lv.objective}`, {
        fontFamily: FONTS.body,
        fontSize: '17px',
        color: '#e2e8f0',
        lineSpacing: 6,
        wordWrap: { width: 450 }
      });

      const rivalInfo = lv.rivalId
        ? `${lv.isBossRace ? 'BOSS DUEL' : 'RIVAL DUEL'}: ${getRivalProfile(lv.rivalId).name.toUpperCase()}`
        : 'SOLO TIME & STUNT RUN';
      const metaTxt = this.add.text(
        cx - 225,
        cy + 15,
        `DISTANCE: ${lv.distanceMeters} m\nREWARD: ${lv.rewardCoins} COINS\n${rivalInfo}`,
        {
          fontFamily: FONTS.hud,
          fontSize: '20px',
          color: '#cbd5e1',
          lineSpacing: 8
        }
      );

      // Stars & Best Time
      const starsStr = [0, 1, 2].map((s) => (s < (stat.stars || 0) ? '★' : '☆')).join('  ');
      const starTxt = this.add.text(cx - 225, cy + 124, starsStr, {
        fontFamily: FONTS.hud,
        fontSize: '32px',
        color: stat.stars > 0 ? '#facc15' : '#475569'
      });

      const bestTimeStr = stat.bestTime !== null ? `BEST: ${stat.bestTime.toFixed(1)}s` : 'NOT COMPLETED';
      const timeTxt = this.add.text(cx + 225, cy + 132, bestTimeStr, {
        fontFamily: FONTS.hud,
        fontSize: '20px',
        color: stat.bestTime !== null ? '#4ade80' : '#64748b'
      }).setOrigin(1, 0);

      const playBtn = createButton(
        this,
        cx,
        cy + 206,
        440,
        60,
        unlocked ? (stat.completed ? 'RACE AGAIN' : 'START STAGE') : 'LOCKED',
        () => {
          audioSystem.startMusic(ch.id);
          saveSystem.setLastPlayedLevel(lv.id);
          if (lv.levelInChapter === 1 && !saveSystem.hasChapterStorySeen(ch.id)) {
            fadeToScene(this, SCENE_KEYS.STORY, {
              mode: 'chapter_intro',
              chapterId: ch.id,
              targetLevelId: lv.id
            });
          } else {
            fadeToScene(this, SCENE_KEYS.GAME, { levelId: lv.id });
          }
        },
        { primary: unlocked, disabled: !unlocked, fontSize: 22 }
      );

      this.cardsContainer.add([lvTag, lvName, lvSub, objTxt, metaTxt, starTxt, timeTxt, playBtn]);
    });
  }
}
