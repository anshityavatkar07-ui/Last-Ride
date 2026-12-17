import Phaser from 'phaser';
import { FONTS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { saveSystem } from '../systems/SaveSystem.js';

const WEATHER_SPECS = {
  clear: {
    label: 'CLEAR SKIES',
    gripMod: 1.0,
    brakeMod: 1.0,
    tintColor: 0xfff4d6,
    tintAlpha: 0.04,
    fogAlpha: 0
  },
  rain: {
    label: 'HEAVY RAIN',
    gripMod: 0.86,
    brakeMod: 0.72,
    tintColor: 0x0f2544,
    tintAlpha: 0.24,
    fogAlpha: 0.14
  },
  thunderstorm: {
    label: 'THUNDERSTORM',
    gripMod: 0.82,
    brakeMod: 0.66,
    tintColor: 0x081326,
    tintAlpha: 0.38,
    fogAlpha: 0.22
  },
  fog: {
    label: 'DENSE MOUNTAIN FOG',
    gripMod: 0.94,
    brakeMod: 0.93,
    tintColor: 0xcbd5e1,
    tintAlpha: 0.28,
    fogAlpha: 0.44
  },
  snow: {
    label: 'HEAVY SNOWFALL',
    gripMod: 0.74,
    brakeMod: 0.76,
    tintColor: 0xdbeafe,
    tintAlpha: 0.22,
    fogAlpha: 0.2
  },
  sandstorm: {
    label: 'DESERT SANDSTORM',
    gripMod: 0.84,
    brakeMod: 0.85,
    tintColor: 0xc26d3d,
    tintAlpha: 0.3,
    fogAlpha: 0.32
  }
};

export class WeatherSystem {
  constructor(scene, initialWeather = 'clear') {
    this.scene = scene;
    this.currentType = initialWeather;
    this.thunderTimer = 3.5;
    this.splashTimer = 0;

    // Adaptive ambient lighting overlay (oversized by 120px to prevent edges showing on camera shake)
    this.lightingOverlay = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH + 120, GAME_HEIGHT + 120, 0x000000, 0)
      .setScrollFactor(0)
      .setDepth(52);

    // Fog / sandstorm visibility veil + drifting fog clouds
    this.fogVeil = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH + 120, GAME_HEIGHT + 120, 0xdbe4ee, 0)
      .setScrollFactor(0)
      .setDepth(53);

    this.fogBands = [];
    for (let i = 0; i < 6; i++) {
      const band = scene.add.image(i * 420, 420 + (i % 2) * 160, 'soft_glow')
        .setScale(5.2, 2.2)
        .setAlpha(0)
        .setScrollFactor(0)
        .setDepth(54);
      this.fogBands.push({ sprite: band, speed: 35 + i * 12 });
    }

    // Lightning flash layer
    this.lightningFlash = scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH + 120, GAME_HEIGHT + 120, 0xe0f2fe, 0)
      .setScrollFactor(0)
      .setDepth(58);

    // Optimized pooled particle sprites (95 particles reused cleanly)
    this.particles = [];
    for (let i = 0; i < 95; i++) {
      const rect = scene.add.rectangle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        3,
        18,
        0xffffff,
        0.5
      ).setScrollFactor(0).setDepth(55);
      this.particles.push({
        node: rect,
        vx: 0,
        vy: 0,
        size: Phaser.Math.FloatBetween(1.8, 4.4)
      });
    }

    // Road splash droplets pool for rain/thunderstorm
    this.splashes = [];
    for (let i = 0; i < 16; i++) {
      const sp = scene.add.ellipse(0, 0, 14, 5, 0xbae6fd, 0)
        .setDepth(24);
      this.splashes.push({ sprite: sp, life: 0 });
    }

    // Wet road reflection highlight overlay
    this.wetSheen = scene.add.graphics().setScrollFactor(0).setDepth(19);

    // Weather HUD badge
    this.weatherBadge = scene.add.text(56, 118, '', {
      fontFamily: FONTS.hud,
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#cbd5e1',
      backgroundColor: '#0b1019',
      padding: { x: 10, y: 4 }
    }).setScrollFactor(0).setDepth(101).setAlpha(0.88);

    this.applyWeather(initialWeather, false);
  }

  getSpec() {
    return WEATHER_SPECS[this.currentType] || WEATHER_SPECS.clear;
  }

  getPhysicsModifiers() {
    const spec = this.getSpec();
    return {
      gripMod: spec.gripMod,
      brakeMod: spec.brakeMod,
      isWet: this.currentType === 'rain' || this.currentType === 'thunderstorm'
    };
  }

  setWeather(nextType, announce = true) {
    if (!nextType || nextType === this.currentType) return;
    this.applyWeather(nextType, announce);
  }

  applyWeather(type, announce) {
    this.currentType = WEATHER_SPECS[type] ? type : 'clear';
    const spec = this.getSpec();

    this.scene.tweens.add({
      targets: this.lightingOverlay,
      fillAlpha: spec.tintAlpha,
      duration: 900
    });
    this.lightingOverlay.setFillStyle(spec.tintColor, this.lightingOverlay.fillAlpha);

    this.fogVeil.setFillStyle(type === 'sandstorm' ? 0xd97706 : 0xdbe4ee, this.fogVeil.fillAlpha);
    this.scene.tweens.add({
      targets: this.fogVeil,
      fillAlpha: spec.fogAlpha,
      duration: 1000
    });

    const bandAlpha = type === 'fog' ? 0.24 : (type === 'sandstorm' ? 0.22 : (type === 'thunderstorm' ? 0.1 : 0));
    const bandTint = type === 'sandstorm' ? 0xf59e0b : 0xe2e8f0;
    this.fogBands.forEach((b) => {
      b.sprite.setTint(bandTint);
      this.scene.tweens.add({ targets: b.sprite, alpha: bandAlpha, duration: 900 });
    });

    this.configureParticles(this.currentType);
    this.weatherBadge.setText(`WEATHER: ${spec.label}`);

    if (announce) {
      const alert = this.scene.add.text(GAME_WIDTH / 2, 130, `WEATHER SHIFT: ${spec.label}`, {
        fontFamily: FONTS.hud,
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#fde68a',
        backgroundColor: '#090e18',
        padding: { x: 16, y: 6 }
      }).setOrigin(0.5).setScrollFactor(0).setDepth(103);

      this.scene.tweens.add({
        targets: alert,
        alpha: 0,
        y: 108,
        duration: 2100,
        delay: 700,
        onComplete: () => alert.destroy()
      });
    }
  }

  configureParticles(type) {
    const gfx = saveSystem.getData().settings.graphicsQuality || 'high';
    const density = gfx === 'low' ? 0.35 : gfx === 'medium' ? 0.65 : 1.0;
    const maxRain = Math.round((type === 'thunderstorm' ? 95 : 72) * density);
    const maxSnow = Math.round(70 * density);
    const maxSand = Math.round(85 * density);
    const maxFog = Math.round(28 * density);
    const maxClear = Math.round(22 * density);

    this.particles.forEach((p, idx) => {
      if (type === 'rain' || type === 'thunderstorm') {
        const active = idx < maxRain;
        p.node.setVisible(active);
        p.node.setSize(2, type === 'thunderstorm' ? 28 : 22);
        p.node.setFillStyle(0xbae6fd, type === 'thunderstorm' ? 0.56 : 0.42);
        p.node.setRotation(type === 'thunderstorm' ? 0.3 : 0.22);
        p.vx = type === 'thunderstorm' ? -340 : -220;
        p.vy = type === 'thunderstorm' ? 1150 : 940;
      } else if (type === 'snow') {
        p.node.setVisible(idx < maxSnow);
        p.node.setSize(p.size * 1.9, p.size * 1.9);
        p.node.setFillStyle(0xffffff, 0.72);
        p.node.setRotation(0);
        p.vx = -130 - (idx % 4) * 28;
        p.vy = 140 + (idx % 5) * 26;
      } else if (type === 'sandstorm') {
        p.node.setVisible(idx < maxSand);
        p.node.setSize(p.size * 3.5, p.size * 1.2);
        p.node.setFillStyle(0xfdba74, 0.42);
        p.node.setRotation(0.05);
        p.vx = -620 - (idx % 5) * 80;
        p.vy = 40 + (idx % 3) * 25;
      } else if (type === 'fog') {
        p.node.setVisible(idx < maxFog);
        p.node.setSize(p.size * 3.5, p.size * 2.2);
        p.node.setFillStyle(0xe2e8f0, 0.18);
        p.node.setRotation(0);
        p.vx = -48;
        p.vy = -8;
      } else {
        p.node.setVisible(idx < maxClear);
        p.node.setSize(p.size * 1.2, p.size * 1.2);
        p.node.setFillStyle(0xfde68a, 0.28);
        p.node.setRotation(0);
        p.vx = -55;
        p.vy = -12;
      }
    });
  }

  update(dt, terrain, camScrollX, bikeX, bikeGrounded) {
    // Update screen particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.node.visible) continue;
      p.node.x += p.vx * dt;
      p.node.y += p.vy * dt;
      if (p.node.y > GAME_HEIGHT + 24) {
        p.node.y = -20;
        p.node.x = Phaser.Math.Between(0, GAME_WIDTH + 260);
      } else if (p.node.y < -24) {
        p.node.y = GAME_HEIGHT + 16;
      }
      if (p.node.x < -40) {
        p.node.x = GAME_WIDTH + 30;
      }
    }

    // Drift fog bands
    for (const b of this.fogBands) {
      if (b.sprite.alpha <= 0.01) continue;
      b.sprite.x -= b.speed * dt;
      if (b.sprite.x < -300) b.sprite.x = GAME_WIDTH + 300;
    }

    // Rain splashes along road surface & tire spray
    const isRain = this.currentType === 'rain' || this.currentType === 'thunderstorm';
    if (isRain && terrain) {
      this.splashTimer -= dt;
      if (this.splashTimer <= 0) {
        this.splashTimer = this.currentType === 'thunderstorm' ? 0.045 : 0.075;
        const inactive = this.splashes.find((s) => s.life <= 0);
        if (inactive) {
          const sx = camScrollX + Phaser.Math.Between(80, GAME_WIDTH - 80);
          const sy = terrain.getBaseY(sx) + Phaser.Math.Between(2, 24);
          inactive.sprite.setPosition(sx, sy).setScale(0.6).setAlpha(0.75);
          inactive.life = 0.28;
        }
      }

      if (bikeGrounded && Math.random() < 0.35) {
        const spray = this.splashes.find((s) => s.life <= 0);
        if (spray) {
          const sy = terrain.getBaseY(bikeX - 45) + 4;
          spray.sprite.setPosition(bikeX - 45, sy).setScale(1.1).setAlpha(0.8);
          spray.life = 0.24;
        }
      }
    }

    for (const s of this.splashes) {
      if (s.life > 0) {
        s.life -= dt;
        s.sprite.scaleX += 2.2 * dt;
        s.sprite.alpha = Math.max(0, s.life * 2.4);
      } else {
        s.sprite.alpha = 0;
      }
    }

    // Subtle road reflection shimmer during rain
    this.wetSheen.clear();
    if (isRain) {
      this.wetSheen.fillStyle(0x7dd3fc, 0.07);
      this.wetSheen.fillRect(0, GAME_HEIGHT - 290, GAME_WIDTH, 75);
    }

    // Lightning flashes during thunderstorms
    if (this.currentType === 'thunderstorm') {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = Phaser.Math.FloatBetween(4.0, 9.0);
        audioSystem.playThunder();
        this.lightningFlash.setAlpha(0.58);
        this.scene.tweens.add({
          targets: this.lightningFlash,
          alpha: 0,
          duration: 380,
          ease: 'Quad.easeOut'
        });
      }
    }
  }
}
