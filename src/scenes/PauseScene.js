import Phaser from 'phaser';
import { FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { createButton, createPanel, showToast } from '../ui/UIComponents.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.PAUSE });
  }

  init(data) {
    this.levelId = data.levelId || 1;
    this.isEndless = Boolean(data.isEndless);
    this.chapterId = data.chapterId || 1;
    this.levelName = data.levelName || '';
  }

  create() {
    audioSystem.updateEngine(0, false, false, true);

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05080c, 0.76);
    createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 580, 620, {
      fillColor: THEME.colors.deepCharcoal,
      fillAlpha: 0.96,
      borderColor: THEME.colors.racingOrange
    });

    this.add.text(GAME_WIDTH / 2, 290, 'RIDE PAUSED', {
      fontFamily: FONTS.display,
      fontSize: '44px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex,
      letterSpacing: 4
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 344, this.levelName, {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      color: THEME.colors.racingOrangeHex
    }).setOrigin(0.5);

    const resumeGame = () => {
      const gs = this.scene.get(SCENE_KEYS.GAME);
      gs?.touchControls?.rebuild();
      this.scene.resume(SCENE_KEYS.GAME);
      this.scene.stop();
    };

    createButton(this, GAME_WIDTH / 2, 422, 390, 62, 'RESUME', resumeGame, { primary: true, fontSize: 23 });

    createButton(this, GAME_WIDTH / 2, 498, 390, 56, 'RESTART LEVEL', () => {
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.GAME, {
        levelId: this.levelId,
        isEndless: this.isEndless,
        chapterId: this.chapterId
      });
    }, { fontSize: 20 });

    const curLayout = (saveSystem.getData().settings.controlLayout || 'standard').toUpperCase();
    const layoutBtn = createButton(this, GAME_WIDTH / 2, 570, 390, 56, `CONTROL LAYOUT: ${curLayout}`, () => {
      const order = ['standard', 'swapped', 'compact'];
      const cur = saveSystem.getData().settings.controlLayout || 'standard';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      saveSystem.updateSetting('controlLayout', next);
      layoutBtn.setLabel(`CONTROL LAYOUT: ${next.toUpperCase()}`);
      showToast(this, `Layout switched to ${next.toUpperCase()}`);
    }, { fontSize: 18 });

    createButton(this, GAME_WIDTH / 2, 642, 390, 56, 'SETTINGS', () => {
      audioSystem.stopEngine();
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.SETTINGS);
    }, { fontSize: 20 });

    createButton(this, GAME_WIDTH / 2, 714, 390, 56, 'MAIN MENU', () => {
      audioSystem.stopEngine();
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 19 });

    this.input.keyboard.once('keydown-ESC', resumeGame);
  }
}
