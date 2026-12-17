import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { CHAPTERS, getChapterById } from '../data/chapters.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createCoinBadge, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class EndlessModeScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.ENDLESS_MENU });
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    this.selectedChapterId = 1;
    this.dynamicWeather = true;

    this.bgImage = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'ch1_key').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x060a12, 0.78);

    this.add.text(90, 48, 'ENDLESS HIGHWAY', {
      fontFamily: FONTS.display,
      fontSize: '48px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 4
    });
    this.add.text(92, 104, 'PROCEDURAL INFINITE ROAD  •  DYNAMIC WEATHER  •  NEAR-MISS & STUNT MULTIPLIERS', {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });

    createCoinBadge(this, GAME_WIDTH - 340, 74, saveSystem.getCoins());
    createButton(this, GAME_WIDTH - 135, 74, 175, 52, 'BACK', () => {
      fadeToScene(this, SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 20 });

    // Left: Personal Best Records Card
    const rec = saveSystem.getData().endlessRecords;
    const stuntRec = saveSystem.getData().stuntRecords;

    createPanel(this, 440, 525, 680, 630, { fillColor: 0x0c1320, fillAlpha: 0.92, borderColor: 0x334155 });
    this.add.text(145, 255, 'HIGHWAY RECORDS', {
      fontFamily: FONTS.hud,
      fontSize: '28px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 3
    });

    const recordsLines = [
      `BEST DISTANCE:   ${rec.bestDistance.toLocaleString()} m`,
      `HIGHEST SCORE:   ${rec.highScore.toLocaleString()}`,
      `BEST STUNT SCORE:   ${Math.max(rec.bestStuntScore, stuntRec.bestStuntScore).toLocaleString()}`,
      `MAX COMBO:   ${stuntRec.bestCombo}X`,
      `LONGEST AIR TIME:   ${stuntRec.longestAirSec.toFixed(2)}s`,
      `LONGEST WHEELIE:   ${stuntRec.longestWheelieSec.toFixed(2)}s`,
      `ENDLESS RUNS PLAYED:   ${rec.runsPlayed}`
    ];

    this.add.text(145, 325, recordsLines.join('\n'), {
      fontFamily: FONTS.hud,
      fontSize: '24px',
      color: '#f1f5f9',
      lineSpacing: 16
    });

    this.add.text(
      145,
      670,
      'HOW SCORING WORKS:\n• Distance covered + speed multiplier\n• Flips, Wheelies, Air Time & Perfect Landings\n• Near-Miss passes close to obstacles (+Nitro!)\n• Weather shifts dynamically every ~650 meters',
      {
        fontFamily: FONTS.body,
        fontSize: '16px',
        color: '#cbd5e1',
        lineSpacing: 7
      }
    );

    // Right: Starting Highway & Weather Selector
    createPanel(this, 1320, 525, 920, 630, { fillColor: 0x0c1320, fillAlpha: 0.92, borderColor: 0x334155 });
    this.add.text(910, 255, 'SELECT STARTING BIOME', {
      fontFamily: FONTS.hud,
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 3
    });

    this.biomeContainer = this.add.container(0, 0);
    this.biomePreviewTxt = this.add.text(910, 645, '', {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#fde68a',
      wordWrap: { width: 800 }
    });

    this.renderBiomeCards();

    createButton(this, 1320, 765, 420, 72, 'LAUNCH ENDLESS RIDE', () => {
      audioSystem.startMusic(this.selectedChapterId);
      fadeToScene(this, SCENE_KEYS.GAME, {
        isEndless: true,
        chapterId: this.selectedChapterId,
        levelId: 1
      });
    }, { primary: true, fontSize: 26 });
  }

  renderBiomeCards() {
    this.biomeContainer.removeAll(true);
    const ch = getChapterById(this.selectedChapterId);
    this.bgImage.setTexture(ch.keyArt).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.biomePreviewTxt.setText(`${ch.title} — ${ch.subtitle}\nRoad Friction: ${Math.round(ch.friction * 100)}% • Dynamic Weather Active`);

    CHAPTERS.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 1105 + col * 430;
      const by = 355 + row * 92;
      const btn = createButton(
        this,
        bx,
        by,
        395,
        68,
        `${c.id}. ${c.shortName.toUpperCase()}`,
        () => {
          this.selectedChapterId = c.id;
          this.renderBiomeCards();
        },
        {
          primary: c.id === this.selectedChapterId,
          fontSize: 19,
          sublabel: c.weather.toUpperCase()
        }
      );
      this.biomeContainer.add(btn);
    });
  }
}
