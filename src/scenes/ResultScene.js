import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { getLevelById } from '../data/levels.js';
import { getChapterById } from '../data/chapters.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class ResultScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.RESULT });
  }

  init(data) {
    this.victory = Boolean(data.victory);
    this.isEndless = Boolean(data.isEndless);
    this.chapterId = data.chapterId || 1;
    this.levelId = data.levelId || 1;
    this.checkpointX = data.checkpointX || null;
    this.reason = data.reason || '';
    this.timeTaken = data.timeTaken || 0;
    this.distanceMeters = data.distanceMeters || 0;
    this.totalDistance = data.totalDistance || 1;
    this.coinsEarned = data.coinsEarned || 0;
    this.rewardCoins = data.rewardCoins || 0;
    this.stuntSummary = data.stuntSummary || { stuntScore: 0, maxCombo: 1, stuntCoins: 0, flips: 0 };
    this.endlessScore = data.endlessScore || 0;
    this.nearMisses = data.nearMisses || 0;
    this.stars = data.stars || 0;
    this.keysFound = data.keysFound || 0;
    this.beatRival = data.beatRival;
    this.rivalName = data.rivalName || null;
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    const level = getLevelById(this.levelId);
    const chapter = getChapterById(this.isEndless ? this.chapterId : level.chapterId);

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, chapter.keyArt).setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.28);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x060a12, 0.8);

    createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 1020, 760, {
      fillColor: 0x0d1422,
      fillAlpha: 0.95,
      borderColor: this.victory ? COLORS.accentOrange : COLORS.danger
    });

    const headerTitle = this.isEndless
      ? 'ENDLESS RUN ENDED'
      : (this.victory ? 'STAGE COMPLETE' : 'RIDE ENDED');

    this.add.text(GAME_WIDTH / 2, 215, headerTitle, {
      fontFamily: FONTS.display,
      fontSize: '54px',
      fontStyle: 'bold',
      color: this.victory ? '#ffffff' : (this.isEndless ? '#fde68a' : '#f87171'),
      letterSpacing: 6
    }).setOrigin(0.5);

    this.add.text(
      GAME_WIDTH / 2,
      276,
      this.isEndless ? `${chapter.title}  •  ENDLESS HIGHWAY` : `${chapter.title}  •  ${level.name}`,
      {
        fontFamily: FONTS.hud,
        fontSize: '23px',
        color: COLORS.accentOrangeHex,
        letterSpacing: 2
      }
    ).setOrigin(0.5);

    if (!this.victory) {
      if (!this.isEndless) {
        this.add.image(GAME_WIDTH / 2 - 360, 320, 'shadow07_garage').setScale(0.2).setAngle(-12).setAlpha(0.75).setTint(0x94a3b8);
      }
      this.add.text(GAME_WIDTH / 2, 334, this.reason || 'Heavy impact damaged Shadow 07.', {
        fontFamily: FONTS.body,
        fontSize: '21px',
        color: '#fca5a5'
      }).setOrigin(0.5);
    } else {
      for (let i = 0; i < 3; i++) {
        const earned = i < this.stars;
        const sx = GAME_WIDTH / 2 + (i - 1) * 96;
        const star = this.add.text(sx, 348, earned ? '★' : '☆', {
          fontFamily: FONTS.hud,
          fontSize: '72px',
          color: earned ? '#facc15' : '#334155'
        }).setOrigin(0.5).setScale(0.2);

        this.tweens.add({
          targets: star,
          scale: 1,
          duration: 320,
          delay: 150 + i * 160,
          ease: 'Back.easeOut'
        });
      }
    }

    createPanel(this, GAME_WIDTH / 2, 515, 860, 240, { fillColor: 0x090e18, borderColor: 0x263247 });

    const leftLines = [
      `TIME TAKEN:  ${this.timeTaken.toFixed(1)} s`,
      this.isEndless
        ? `DISTANCE COVERED:  ${Math.round(this.distanceMeters)} m  (BEST: ${saveSystem.getData().endlessRecords.bestDistance} m)`
        : `DISTANCE COVERED:  ${Math.round(this.distanceMeters)} / ${this.totalDistance} m`,
      `STUNT SCORE:  ${this.stuntSummary.stuntScore.toLocaleString()} (${this.stuntSummary.maxCombo}X COMBO • ${this.stuntSummary.flips} FLIPS)`,
      `STUNT & COINS EARNED:  +${this.coinsEarned + (this.stuntSummary.stuntCoins || 0)} COINS`
    ];
    if (this.isEndless) {
      leftLines.push(`ENDLESS SCORE:  ${this.endlessScore.toLocaleString()}  •  NEAR MISSES: ${this.nearMisses}`);
    } else if (this.victory) {
      leftLines.push(`STAGE COMPLETION BONUS:  +${this.rewardCoins} COINS`);
    }
    if (this.keysFound > 0) {
      leftLines.push(`MYSTERY KEYS FOUND:  +${this.keysFound}`);
    }
    if (this.rivalName) {
      leftLines.push(
        this.victory
          ? (this.beatRival ? `RIVAL DUEL:  DEFEATED ${this.rivalName.toUpperCase()}!` : `RIVAL DUEL:  FINISHED BEHIND ${this.rivalName.toUpperCase()}`)
          : `RIVAL:  ${this.rivalName.toUpperCase()}`
      );
    }

    this.add.text(GAME_WIDTH / 2 - 390, 515, leftLines.join('\n'), {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      color: '#e2e8f0',
      lineSpacing: 9
    }).setOrigin(0, 0.5);

    this.add.text(GAME_WIDTH / 2 + 390, 445, `TOTAL WALLET\n${saveSystem.getCoins().toLocaleString()} COINS`, {
      fontFamily: FONTS.hud,
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#fde047',
      align: 'right'
    }).setOrigin(1, 0.5);

    const yBtn = 720;
    if (this.isEndless) {
      createButton(this, GAME_WIDTH / 2 - 265, yBtn, 240, 62, 'RETRY ENDLESS', () => {
        fadeToScene(this, SCENE_KEYS.GAME, { isEndless: true, chapterId: this.chapterId, levelId: 1 });
      }, { primary: true, fontSize: 20 });

      createButton(this, GAME_WIDTH / 2, yBtn, 230, 62, 'GARAGE', () => {
        fadeToScene(this, SCENE_KEYS.GARAGE);
      }, { fontSize: 21 });

      createButton(this, GAME_WIDTH / 2 + 265, yBtn, 230, 62, 'ENDLESS MENU', () => {
        fadeToScene(this, SCENE_KEYS.ENDLESS_MENU);
      }, { fontSize: 20 });
    } else if (this.victory) {
      const hasNext = this.levelId < 15;
      if (hasNext) {
        const nextLv = getLevelById(this.levelId + 1);
        createButton(this, GAME_WIDTH / 2 - 340, yBtn, 210, 62, 'NEXT LEVEL', () => {
          if (level.levelInChapter === 3) {
            fadeToScene(this, SCENE_KEYS.STORY, {
              mode: 'chapter_ending',
              chapterId: level.chapterId,
              targetLevelId: nextLv.id
            });
          } else {
            fadeToScene(this, SCENE_KEYS.GAME, { levelId: nextLv.id });
          }
        }, { primary: true, fontSize: 19 });
      } else {
        createButton(this, GAME_WIDTH / 2 - 340, yBtn, 210, 62, 'FINALE STORY', () => {
          fadeToScene(this, SCENE_KEYS.STORY, {
            mode: 'chapter_ending',
            chapterId: 5,
            targetLevelId: 15
          });
        }, { primary: true, fontSize: 19 });
      }

      createButton(this, GAME_WIDTH / 2 - 115, yBtn, 200, 62, 'RETRY', () => {
        fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.levelId });
      }, { fontSize: 20 });

      createButton(this, GAME_WIDTH / 2 + 115, yBtn, 200, 62, 'GARAGE', () => {
        fadeToScene(this, SCENE_KEYS.GARAGE);
      }, { fontSize: 20 });

      createButton(this, GAME_WIDTH / 2 + 340, yBtn, 210, 62, 'LEVEL SELECT', () => {
        fadeToScene(this, SCENE_KEYS.LEVEL_SELECT, { chapterId: level.chapterId });
      }, { fontSize: 19 });
    } else {
      if (this.checkpointX) {
        createButton(this, GAME_WIDTH / 2 - 340, yBtn, 215, 62, 'CHECKPOINT', () => {
          fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.levelId, startAtX: this.checkpointX });
        }, { primary: true, fontSize: 19 });

        createButton(this, GAME_WIDTH / 2 - 110, yBtn, 215, 62, 'RETRY STAGE', () => {
          fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.levelId });
        }, { fontSize: 19 });

        createButton(this, GAME_WIDTH / 2 + 115, yBtn, 200, 62, 'GARAGE', () => {
          fadeToScene(this, SCENE_KEYS.GARAGE);
        }, { fontSize: 19 });

        createButton(this, GAME_WIDTH / 2 + 335, yBtn, 205, 62, 'CHAPTERS', () => {
          fadeToScene(this, SCENE_KEYS.LEVEL_SELECT, { chapterId: level.chapterId });
        }, { fontSize: 19 });
      } else {
        createButton(this, GAME_WIDTH / 2 - 265, yBtn, 235, 62, 'RETRY STAGE', () => {
          fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.levelId });
        }, { primary: true, fontSize: 21 });

        createButton(this, GAME_WIDTH / 2, yBtn, 230, 62, 'GARAGE', () => {
          fadeToScene(this, SCENE_KEYS.GARAGE);
        }, { fontSize: 21 });

        createButton(this, GAME_WIDTH / 2 + 265, yBtn, 230, 62, 'CHAPTERS', () => {
          fadeToScene(this, SCENE_KEYS.LEVEL_SELECT, { chapterId: level.chapterId });
        }, { fontSize: 20 });
      }
    }

    createButton(this, GAME_WIDTH / 2, 818, 220, 48, 'MAIN MENU', () => {
      fadeToScene(this, SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 17 });
  }
}
