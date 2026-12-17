import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config/constants.js';
import { saveSystem } from './systems/SaveSystem.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MainMenuScene } from './scenes/MainMenuScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { GarageScene } from './scenes/GarageScene.js';
import { ChapterSelectScene } from './scenes/ChapterSelectScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { MissionBriefingScene } from './scenes/MissionBriefingScene.js';
import { EndlessModeScene } from './scenes/EndlessModeScene.js';
import { RestStopScene } from './scenes/RestStopScene.js';
import { GameScene } from './scenes/GameScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';

let gameInstance = null;

export function bootLastRideGame() {
  if (gameInstance) return gameInstance;

  const resScale = saveSystem.getData().settings.resolutionScale === 'fill'
    ? Phaser.Scale.ENVELOP
    : Phaser.Scale.FIT;

  const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#111820',
    input: {
      activePointers: 4
    },
    scale: {
      mode: resScale,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [
      BootScene,
      PreloadScene,
      MainMenuScene,
      StoryScene,
      GarageScene,
      ChapterSelectScene,
      LevelSelectScene,
      MissionBriefingScene,
      EndlessModeScene,
      RestStopScene,
      GameScene,
      PauseScene,
      ResultScene,
      SettingsScene
    ]
  };

  gameInstance = new Phaser.Game(config);
  window.__LAST_RIDE_GAME__ = gameInstance;

  const containerEl = document.getElementById('game-container');
  const syncScale = () => {
    requestAnimationFrame(() => {
      gameInstance?.scale?.updateBounds?.();
      gameInstance?.scale?.refresh?.();
    });
    setTimeout(() => {
      gameInstance?.scale?.updateBounds?.();
      gameInstance?.scale?.refresh?.();
    }, 80);
  };
  if (containerEl && typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(syncScale);
    observer.observe(containerEl);
  }
  window.addEventListener('resize', syncScale);

  return gameInstance;
}

window.__BOOT_LAST_RIDE__ = bootLastRideGame;
window.__SAVE_SYSTEM__ = saveSystem;
