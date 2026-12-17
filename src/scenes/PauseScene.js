import Phaser from 'phaser';
import { FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createPanel } from '../ui/UIHelper.js';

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

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05080f, 0.72);
    createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 540, 560, {
      fillColor: 0x0f1624,
      fillAlpha: 0.96,
      borderColor: 0xf58220
    });

    this.add.text(GAME_WIDTH / 2, 320, 'RIDE PAUSED', {
      fontFamily: FONTS.display,
      fontSize: '44px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 4
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 372, this.levelName, {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      color: '#f58220'
    }).setOrigin(0.5);

    const resumeGame = () => {
      this.scene.resume(SCENE_KEYS.GAME);
      this.scene.stop();
    };

    createButton(this, GAME_WIDTH / 2, 448, 360, 62, 'RESUME', resumeGame, { primary: true, fontSize: 23 });

    createButton(this, GAME_WIDTH / 2, 524, 360, 58, 'RESTART LEVEL', () => {
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.GAME, {
        levelId: this.levelId,
        isEndless: this.isEndless,
        chapterId: this.chapterId
      });
    }, { fontSize: 20 });

    createButton(this, GAME_WIDTH / 2, 598, 360, 58, 'GARAGE', () => {
      audioSystem.stopEngine();
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.GARAGE);
    }, { fontSize: 20 });

    createButton(this, GAME_WIDTH / 2, 672, 360, 58, 'CHAPTERS', () => {
      audioSystem.stopEngine();
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.LEVEL_SELECT);
    }, { fontSize: 20 });

    createButton(this, GAME_WIDTH / 2, 746, 360, 56, 'MAIN MENU', () => {
      audioSystem.stopEngine();
      this.scene.stop(SCENE_KEYS.GAME);
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 19 });

    this.input.keyboard.once('keydown-ESC', resumeGame);
  }
}
