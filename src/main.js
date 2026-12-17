import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config/constants.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MainMenuScene } from './scenes/MainMenuScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { GarageScene } from './scenes/GarageScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { EndlessModeScene } from './scenes/EndlessModeScene.js';
import { RestStopScene } from './scenes/RestStopScene.js';
import { GameScene } from './scenes/GameScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#070a10',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    StoryScene,
    GarageScene,
    LevelSelectScene,
    EndlessModeScene,
    RestStopScene,
    GameScene,
    PauseScene,
    ResultScene,
    SettingsScene
  ]
};

const game = new Phaser.Game(config);
window.__LAST_RIDE_GAME__ = game;

const containerEl = document.getElementById('game-container');
if (containerEl && typeof ResizeObserver !== 'undefined') {
  const observer = new ResizeObserver(() => {
    requestAnimationFrame(() => {
      game.scale.refresh();
    });
  });
  observer.observe(containerEl);
}
