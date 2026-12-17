import Phaser from 'phaser';
import { getCustomizationConfig } from '../data/customization.js';

/**
 * Builds visual customization layers (paint accent, custom wheels, exhaust, headlight)
 * for either gameplay ('game') or garage showcase ('garage').
 */
export function attachBikeCustomVisuals(scene, container, customConfig, mode = 'game') {
  const cfg = getCustomizationConfig(customConfig);
  const isGarage = mode === 'garage';

  // Coordinates tailored to sprite scale in GameScene vs GarageScene
  const coords = isGarage
    ? {
        rearWheel: { x: -222, y: 66, r: 90 },
        frontWheel: { x: 224, y: 66, r: 90 },
        tank: { x: 30, y: -74, w: 120, h: 24 },
        exhaust: { x: -136, y: 98, len: 122, h: 20 },
        headlight: { x: 196, y: -96, r: 22, beamX: 280, beamY: -96 }
      }
    : {
        rearWheel: { x: -53, y: 21, r: 21 },
        frontWheel: { x: 54, y: 21, r: 21 },
        tank: { x: 5, y: -15, w: 30, h: 7 },
        exhaust: { x: -48, y: 23, len: 34, h: 7 },
        headlight: { x: 56, y: -20, r: 7, beamX: 78, beamY: -20 }
      };

  const parts = {
    cfg,
    wheelSpinners: [],
    updateWheelSpin(vx, dt) {
      const angular = (vx / Math.max(12, coords.rearWheel.r)) * dt;
      for (const w of this.wheelSpinners) {
        w.rotation += angular;
      }
    }
  };

  // Paint tank stripe & fender accent overlay
  const paintOverlay = scene.add.graphics();
  paintOverlay.fillStyle(cfg.paint.color, cfg.paint.id === 'obsidian' ? 0.15 : 0.62);
  paintOverlay.fillRoundedRect(
    coords.tank.x - coords.tank.w / 2,
    coords.tank.y - coords.tank.h / 2,
    coords.tank.w,
    coords.tank.h,
    isGarage ? 12 : 4
  );
  paintOverlay.fillStyle(cfg.paint.trim, 0.9);
  paintOverlay.fillRoundedRect(
    coords.tank.x - coords.tank.w * 0.42,
    coords.tank.y - 2,
    coords.tank.w * 0.84,
    isGarage ? 7 : 3,
    2
  );
  container.add(paintOverlay);

  // Custom Wheels (spinning rim & spoke overlay)
  [coords.rearWheel, coords.frontWheel].forEach((wp) => {
    const wheelG = scene.add.graphics();
    wheelG.setPosition(wp.x, wp.y);
    wheelG.lineStyle(isGarage ? 7 : 2.6, cfg.wheels.rimColor, 0.92);
    wheelG.strokeCircle(0, 0, wp.r * 0.72);
    wheelG.lineStyle(isGarage ? 4 : 1.6, cfg.wheels.spokeColor, 0.88);
    const spokes = cfg.wheels.id === 'carbon_sport' ? 3 : (cfg.wheels.id === 'gold_alloy' ? 5 : 8);
    for (let s = 0; s < spokes; s++) {
      const ang = (s / spokes) * Math.PI * 2;
      wheelG.beginPath();
      wheelG.moveTo(0, 0);
      wheelG.lineTo(Math.cos(ang) * wp.r * 0.7, Math.sin(ang) * wp.r * 0.7);
      wheelG.strokePath();
    }
    wheelG.fillStyle(cfg.wheels.rimColor, 1);
    wheelG.fillCircle(0, 0, isGarage ? 13 : 4);
    container.add(wheelG);
    parts.wheelSpinners.push(wheelG);
  });

  // Custom Exhaust pipe
  const exh = scene.add.graphics();
  const exhLen = isGarage ? coords.exhaust.len * (cfg.exhaust.length / 44) : cfg.exhaust.length * 0.78;
  exh.fillStyle(cfg.exhaust.bodyColor, 0.94);
  exh.fillRoundedRect(coords.exhaust.x - exhLen * 0.5, coords.exhaust.y - coords.exhaust.h / 2, exhLen, coords.exhaust.h, 4);
  exh.fillStyle(cfg.exhaust.tipColor, 1);
  exh.fillRoundedRect(coords.exhaust.x - exhLen * 0.5 - (isGarage ? 10 : 4), coords.exhaust.y - coords.exhaust.h / 2 - 1, isGarage ? 14 : 6, coords.exhaust.h + 2, 3);
  container.add(exh);

  // Custom Headlight glow lens & beam
  const beam = scene.add.image(coords.headlight.beamX, coords.headlight.beamY, 'soft_glow')
    .setScale(cfg.headlight.beamScaleX * (isGarage ? 1.6 : 1.0), isGarage ? 1.1 : 0.72)
    .setTint(cfg.headlight.beamColor)
    .setAlpha(cfg.headlight.beamAlpha)
    .setBlendMode(Phaser.BlendModes.ADD);

  const lens = scene.add.circle(coords.headlight.x, coords.headlight.y, coords.headlight.r, cfg.headlight.beamColor, 0.85)
    .setBlendMode(Phaser.BlendModes.ADD);

  container.add([beam, lens]);
  parts.beam = beam;
  parts.paintOverlay = paintOverlay;

  return parts;
}
