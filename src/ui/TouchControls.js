import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { saveSystem } from '../systems/SaveSystem.js';

export class TouchControls {
  constructor(scene) {
    this.scene = scene;
    this.state = {
      accelerate: false,
      brake: false,
      leanForward: false,
      leanBack: false,
      nitro: false,
      jump: false
    };
    this.jumpQueued = false;
    this.buttons = [];
    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(106);

    // Enable up to 4 simultaneous pointers for multi-touch mobile racing
    scene.input.addPointer(3);

    this.buildControls();
    this.refreshVisibility();

    // Global safety release so no button stays stuck if finger slides/leaves canvas
    scene.input.on('pointerup', () => this.recomputeStates());
    scene.input.on('pointercancel', () => this.recomputeStates());
    scene.input.on('pointermove', () => this.recomputeStates());
  }

  shouldShow() {
    const s = saveSystem.getData().settings;
    if (s.touchMode === 'off') return false;
    if (s.touchMode === 'always') return true;
    const isTouch = Boolean(
      this.scene.sys.game.device.input.touch ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 1024
    );
    return isTouch;
  }

  refreshVisibility() {
    this.container.setVisible(this.shouldShow());
  }

  rebuild() {
    this.container.removeAll(true);
    this.buttons = [];
    this.buildControls();
    this.refreshVisibility();
  }

  buildControls() {
    const s = saveSystem.getData().settings;
    const scale = Phaser.Math.Clamp(s.buttonScale ?? 1.0, 0.75, 1.3);
    const alpha = Phaser.Math.Clamp(s.buttonOpacity ?? 0.78, 0.35, 1.0);
    const layout = s.controlLayout || 'standard'; // 'standard' | 'swapped' | 'compact'

    this.container.setAlpha(alpha);

    const gap = layout === 'compact' ? 128 * scale : 150 * scale;
    const leftBaseX = layout === 'swapped' ? GAME_WIDTH - 360 : 125;
    const rightBaseX = layout === 'swapped' ? 125 : GAME_WIDTH - 360;
    const baseY = GAME_HEIGHT - 125;

    // Left cluster: Brake, Lean Back, Lean Forward (or swapped)
    const leftSpecs = layout === 'swapped'
      ? [
          { action: 'jump', label: 'JUMP', sub: 'AIR', x: leftBaseX - gap * 0.1, y: baseY - 125 * scale, r: 58 * scale, accent: THEME.colors.warmGold },
          { action: 'nitro', label: 'NITRO', sub: 'BOOST', x: leftBaseX + gap * 0.95, y: baseY - 110 * scale, r: 56 * scale, accent: 0x38bdf8 },
          { action: 'accelerate', label: 'GAS', sub: 'THROTTLE', x: leftBaseX + gap * 0.95, y: baseY + 12, r: 70 * scale, accent: THEME.colors.racingOrange }
        ]
      : [
          { action: 'brake', label: 'BRAKE', sub: 'SLOW', x: leftBaseX, y: baseY + 10, r: 64 * scale, accent: 0xef4444 },
          { action: 'leanBack', label: 'WHEELIE', sub: 'BACK', x: leftBaseX + gap, y: baseY + 10, r: 56 * scale, accent: THEME.colors.mutedTeal },
          { action: 'leanForward', label: 'TUCK', sub: 'FRONT', x: leftBaseX + gap * 0.5, y: baseY - 115 * scale, r: 54 * scale, accent: THEME.colors.mutedTeal }
        ];

    // Right cluster: Accelerate, Jump, Nitro (or swapped)
    const rightSpecs = layout === 'swapped'
      ? [
          { action: 'brake', label: 'BRAKE', sub: 'SLOW', x: rightBaseX + gap * 1.1, y: baseY + 10, r: 64 * scale, accent: 0xef4444 },
          { action: 'leanBack', label: 'WHEELIE', sub: 'BACK', x: rightBaseX + gap * 0.15, y: baseY + 10, r: 56 * scale, accent: THEME.colors.mutedTeal },
          { action: 'leanForward', label: 'TUCK', sub: 'FRONT', x: rightBaseX + gap * 0.65, y: baseY - 115 * scale, r: 54 * scale, accent: THEME.colors.mutedTeal }
        ]
      : [
          { action: 'accelerate', label: 'GAS', sub: 'GO', x: rightBaseX + gap * 1.25, y: baseY + 8, r: 72 * scale, accent: THEME.colors.racingOrange },
          { action: 'jump', label: 'JUMP', sub: 'UP', x: rightBaseX + gap * 0.25, y: baseY + 12, r: 60 * scale, accent: THEME.colors.warmGold },
          { action: 'nitro', label: 'NITRO', sub: 'BOOST', x: rightBaseX + gap * 1.2, y: baseY - 135 * scale, r: 56 * scale, accent: 0x38bdf8 }
        ];

    [...leftSpecs, ...rightSpecs].forEach((spec) => this.createTouchPad(spec));
  }

