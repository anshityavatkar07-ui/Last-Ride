import { COLORS, FONTS } from '../config/constants.js';
import { audioSystem } from '../systems/AudioSystem.js';

export function createPanel(scene, x, y, width, height, options = {}) {
  const {
    fillColor = 0x0e131e,
    fillAlpha = 0.88,
    borderColor = 0x2f3b52,
    borderWidth = 2,
    radius = 14
  } = options;

  const g = scene.add.graphics();
  g.fillStyle(fillColor, fillAlpha);
  g.fillRoundedRect(x - width / 2, y - height / 2, width, height, radius);
  g.lineStyle(borderWidth, borderColor, 0.9);
  g.strokeRoundedRect(x - width / 2, y - height / 2, width, height, radius);

  // Subtle top bevel highlight
  g.lineStyle(1, 0xffffff, 0.08);
  g.beginPath();
  g.moveTo(x - width / 2 + radius, y - height / 2 + 2);
  g.lineTo(x + width / 2 - radius, y - height / 2 + 2);
  g.strokePath();

  return g;
}

export function createButton(scene, x, y, width, height, label, onClick, options = {}) {
  const {
    primary = false,
    fontSize = 24,
    disabled = false,
    sublabel = null
  } = options;

  const container = scene.add.container(x, y);

  const bg = scene.add.graphics();
  const glow = scene.add.graphics();
  glow.setAlpha(0);

  const drawBg = (hovered) => {
    bg.clear();
    glow.clear();

    if (disabled) {
      bg.fillStyle(0x161b26, 0.72);
      bg.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
      bg.lineStyle(1.5, 0x2a3140, 0.7);
      bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);
      return;
    }

    if (hovered) {
      glow.fillStyle(COLORS.accentOrange, 0.22);
      glow.fillRoundedRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10, 16);
    }

    const baseFill = primary ? (hovered ? 0xf58220 : 0xd96b14) : (hovered ? 0x1c2536 : 0x121824);
    const borderCol = primary ? 0xffb347 : (hovered ? COLORS.accentOrange : 0x334155);
    bg.fillStyle(baseFill, primary ? 0.96 : 0.88);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, 12);
    bg.lineStyle(hovered ? 2.5 : 1.8, borderCol, 0.95);
    bg.strokeRoundedRect(-width / 2, -height / 2, width, height, 12);

    // Top inner sheen
    bg.lineStyle(1, 0xffffff, primary ? 0.28 : 0.12);
    bg.beginPath();
    bg.moveTo(-width / 2 + 14, -height / 2 + 2);
    bg.lineTo(width / 2 - 14, -height / 2 + 2);
    bg.strokePath();
  };

  drawBg(false);
  container.add([glow, bg]);

  const textObj = scene.add.text(0, sublabel ? -9 : 0, label, {
    fontFamily: FONTS.hud,
    fontSize: `${fontSize}px`,
    fontStyle: 'bold',
    color: disabled ? '#64748b' : '#ffffff',
    letterSpacing: 2
  }).setOrigin(0.5);
  container.add(textObj);

  if (sublabel) {
    const subObj = scene.add.text(0, 15, sublabel, {
      fontFamily: FONTS.body,
      fontSize: '13px',
      color: disabled ? '#475569' : '#e2e8f0'
    }).setOrigin(0.5);
    container.add(subObj);
  }

  const hitZone = scene.add.zone(0, 0, width, height).setInteractive({ useHandCursor: !disabled });
  container.add(hitZone);

  if (!disabled) {
    hitZone.on('pointerover', () => {
      audioSystem.playHover();
      drawBg(true);
      glow.setAlpha(1);
      scene.tweens.add({
        targets: container,
        scaleX: 1.03,
        scaleY: 1.03,
        duration: 120,
        ease: 'Quad.easeOut'
      });
    });

    hitZone.on('pointerout', () => {
      drawBg(false);
      glow.setAlpha(0);
      scene.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Quad.easeOut'
      });
    });

    hitZone.on('pointerdown', () => {
      audioSystem.playClick();
      scene.tweens.add({
        targets: container,
        scaleX: 0.97,
        scaleY: 0.97,
        duration: 70,
        yoyo: true,
        onComplete: () => {
          if (onClick) onClick();
        }
      });
    });
  }

  container.setLabel = (newLabel) => textObj.setText(newLabel);
  return container;
}

export function createCoinBadge(scene, x, y, coins) {
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  bg.fillStyle(0x0e131e, 0.9);
  bg.fillRoundedRect(-105, -26, 210, 52, 26);
  bg.lineStyle(2, 0xfacc15, 0.65);
  bg.strokeRoundedRect(-105, -26, 210, 52, 26);

  const icon = scene.add.image(-68, 0, 'item_coin').setDisplaySize(34, 34);
  const txt = scene.add.text(-38, 0, `${coins.toLocaleString()}`, {
    fontFamily: FONTS.hud,
    fontSize: '26px',
    fontStyle: 'bold',
    color: '#fde047'
  }).setOrigin(0, 0.5);

  container.add([bg, icon, txt]);
  container.setCoins = (val) => txt.setText(`${val.toLocaleString()}`);
  return container;
}

export function fadeToScene(scene, targetKey, data = {}) {
  const cam = scene.cameras.main;
  cam.fadeOut(280, 7, 10, 16);
  cam.once('camerafadeoutcomplete', () => {
    scene.scene.start(targetKey, data);
  });
}

export function fadeInScene(scene) {
  scene.cameras.main.fadeIn(320, 7, 10, 16);
}
