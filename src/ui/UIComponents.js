import { THEME } from '../config/theme.js';
import { audioSystem } from '../systems/AudioSystem.js';

const C = THEME.colors;
const F = THEME.fonts;

export function createPanel(scene, x, y, width, height, options = {}) {
  const {
    fillColor = C.deepCharcoal,
    fillAlpha = 0.88,
    borderColor = 0x3b4d5a,
    borderWidth = 2,
    radius = 16
  } = options;

  const g = scene.add.graphics();
  // Soft drop shadow
  g.fillStyle(0x060a0e, 0.45);
  g.fillRoundedRect(x - width / 2 + 4, y - height / 2 + 6, width, height, radius);

  // Dark glass fill
  g.fillStyle(fillColor, fillAlpha);
  g.fillRoundedRect(x - width / 2, y - height / 2, width, height, radius);

  // Subtle top slate sheen
  g.fillStyle(C.darkSlate, 0.35);
  g.fillRoundedRect(x - width / 2 + 2, y - height / 2 + 2, width - 4, Math.min(44, height * 0.25), { tl: radius, tr: radius, bl: 4, br: 4 });

  // Outer border
  g.lineStyle(borderWidth, borderColor, 0.92);
  g.strokeRoundedRect(x - width / 2, y - height / 2, width, height, radius);

  // Top highlight line
  g.lineStyle(1, C.softCream, 0.14);
  g.beginPath();
  g.moveTo(x - width / 2 + radius, y - height / 2 + 2);
  g.lineTo(x + width / 2 - radius, y - height / 2 + 2);
  g.strokePath();

  return g;
}

export function createButton(scene, x, y, width, height, label, onClick, options = {}) {
  const {
    primary = false,
    fontSize = 23,
    disabled = false,
    sublabel = null,
    radius = 14
  } = options;

  const container = scene.add.container(x, y);
  const shadow = scene.add.graphics();
  const glow = scene.add.graphics().setAlpha(0);
  const bg = scene.add.graphics();

  const drawState = (state = 'normal') => {
    bg.clear();
    glow.clear();
    shadow.clear();

    shadow.fillStyle(0x05080c, 0.45);
    shadow.fillRoundedRect(-width / 2 + 2, -height / 2 + 5, width, height, radius);

    if (disabled) {
      bg.fillStyle(0x161f28, 0.72);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
      bg.lineStyle(1.5, 0x2a3945, 0.7);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
      return;
    }

    if (state === 'hover' || state === 'pressed') {
      glow.fillStyle(C.racingOrange, state === 'pressed' ? 0.34 : 0.22);
      glow.fillRoundedRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10, radius + 4);
    }

    const fillCol = primary
      ? (state === 'pressed' ? 0xc26c29 : state === 'hover' ? C.warmGold : C.racingOrange)
      : (state === 'pressed' ? 0x151e27 : state === 'hover' ? 0x2a3a46 : C.darkSlate);

    const borderCol = primary
      ? C.warmGold
      : (state === 'hover' || state === 'pressed' ? C.racingOrange : 0x425666);

    bg.fillStyle(fillCol, primary ? 0.98 : 0.92);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
    bg.lineStyle(state === 'hover' ? 2.4 : 1.8, borderCol, 0.96);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);

    // Top inner glass highlight
    bg.lineStyle(1.2, 0xffffff, primary ? 0.32 : 0.14);
    bg.beginPath();
    bg.moveTo(-width / 2 + radius, -height / 2 + 2);
    bg.lineTo(width / 2 - radius, -height / 2 + 2);
    bg.strokePath();
  };

  drawState('normal');
  container.add([shadow, glow, bg]);

  const textObj = scene.add.text(0, sublabel ? -9 : 0, label, {
    fontFamily: F.hud,
    fontSize: `${fontSize}px`,
    fontStyle: 'bold',
    color: disabled ? '#64748b' : (primary ? '#111820' : C.softCreamHex),
    letterSpacing: 2
  }).setOrigin(0.5);
  container.add(textObj);

  let subObj = null;
  if (sublabel) {
    subObj = scene.add.text(0, 15, sublabel, {
      fontFamily: F.body,
      fontSize: '13px',
      color: disabled ? '#4b5c69' : (primary ? '#1c2630' : '#9db1b8')
    }).setOrigin(0.5);
    container.add(subObj);
  }

  const hitZone = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: !disabled });
  container.add(hitZone);

  if (!disabled) {
    hitZone.on('pointerover', () => {
      audioSystem.playHover();
      drawState('hover');
      glow.setAlpha(1);
      scene.tweens.add({ targets: container, scaleX: 1.03, scaleY: 1.03, duration: THEME.anim.hoverDuration, ease: 'Quad.easeOut' });
    });

    hitZone.on('pointerout', () => {
      drawState('normal');
      glow.setAlpha(0);
      scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: THEME.anim.hoverDuration, ease: 'Quad.easeOut' });
    });

    hitZone.on('pointerdown', () => {
      audioSystem.playClick();
      drawState('pressed');
      scene.tweens.add({
        targets: container,
        scaleX: 0.96,
        scaleY: 0.96,
        duration: THEME.anim.pressDuration,
        yoyo: true
      });
      scene.time.delayedCall(90, () => {
        if (!scene.scene.isActive()) return;
        drawState('normal');
        if (onClick) onClick();
      });
    });
  }

  container.setLabel = (newLabel) => textObj.setText(newLabel);
  container.setSublabel = (newSub) => subObj?.setText(newSub);
  return container;
}

