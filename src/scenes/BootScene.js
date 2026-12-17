import Phaser from 'phaser';
import { SCENE_KEYS } from '../config/constants.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.BOOT });
  }

  preload() {
    // Load lightweight splash/menu background first if needed
    this.load.image('menu_bg', 'assets/backgrounds/menu_bg.jpg');
  }

  create() {
    this.scene.start(SCENE_KEYS.PRELOAD);
  }
}
