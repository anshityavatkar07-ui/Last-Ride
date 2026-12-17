import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants.js';
import { saveSystem } from '../systems/SaveSystem.js';

export class CameraSystem {
  constructor(scene, worldWidth) {
    this.scene = scene;
    this.cam = scene.cameras.main;
    this.cam.setBounds(0, -360, worldWidth, 1700);

    this.introTimer = 1.45;
    this.slowMoTimer = 0;
    this.targetTimeScale = 1.0;
    this.baseZoom = 0.84;

    // Speed-line motion blur streaks on left/right edges at high velocity
    this.speedLines = [];
    for (let i = 0; i < 14; i++) {
      const line = scene.add.rectangle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(120, GAME_HEIGHT - 140),
        Phaser.Math.Between(90, 220),
        2.5,
        0xffffff,
        0
      ).setScrollFactor(0).setDepth(60);
      this.speedLines.push({ node: line, speed: Phaser.Math.Between(1400, 2400) });
    }
  }

  triggerStuntSlowMo(duration = 0.42) {
    this.slowMoTimer = Math.max(this.slowMoTimer, duration);
  }

  setSlowMo(scale = 1.0) {
    this.targetTimeScale = scale;
    this.scene.time.timeScale = scale;
  }

  triggerFinishCinematic() {
    this.slowMoTimer = 0.7;
  }

  triggerLandingKick(impactRatio = 0.4) {
    if (!saveSystem.getData().settings.cameraShake) return;
    if (impactRatio > 0.35) {
      this.cam.shake(120, 0.004 * impactRatio);
    }
  }

  update(dtRaw, bike, maxSpeedPx) {
    const dt = Math.min(0.033, dtRaw);

    // Handle slow-motion ramp cleanly
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= dt;
      this.targetTimeScale = 0.52;
    } else {
      this.targetTimeScale = 1.0;
    }
    this.scene.time.timeScale = Phaser.Math.Linear(this.scene.time.timeScale, this.targetTimeScale, Math.min(1, 10 * dt));

    // Chapter intro sweep over first 1.45s
    if (this.introTimer > 0) {
      this.introTimer = Math.max(0, this.introTimer - dt);
    }
    const introProgress = 1 - this.introTimer / 1.45;

    const speedRatio = Phaser.Math.Clamp(bike.vx / Math.max(1, maxSpeedPx), 0, 1.35);

    // Look ahead dynamically without ever losing sight of the motorcycle
    const lookAhead = Phaser.Math.Clamp(440 + speedRatio * 210, 420, 680);
    const targetCamX = Math.max(0, bike.x - lookAhead);
    const targetCamY = Phaser.Math.Clamp(bike.y - 610, -290, 165);

    this.cam.scrollX = Phaser.Math.Linear(this.cam.scrollX, targetCamX, Math.min(1, 9.0 * dt));
    this.cam.scrollY = Phaser.Math.Linear(this.cam.scrollY, targetCamY, Math.min(1, 6.2 * dt));

    // Speed-based zoom + stunt slow-mo zoom + intro zoom-in
    const speedZoom = 1.0 - speedRatio * 0.065 - (bike.isNitroActive ? 0.035 : 0);
    const slowMoZoomBoost = this.slowMoTimer > 0 ? 0.045 : 0;
    const desiredZoom = Phaser.Math.Linear(0.84, speedZoom + slowMoZoomBoost, Math.min(1, introProgress * 1.4));

    this.cam.setZoom(Phaser.Math.Linear(this.cam.zoom, desiredZoom, Math.min(1, 4.5 * dt)));

    // Speed / motion-blur streaks above 72% speed or during Nitro (disabled on Low graphics)
    const gfx = saveSystem.getData().settings.graphicsQuality || 'high';
    const streakIntensity = gfx === 'low'
      ? 0
      : bike.isNitroActive
        ? 0.34
        : (speedRatio > 0.72 ? (speedRatio - 0.72) * 0.75 : 0);

    for (let i = 0; i < this.speedLines.length; i++) {
      const sl = this.speedLines[i];
      sl.node.setAlpha(streakIntensity * (i % 2 === 0 ? 1 : 0.6));
      if (streakIntensity > 0.02) {
        sl.node.x -= sl.speed * dt;
        if (sl.node.x < -250) {
          sl.node.x = GAME_WIDTH + 180;
          sl.node.y = Phaser.Math.Between(110, GAME_HEIGHT - 130);
        }
      }
    }
  }
}
