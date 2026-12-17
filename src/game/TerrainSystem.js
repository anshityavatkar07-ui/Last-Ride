export const PIXELS_PER_METER = 18;

export class TerrainSystem {
  constructor(scene, level, chapter, options = {}) {
    this.scene = scene;
    this.level = level;
    this.chapter = chapter;
    this.isEndless = Boolean(options.isEndless);

    this.baseY = 785;
    this.startX = 320;
    this.finishX = this.isEndless ? 99999999 : this.startX + level.distanceMeters * PIXELS_PER_METER;
    this.worldWidth = this.isEndless ? 99999999 : this.finishX + 1800;

    // Seeded pseudo-random terrain harmonics
    const s = level.terrainSeed;
    this.p1 = ((s * 97) % 628) / 100;
    this.p2 = ((s * 173) % 628) / 100;
    this.p3 = ((s * 251) % 628) / 100;

    this.ramps = [];
    this.brokenBridges = [];

    this.graphics = scene.add.graphics().setDepth(15);
    this.lastDrawnStart = -99999;
  }

  registerRamp(x, width = 145, height = 56) {
    this.ramps.push({ x, width, height });
  }

  pruneBehind(minX) {
    if (this.ramps.length > 24) {
      this.ramps = this.ramps.filter((r) => r.x > minX);
    }
  }

  getBaseY(x) {
    if (x <= this.startX + 360) {
      return this.baseY;
    }

    const dx = x - (this.startX + 360);
    const introBlend = Math.min(1, dx / 450);

    let outroBlend = 1;
    if (!this.isEndless) {
      const distToFinish = this.finishX - x;
      outroBlend = distToFinish < 500 ? Math.max(0, distToFinish / 500) : 1;
    }

    // In endless mode, gradually escalate hill amplitude safely over distance
    const endlessAmpBoost = this.isEndless ? Math.min(1.55, 1 + dx / 120000) : 1;
    const blend = introBlend * outroBlend;
    const amp = this.level.hillAmp * endlessAmpBoost * blend;
    const freq = this.level.hillFreq;
    const steep = this.level.steepness;

    const w1 = Math.sin(dx * freq + this.p1) * amp;
    const w2 = Math.sin(dx * freq * 1.93 + this.p2) * (amp * 0.42 * steep);
    const w3 = Math.cos(dx * freq * 0.47 + this.p3) * (amp * 0.55);

    return this.baseY + (w1 + w2 + w3) * 0.65;
  }

  getY(x) {
    let y = this.getBaseY(x);

    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x >= r.x - r.width * 0.5 && x <= r.x + r.width * 0.5) {
        const t = (x - (r.x - r.width * 0.5)) / r.width;
        if (t <= 0.88) {
          y -= (t / 0.88) * r.height;
        }
      }
    }

    return y;
  }

  getAngle(x) {
    const step = 8;
    const y1 = this.getY(x - step);
    const y2 = this.getY(x + step);
    return Math.atan2(y2 - y1, step * 2);
  }

  drawAroundCamera(camX, force = false) {
    const viewStart = Math.max(-400, Math.floor((camX - 300) / 120) * 120);
    if (!force && Math.abs(viewStart - this.lastDrawnStart) < 240) {
      return;
    }
    this.lastDrawnStart = viewStart;
    const viewEnd = viewStart + 2760;
    const step = 20;

    const g = this.graphics;
    g.clear();

    const ch = this.chapter;
    const bottomY = 1480;

    // 1. Multi-layered cliff & earth embankment below road
    g.fillStyle(ch.roadBottomColor, 1);
    g.beginPath();
    g.moveTo(viewStart, bottomY);
    for (let x = viewStart; x <= viewEnd; x += step) {
      g.lineTo(x, this.getBaseY(x) + 18);
    }
    g.lineTo(viewEnd, bottomY);
    g.closePath();
    g.fillPath();

    const strataColors = [
      { offset: 44, height: 48, color: ch.shoulderColor, alpha: 0.48 },
      { offset: 92, height: 85, color: 0x1c212b, alpha: 0.55 },
      { offset: 175, height: 150, color: 0x12161f, alpha: 0.72 }
    ];
    for (const band of strataColors) {
      g.fillStyle(band.color, band.alpha);
      g.beginPath();
      for (let x = viewStart; x <= viewEnd; x += step) {
        const y = this.getBaseY(x) + band.offset + Math.sin(x * 0.014) * 6;
        if (x === viewStart) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      for (let x = viewEnd; x >= viewStart; x -= step) {
        const y = this.getBaseY(x) + band.offset + band.height + Math.cos(x * 0.011) * 7;
        g.lineTo(x, y);
      }
      g.closePath();
      g.fillPath();
    }

    g.lineStyle(2, ch.roadEdgeColor, 0.22);
    const ribPeriod = 140;
    const firstRib = Math.floor(viewStart / ribPeriod) * ribPeriod;
    for (let rx = firstRib; rx < viewEnd; rx += ribPeriod) {
      const ry = this.getBaseY(rx) + 46;
      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(rx - 22, ry + 52);
      g.strokePath();
    }

    // 2. Roadside shoulder band
    g.fillStyle(ch.shoulderColor, 1);
    g.beginPath();
    for (let x = viewStart; x <= viewEnd; x += step) {
      const y = this.getBaseY(x);
      if (x === viewStart) g.moveTo(x, y - 6);
      else g.lineTo(x, y - 6);
    }
    for (let x = viewEnd; x >= viewStart; x -= step) {
      g.lineTo(x, this.getBaseY(x) + 46);
    }
    g.closePath();
    g.fillPath();

    // 3. Asphalt road surface
    g.fillStyle(ch.roadTopColor, 1);
    g.beginPath();
    for (let x = viewStart; x <= viewEnd; x += step) {
      const y = this.getBaseY(x);
      if (x === viewStart) g.moveTo(x, y - 2);
      else g.lineTo(x, y - 2);
    }
    for (let x = viewEnd; x >= viewStart; x -= step) {
      g.lineTo(x, this.getBaseY(x) + 34);
    }
    g.closePath();
    g.fillPath();

    // 4. Top curb highlight
    g.lineStyle(4, ch.roadEdgeColor, 0.95);
    g.beginPath();
    for (let x = viewStart; x <= viewEnd; x += step) {
      const y = this.getBaseY(x) - 2;
      if (x === viewStart) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    // 5. Dashed highway center line
    g.lineStyle(3, ch.lineColor, 0.72);
    const dashLen = 48;
    const gapLen = 44;
    const period = dashLen + gapLen;
    const firstDash = Math.floor(viewStart / period) * period;
    for (let dx = firstDash; dx < viewEnd; dx += period) {
      const x1 = Math.max(viewStart, dx);
      const x2 = Math.min(viewEnd, dx + dashLen);
      if (x2 <= x1) continue;
      g.beginPath();
      g.moveTo(x1, this.getBaseY(x1) + 15);
      g.lineTo(x2, this.getBaseY(x2) + 15);
      g.strokePath();
    }

    if (ch.id === 3) {
      g.lineStyle(2, 0xe879f9, 0.35);
      for (let dx = firstDash; dx < viewEnd; dx += period * 2) {
        g.beginPath();
        g.moveTo(dx, this.getBaseY(dx) + 25);
        g.lineTo(dx + 65, this.getBaseY(dx + 65) + 25);
        g.strokePath();
      }
    }
  }
}
