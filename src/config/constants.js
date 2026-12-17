import { THEME } from './theme.js';

export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;

export const COLORS = {
  bgDark: THEME.colors.deepCharcoal,
  panelDark: THEME.colors.darkSlate,
  panelBorder: 0x354856,
  accentOrange: THEME.colors.racingOrange,
  accentOrangeHex: THEME.colors.racingOrangeHex,
  accentAmber: THEME.colors.warmGold,
  nitroCyan: THEME.colors.mutedTeal,
  nitroCyanHex: '#38bdf8',
  gold: THEME.colors.warmGold,
  goldHex: THEME.colors.warmGoldHex,
  danger: THEME.colors.danger,
  dangerHex: THEME.colors.dangerHex,
  success: THEME.colors.success,
  textLight: THEME.colors.softCreamHex,
  textMuted: '#9db1b8'
};

export const FONTS = THEME.fonts;

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  MAIN_MENU: 'MainMenuScene',
  STORY: 'StoryScene',
  GARAGE: 'GarageScene',
  CHAPTER_SELECT: 'ChapterSelectScene',
  LEVEL_SELECT: 'LevelSelectScene',
  MISSION_BRIEFING: 'MissionBriefingScene',
  ENDLESS_MENU: 'EndlessModeScene',
  REST_STOP: 'RestStopScene',
  GAME: 'GameScene',
  PAUSE: 'PauseScene',
  RESULT: 'ResultScene',
  SETTINGS: 'SettingsScene'
};
