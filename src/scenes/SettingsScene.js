import Phaser from 'phaser';
import { FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createModal, createPanel, fadeInScene, fadeToScene, showToast } from '../ui/UIComponents.js';

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.SETTINGS });
  }

  init(data) {
    this.returnTo = data?.returnTo || SCENE_KEYS.MAIN_MENU;
  }

  create() {
    fadeInScene(this);

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.18);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, THEME.colors.deepCharcoal, 0.88);

    this.add.text(84, 44, 'SETTINGS & PREFERENCES', {
      fontFamily: FONTS.display,
      fontSize: '44px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex,
      letterSpacing: 3
    });

    createButton(this, GAME_WIDTH - 165, 70, 220, 52, 'BACK', () => {
      fadeToScene(this, this.returnTo);
    }, { primary: true, fontSize: 20 });

    // Left Column: Audio & Graphics & Display
    createPanel(this, 520, 520, 820, 740, { fillColor: THEME.colors.deepCharcoal, fillAlpha: 0.94, borderColor: 0x3b4d5a });
    this.add.text(155, 190, 'AUDIO & DISPLAY', { fontFamily: FONTS.hud, fontSize: '26px', fontStyle: 'bold', color: THEME.colors.racingOrangeHex });

    this.labels = {};

    // Music Volume
    this.labels.music = this.add.text(155, 255, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 680, 268, 60, 44, '-', () => this.stepVol('musicVolume', -0.15), { fontSize: 22 });
    createButton(this, 830, 268, 60, 44, '+', () => this.stepVol('musicVolume', 0.15), { fontSize: 22 });

    // SFX Volume
    this.labels.sfx = this.add.text(155, 325, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 680, 338, 60, 44, '-', () => this.stepVol('sfxVolume', -0.15), { fontSize: 22 });
    createButton(this, 830, 338, 60, 44, '+', () => this.stepVol('sfxVolume', 0.15), { fontSize: 22 });

    // Mute All
    this.labels.mute = this.add.text(155, 395, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    this.muteBtn = createButton(this, 755, 408, 210, 44, 'TOGGLE MUTE', () => {
      const s = saveSystem.getData().settings;
      saveSystem.updateSetting('muted', !s.muted);
      audioSystem.updateEngine(0, false, false, true);
      this.refreshLabels();
    }, { fontSize: 16 });

    // Graphics Quality
    this.labels.gfx = this.add.text(155, 470, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 755, 483, 210, 44, 'CYCLE QUALITY', () => {
      const order = ['low', 'medium', 'high'];
      const cur = saveSystem.getData().settings.graphicsQuality || 'high';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      saveSystem.updateSetting('graphicsQuality', next);
      this.refreshLabels();
    }, { fontSize: 16 });

    // Fullscreen
    this.labels.fs = this.add.text(155, 545, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 755, 558, 210, 44, 'FULLSCREEN', () => {
      try {
        if (this.scale.isFullscreen) {
          this.scale.stopFullscreen();
        } else {
          this.scale.startFullscreen();
        }
      } catch {
        showToast(this, 'Fullscreen blocked by browser policy');
      }
      this.time.delayedCall(120, () => this.refreshLabels());
    }, { fontSize: 16 });

    // Landscape Guidance
    this.labels.guide = this.add.text(155, 620, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 755, 633, 210, 44, 'TOGGLE', () => {
      const s = saveSystem.getData().settings;
      saveSystem.updateSetting('landscapeGuidance', !s.landscapeGuidance);
      window.dispatchEvent(new CustomEvent('last-ride-settings-updated'));
      this.refreshLabels();
    }, { fontSize: 16 });

    // Resolution Scale
    this.labels.res = this.add.text(155, 695, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 755, 708, 210, 44, 'FIT / ENVELOP', () => {
      const s = saveSystem.getData().settings;
      const next = s.resolutionScale === 'fill' ? 'fit' : 'fill';
      saveSystem.updateSetting('resolutionScale', next);
      this.scale.scaleMode = next === 'fill' ? Phaser.Scale.ENVELOP : Phaser.Scale.FIT;
      this.scale.refresh();
      this.refreshLabels();
    }, { fontSize: 16 });

    // Camera Shake
    this.labels.shake = this.add.text(155, 770, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 755, 783, 210, 44, 'TOGGLE SHAKE', () => {
      const s = saveSystem.getData().settings;
      saveSystem.updateSetting('cameraShake', !s.cameraShake);
      this.refreshLabels();
    }, { fontSize: 16 });

    // Right Column: Mobile & Touch Controls + Reset Save
    createPanel(this, 1400, 520, 820, 740, { fillColor: THEME.colors.deepCharcoal, fillAlpha: 0.94, borderColor: 0x3b4d5a });
    this.add.text(1035, 190, 'CONTROLS & TOUCH', { fontFamily: FONTS.hud, fontSize: '26px', fontStyle: 'bold', color: THEME.colors.racingOrangeHex });

    // Touch Mode
    this.labels.touch = this.add.text(1035, 255, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 1635, 268, 220, 44, 'AUTO / ON / OFF', () => {
      const order = ['auto', 'always', 'off'];
      const cur = saveSystem.getData().settings.touchMode || 'auto';
      saveSystem.updateSetting('touchMode', order[(order.indexOf(cur) + 1) % order.length]);
      this.refreshLabels();
    }, { fontSize: 16 });

    // Control Layout
    this.labels.layout = this.add.text(1035, 330, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 1635, 343, 220, 44, 'CYCLE LAYOUT', () => {
      const order = ['standard', 'swapped', 'compact'];
      const cur = saveSystem.getData().settings.controlLayout || 'standard';
      saveSystem.updateSetting('controlLayout', order[(order.indexOf(cur) + 1) % order.length]);
      this.refreshLabels();
    }, { fontSize: 16 });

    // Button Size
    this.labels.btnScale = this.add.text(1035, 405, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 1560, 418, 60, 44, '-', () => this.stepControl('buttonScale', -0.1, 0.75, 1.3), { fontSize: 22 });
    createButton(this, 1710, 418, 60, 44, '+', () => this.stepControl('buttonScale', 0.1, 0.75, 1.3), { fontSize: 22 });

    // Button Opacity
    this.labels.btnOpacity = this.add.text(1035, 480, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 1560, 493, 60, 44, '-', () => this.stepControl('buttonOpacity', -0.12, 0.35, 1.0), { fontSize: 22 });
    createButton(this, 1710, 493, 60, 44, '+', () => this.stepControl('buttonOpacity', 0.12, 0.35, 1.0), { fontSize: 22 });

    // Vibration
    this.labels.vib = this.add.text(1035, 555, '', { fontFamily: FONTS.hud, fontSize: '22px', color: THEME.colors.softCreamHex });
    createButton(this, 1635, 568, 220, 44, 'TOGGLE HAPTIC', () => {
      const s = saveSystem.getData().settings;
      saveSystem.updateSetting('vibration', !s.vibration);
      this.refreshLabels();
    }, { fontSize: 16 });

    // Keyboard Guide Box
    createPanel(this, 1400, 685, 740, 120, { fillColor: THEME.colors.darkSlate, borderColor: 0x3b4d5a });
    this.add.text(
      1400,
      685,
      'KEYBOARD CONTROLS:\nD / RIGHT: Accelerate   •   A / LEFT: Brake   •   SPACE: Jump\nW / UP: Lean Forward   •   S / DOWN: Lean Back   •   SHIFT: Nitro   •   ESC: Pause',
      { fontFamily: FONTS.hud, fontSize: '18px', color: THEME.colors.softCreamHex, align: 'center', lineSpacing: 7 }
    ).setOrigin(0.5);

    // Reset Save Modal Trigger
    createButton(this, 1400, 815, 340, 56, 'RESET SAVE PROGRESS', () => {
      this.openResetModal();
    }, { fontSize: 18 });

    this.refreshLabels();
  }

  stepVol(key, delta) {
    const s = saveSystem.getData().settings;
    const next = Phaser.Math.Clamp(Number(((s[key] ?? 0.7) + delta).toFixed(2)), 0, 1);
    saveSystem.updateSetting(key, next);
    this.refreshLabels();
  }

  stepControl(key, delta, min, max) {
    const s = saveSystem.getData().settings;
    const next = Phaser.Math.Clamp(Number(((s[key] ?? 1.0) + delta).toFixed(2)), min, max);
    saveSystem.updateSetting(key, next);
    this.refreshLabels();
  }

  openResetModal() {
    const { container, cx, cy } = createModal(this, 560, 290, 'RESET PROGRESS?');
    const msg = this.add.text(cx, cy - 10, 'This erases all coins, upgrades, stars, and records.', {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#fca5a5',
      align: 'center',
      wordWrap: { width: 480 }
    }).setOrigin(0.5);

    const yes = createButton(this, cx - 120, cy + 75, 200, 52, 'CONFIRM RESET', () => {
      saveSystem.resetProgress();
      container.destroy();
      showToast(this, 'SAVE DATA RESET', '#fca5a5');
    }, { primary: true, fontSize: 17 });

    const no = createButton(this, cx + 120, cy + 75, 180, 52, 'CANCEL', () => {
      container.destroy();
    }, { fontSize: 18 });

    container.add([msg, yes, no]);
  }

  refreshLabels() {
    const s = saveSystem.getData().settings;
    this.labels.music.setText(`MUSIC VOLUME:  ${Math.round((s.musicVolume ?? 0.65) * 100)}%`);
    this.labels.sfx.setText(`SFX VOLUME:  ${Math.round((s.sfxVolume ?? 0.85) * 100)}%`);
    this.labels.mute.setText(`SOUND MUTE:  ${s.muted ? 'MUTED' : 'UNMUTED'}`);
    this.labels.gfx.setText(`GRAPHICS:  ${(s.graphicsQuality || 'high').toUpperCase()}`);
    this.labels.fs.setText(`FULLSCREEN:  ${this.scale.isFullscreen ? 'ON' : 'OFF'}`);
    this.labels.guide.setText(`LANDSCAPE PROMPT:  ${s.landscapeGuidance ? 'ON' : 'OFF'}`);
    this.labels.res.setText(`SCALING MODE:  ${s.resolutionScale === 'fill' ? 'FILL' : 'FIT'}`);
    this.labels.shake.setText(`CAMERA SHAKE:  ${s.cameraShake ? 'ON' : 'OFF'}`);

    this.labels.touch.setText(`TOUCH CONTROLS:  ${(s.touchMode || 'auto').toUpperCase()}`);
    this.labels.layout.setText(`CONTROL LAYOUT:  ${(s.controlLayout || 'standard').toUpperCase()}`);
    this.labels.btnScale.setText(`BUTTON SCALE:  ${Math.round((s.buttonScale ?? 1.0) * 100)}%`);
    this.labels.btnOpacity.setText(`BUTTON OPACITY:  ${Math.round((s.buttonOpacity ?? 0.78) * 100)}%`);
    this.labels.vib.setText(`HAPTIC VIBRATION:  ${s.vibration ? 'ON' : 'OFF'}`);
  }
}