  createTouchPad(spec) {
    const pad = this.scene.add.container(spec.x, spec.y);
    const bg = this.scene.add.graphics();
    const draw = (pressed) => {
      bg.clear();
      bg.fillStyle(pressed ? spec.accent : THEME.colors.deepCharcoal, pressed ? 0.85 : 0.72);
      bg.fillCircle(0, 0, spec.r);
      bg.lineStyle(pressed ? 4 : 2.5, spec.accent, 0.95);
      bg.strokeCircle(0, 0, spec.r);
    };
    draw(false);

    const txt = this.scene.add.text(0, -6, spec.label, {
      fontFamily: THEME.fonts.hud,
      fontSize: `${Math.round(spec.r * 0.34)}px`,
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex
    }).setOrigin(0.5);

    const sub = this.scene.add.text(0, Math.round(spec.r * 0.28), spec.sub, {
      fontFamily: THEME.fonts.body,
      fontSize: `${Math.max(10, Math.round(spec.r * 0.19))}px`,
      color: '#cbd5e1'
    }).setOrigin(0.5);

    const zone = this.scene.add.circle(0, 0, spec.r + 12, 0xffffff, 0.001).setInteractive();

    const btnEntry = {
      action: spec.action,
      x: spec.x,
      y: spec.y,
      r: spec.r + 14,
      activePointerIds: new Set(),
      draw,
      pad
    };

    zone.on('pointerdown', (pointer) => {
      btnEntry.activePointerIds.add(pointer.id);
      if (spec.action === 'jump') {
        this.jumpQueued = true;
      }
      if (saveSystem.getData().settings.vibration && navigator.vibrate) {
        try { navigator.vibrate(12); } catch {}
      }
      this.recomputeStates();
    });

    zone.on('pointerup', (pointer) => {
      btnEntry.activePointerIds.delete(pointer.id);
      this.recomputeStates();
    });

    zone.on('pointerout', (pointer) => {
      btnEntry.activePointerIds.delete(pointer.id);
      this.recomputeStates();
    });

    pad.add([bg, txt, sub, zone]);
    this.container.add(pad);
    this.buttons.push(btnEntry);
  }

  recomputeStates() {
    const pointers = this.scene.input.manager.pointers;
    const next = {
      accelerate: false,
      brake: false,
      leanForward: false,
      leanBack: false,
      nitro: false,
      jump: false
    };

    for (const btn of this.buttons) {
      // Remove any pointers that are no longer down
      for (const pid of Array.from(btn.activePointerIds)) {
        const ptr = pointers.find((p) => p.id === pid);
        if (!ptr || !ptr.isDown) {
          btn.activePointerIds.delete(pid);
        }
      }
      const isActive = btn.activePointerIds.size > 0;
      btn.draw(isActive);
      btn.pad.setScale(isActive ? 0.94 : 1.0);
      if (isActive) {
        next[btn.action] = true;
      }
    }
    this.state = next;
  }

  consumeJumpJustPressed() {
    const q = this.jumpQueued;
    this.jumpQueued = false;
    return q;
  }

  getInputState() {
    return {
      ...this.state,
      jumpJustPressed: this.consumeJumpJustPressed()
    };
  }
}