export function createIconButton(scene, x, y, size, iconText, onClick, options = {}) {
  return createButton(scene, x, y, size, size, iconText, onClick, {
    fontSize: options.fontSize || Math.round(size * 0.42),
    primary: options.primary || false,
    radius: options.radius || 14
  });
}

export function createProgressBar(scene, x, y, width, height, progress = 0, fillColor = C.racingOrange) {
  const container = scene.add.container(x, y);
  const track = scene.add.graphics();
  track.fillStyle(0x0b1016, 0.95);
  track.fillRoundedRect(-width / 2, -height / 2, width, height, height / 2);
  track.lineStyle(1.5, 0x354856, 0.9);
  track.strokeRoundedRect(-width / 2, -height / 2, width, height, height / 2);

  const fill = scene.add.graphics();
  const drawFill = (p) => {
    const clamped = Math.max(0, Math.min(1, p));
    fill.clear();
    if (clamped > 0.005) {
      fill.fillStyle(fillColor, 1);
      fill.fillRoundedRect(-width / 2 + 2, -height / 2 + 2, Math.max(height - 4, (width - 4) * clamped), height - 4, (height - 4) / 2);
    }
  };
  drawFill(progress);
  container.add([track, fill]);
  container.setProgress = drawFill;
  return container;
}

export function createCoinBadge(scene, x, y, coins) {
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  bg.fillStyle(C.deepCharcoal, 0.92);
  bg.fillRoundedRect(-112, -26, 224, 52, 26);
  bg.lineStyle(2, C.warmGold, 0.8);
  bg.strokeRoundedRect(-112, -26, 224, 52, 26);

  const icon = scene.add.image(-74, 0, 'item_coin').setDisplaySize(34, 34);
  const txt = scene.add.text(-44, 0, `${coins.toLocaleString()}`, {
    fontFamily: F.hud,
    fontSize: '26px',
    fontStyle: 'bold',
    color: C.warmGoldHex
  }).setOrigin(0, 0.5);

  container.add([bg, icon, txt]);
  container.setCoins = (val) => {
    txt.setText(`${val.toLocaleString()}`);
    scene.tweens.add({ targets: container, scaleX: 1.07, scaleY: 1.07, duration: 110, yoyo: true });
  };
  return container;
}

export function createModal(scene, width, height, title, options = {}) {
  const container = scene.add.container(0, 0).setDepth(options.depth || 140).setScrollFactor(0);
  const cx = 960;
  const cy = 540;

  const backdrop = scene.add.rectangle(cx, cy, 1920, 1080, 0x05080c, 0.76).setInteractive();
  const panel = createPanel(scene, cx, cy, width, height, {
    fillColor: C.deepCharcoal,
    fillAlpha: 0.97,
    borderColor: options.borderColor || C.racingOrange,
    radius: 18
  });

  const titleObj = scene.add.text(cx, cy - height / 2 + 54, title, {
    fontFamily: F.display,
    fontSize: '36px',
    fontStyle: 'bold',
    color: C.softCreamHex,
    letterSpacing: 3
  }).setOrigin(0.5);

  container.add([backdrop, panel, titleObj]);
  container.setScale(0.95).setAlpha(0);
  scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, alpha: 1, duration: THEME.anim.modalDuration, ease: 'Back.easeOut' });
  return { container, cx, cy, width, height };
}

export function showToast(scene, message, color = C.warmGoldHex) {
  const toast = scene.add.text(960, 145, message, {
    fontFamily: F.hud,
    fontSize: '23px',
    fontStyle: 'bold',
    color,
    backgroundColor: '#111820',
    padding: { x: 20, y: 10 }
  }).setOrigin(0.5).setScrollFactor(0).setDepth(160);

  scene.tweens.add({
    targets: toast,
    y: 112,
    alpha: 0,
    duration: 1400,
    delay: 650,
    ease: 'Cubic.easeOut',
    onComplete: () => toast.destroy()
  });
}

export function fadeToScene(scene, targetKey, data = {}) {
  const cam = scene.cameras.main;
  cam.fadeOut(THEME.anim.fadeDuration, 17, 24, 32);
  cam.once('camerafadeoutcomplete', () => {
    scene.scene.start(targetKey, data);
  });
}

export function fadeInScene(scene) {
  scene.cameras.main.fadeIn(THEME.anim.fadeDuration, 17, 24, 32);
}
