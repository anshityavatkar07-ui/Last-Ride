import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { createButton, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.SETTINGS });
  }

  create() {
    fadeInScene(this);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.18);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x070a12, 0.85);

    createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 920, 740, {
      fillColor: 0x0e1422,
      fillAlpha: 0.94,
      borderColor: 0x334155
    });

    this.add.text(GAME_WIDTH / 2, 235, 'SETTINGS & CONTROLS', {
      fontFamily: FONTS.display,
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 4
    }).setOrigin(0.5);

    const settings = saveSystem.getData().settings;

    // Music Volume row
    this.musicLabel = this.add.text(560, 340, '', { fontFamily: FONTS.hud, fontSize: '26px', color: '#f8fafc' });
    createButton(this, 1080, 354, 62, 46, '-', () => {
      saveSystem.updateSetting('musicVolume', Math.max(0, Number((settings.musicVolume - 0.15).toFixed(2))));
      this.refreshLabels();
    }, { fontSize: 24 });
    createButton(this, 1260, 354, 62, 46, '+', () => {
      saveSystem.updateSetting('musicVolume', Math.min(1, Number((settings.musicVolume + 0.15).toFixed(2))));
      this.refreshLabels();
    }, { fontSize: 24 });

    // SFX Volume row
    this.sfxLabel = this.add.text(560, 425, '', { fontFamily: FONTS.hud, fontSize: '26px', color: '#f8fafc' });
    createButton(this, 1080, 439, 62, 46, '-', () => {
      saveSystem.updateSetting('sfxVolume', Math.max(0, Number((settings.sfxVolume - 0.15).toFixed(2))));
      this.refreshLabels();
    }, { fontSize: 24 });
    createButton(this, 1260, 439, 62, 46, '+', () => {
      saveSystem.updateSetting('sfxVolume', Math.min(1, Number((settings.sfxVolume + 0.15).toFixed(2))));
      this.refreshLabels();
    }, { fontSize: 24 });

    // Camera Shake toggle
    this.shakeLabel = this.add.text(560, 510, '', { fontFamily: FONTS.hud, fontSize: '26px', color: '#f8fafc' });
    this.shakeBtn = createButton(this, 1170, 524, 240, 48, 'TOGGLE', () => {
      saveSystem.updateSetting('cameraShake', !saveSystem.getData().settings.cameraShake);
      this.refreshLabels();
    }, { fontSize: 18 });

    // Controls Reference Box
    createPanel(this, GAME_WIDTH / 2, 658, 780, 140, { fillColor: 0x090e18, borderColor: 0x263247 });
    this.add.text(
      GAME_WIDTH / 2,
      658,
      'KEYBOARD CONTROLS\nD / RIGHT: Accelerate   •   A / LEFT: Brake   •   W / UP: Lean Forward\nS / DOWN: Lean Back   •   SPACE: Jump   •   SHIFT: Nitro Boost   •   ESC: Pause',
      {
        fontFamily: FONTS.hud,
        fontSize: '20px',
        color: '#cbd5e1',
        align: 'center',
        lineSpacing: 8
      }
    ).setOrigin(0.5);

    // Reset Save Button
    this.resetConfirm = false;
    this.resetBtn = createButton(this, 730, 810, 310, 56, 'RESET PROGRESS', () => {
      if (!this.resetConfirm) {
        this.resetConfirm = true;
        this.resetBtn.setLabel('CONFIRM RESET?');
      } else {
        saveSystem.resetProgress();
        this.resetConfirm = false;
        this.resetBtn.setLabel('PROGRESS CLEARED');
      }
    }, { fontSize: 19 });

    createButton(this, 1170, 810, 310, 56, 'BACK TO MENU', () => {
      fadeToScene(this, SCENE_KEYS.MAIN_MENU);
    }, { primary: true, fontSize: 20 });

    this.refreshLabels();
  }

  refreshLabels() {
    const s = saveSystem.getData().settings;
    this.musicLabel.setText(`MUSIC VOLUME:  ${Math.round(s.musicVolume * 100)}%`);
    this.sfxLabel.setText(`SFX VOLUME:  ${Math.round(s.sfxVolume * 100)}%`);
    this.shakeLabel.setText(`CAMERA SHAKE:  ${s.cameraShake ? 'ON' : 'OFF'}`);
    this.shakeBtn.setLabel(s.cameraShake ? 'ENABLED' : 'DISABLED');
  }
}
