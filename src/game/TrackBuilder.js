import Phaser from 'phaser';

function createRng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const OBS_CONFIGS = {
  rock: { tex: 'obs_rock', w: 96, h: 66, dmg: 22, slow: 0.55, breakable: false },
  boulder: { tex: 'obs_boulder', w: 120, h: 96, dmg: 32, slow: 0.4, breakable: false },
  crate: { tex: 'obs_crate', w: 86, h: 86, dmg: 12, slow: 0.78, breakable: true },
  broken_fence: { tex: 'obs_broken_fence', w: 112, h: 74, dmg: 14, slow: 0.76, breakable: true },
  barrier: { tex: 'obs_barrier', w: 118, h: 82, dmg: 24, slow: 0.55, breakable: true },
  cone: { tex: 'obs_cone', w: 58, h: 72, dmg: 8, slow: 0.88, breakable: true },
  oil_spill: { tex: 'obs_oil_spill', w: 132, h: 38, dmg: 0, slow: 0.92, isOil: true },
  broken_bridge: { tex: 'obs_broken_bridge', w: 146, h: 46, dmg: 16, slow: 0.68, isBridge: true },
  ramp: { tex: 'obs_ramp', w: 146, h: 64, dmg: 0, slow: 1.0, isRamp: true },
  spikes: { tex: 'obs_spikes', w: 128, h: 36, dmg: 28, slow: 0.62, breakable: false },
  fallen_tree: { tex: 'obs_fallen_tree', w: 134, h: 68, dmg: 26, slow: 0.52, breakable: false },
  warning_sign: { tex: 'obs_warning_sign', w: 66, h: 108, dmg: 10, slow: 0.85, breakable: true }
};

export class TrackBuilder {
  constructor(scene, terrain, level, options = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.level = level;
    this.isEndless = Boolean(options.isEndless);
    this.rng = createRng((level.terrainSeed || 900) * 313 + (level.id || 1) * 17);

    this.collectibles = [];
    this.obstacles = [];
    this.checkpoints = [];
    this.restStopSpot = null;
    this.finishX = terrain.finishX;

    this.endlessObsCursor = terrain.startX + 760;
    this.endlessItemCursor = terrain.startX + 520;
    this.endlessStepIdx = 0;
  }

  build() {
    if (this.isEndless) {
      this.generateEndlessAhead(this.terrain.startX + 4200);
      return;
    }

    const startX = this.terrain.startX + 700;
    const endX = this.finishX - 450;

    // 1. Place Checkpoints evenly along route
    const cpCount = this.level.checkpoints || 2;
    const cpZones = [];
    for (let i = 1; i <= cpCount; i++) {
      const cx = this.terrain.startX + ((this.finishX - this.terrain.startX) * i) / (cpCount + 1);
      cpZones.push(cx);
      const cy = this.terrain.getBaseY(cx);

      const post = this.scene.add.container(cx, cy).setDepth(21);
      const pole = this.scene.add.rectangle(0, -82, 8, 164, 0x94a3b8);
      const banner = this.scene.add.rectangle(36, -142, 72, 34, 0x334155).setStrokeStyle(2, 0xf58220);
      const label = this.scene.add.text(36, -142, `CP ${i}`, {
        fontFamily: 'Rajdhani, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff'
      }).setOrigin(0.5);
      const glow = this.scene.add.circle(0, -166, 12, 0xf58220, 0.9);
      post.add([pole, banner, label, glow]);

      this.checkpoints.push({
        x: cx,
        triggered: false,
        banner,
        glow,
        post
      });
    }

    // Optional Roadside Rest Stop Bay near 50% track on selected missions
    if (this.level.hasRestStop) {
      const rx = this.terrain.startX + (this.finishX - this.terrain.startX) * 0.48;
      const ry = this.terrain.getBaseY(rx);
      const bay = this.scene.add.container(rx, ry).setDepth(21);
      const post = this.scene.add.rectangle(0, -76, 10, 152, 0x78350f);
      const sign = this.scene.add.rectangle(0, -138, 185, 44, 0x0f172a).setStrokeStyle(2.5, 0xf59e0b);
      const txt = this.scene.add.text(0, -138, 'REST STOP [E]', {
        fontFamily: 'Rajdhani, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#fde68a'
      }).setOrigin(0.5);
      const campfireGlow = this.scene.add.circle(-42, -16, 26, 0xf97316, 0.35);
      bay.add([post, sign, txt, campfireGlow]);
      this.restStopSpot = { x: rx, container: bay, used: false };
    }

    // 2. Place Obstacles & Ramps
    let cursorX = startX;
    const pool = this.level.obstaclePool;
    while (cursorX < endX) {
      const nearCp = cpZones.some((cpX) => Math.abs(cpX - cursorX) < 260);
      const nearRest = this.restStopSpot && Math.abs(this.restStopSpot.x - cursorX) < 260;
      if (!nearCp && !nearRest) {
        const kind = pool[Math.floor(this.rng() * pool.length)];
        this.spawnObstacle(kind, cursorX);

        if (kind === 'ramp') {
          this.spawnCoinArc(cursorX + 120, 5, 68, 138);
          cursorX += 240;
        }
      }
      const jitter = (this.rng() - 0.3) * 210;
      cursorX += this.level.obstacleSpacing + jitter;
    }

    // 3. Collectibles
    let itemX = this.terrain.startX + 480;
    let stepIdx = 0;
    while (itemX < endX) {
      stepIdx += 1;
      if (stepIdx % 5 === 0) {
        this.spawnCollectible('fuel', itemX, 46);
      } else if (stepIdx % 6 === 0) {
        this.spawnCollectible('nitro', itemX, 48);
      } else {
        const count = 3 + Math.floor(this.rng() * 3);
        this.spawnCoinLine(itemX, count, 62, 42);
      }
      itemX += 380 + this.rng() * 220;
    }

    if (this.level.hasMysteryKey) {
      const keyX = this.terrain.startX + (this.finishX - this.terrain.startX) * 0.64;
      this.spawnCollectible('key', keyX, 118);
    }

    // 4. Finish Arch
    this.buildFinishArch();
  }

  generateEndlessAhead(targetX) {
    const pool = this.level.obstaclePool;
    // Scale obstacle density smoothly as distance increases, keeping spacing fair & jumpable
    const distMeters = Math.max(0, (this.endlessObsCursor - this.terrain.startX) / 18);
    const dynamicSpacing = Math.max(350, 580 - distMeters * 0.032);

    while (this.endlessObsCursor < targetX) {
      const kind = pool[Math.floor(this.rng() * pool.length)];
      this.spawnObstacle(kind, this.endlessObsCursor);
      if (kind === 'ramp') {
        this.spawnCoinArc(this.endlessObsCursor + 120, 5, 68, 138);
        this.endlessObsCursor += 250;
      }
      this.endlessObsCursor += dynamicSpacing + (this.rng() - 0.3) * 190;
    }

    while (this.endlessItemCursor < targetX) {
      this.endlessStepIdx += 1;
      if (this.endlessStepIdx % 4 === 0) {
        this.spawnCollectible('fuel', this.endlessItemCursor, 46);
      } else if (this.endlessStepIdx % 5 === 0) {
        this.spawnCollectible('nitro', this.endlessItemCursor, 48);
      } else {
        const count = 3 + Math.floor(this.rng() * 3);
        this.spawnCoinLine(this.endlessItemCursor, count, 62, 42);
      }
      this.endlessItemCursor += 380 + this.rng() * 200;
    }
  }

  pruneBehind(minX) {
    this.obstacles = this.obstacles.filter((o) => {
      if (o.x < minX) {
        o.sprite?.destroy();
        return false;
      }
      return true;
    });
    this.collectibles = this.collectibles.filter((c) => {
      if (c.x < minX) {
        c.sprite?.destroy();
        c.glow?.destroy();
        return false;
      }
      return true;
    });
    this.terrain.pruneBehind(minX);
  }

  spawnObstacle(kind, x) {
    const y = this.terrain.getBaseY(x);
    const angle = this.terrain.getAngle(x);
    const cfg = OBS_CONFIGS[kind] || OBS_CONFIGS.rock;

    if (cfg.isRamp) {
      this.terrain.registerRamp(x, 150, 58);
      const sprite = this.scene.add.image(x, y + 8, cfg.tex)
        .setOrigin(0.5, 1)
        .setDisplaySize(162, 74)
        .setRotation(angle)
        .setDepth(20);
      this.obstacles.push({ kind, x, y, hit: false, nearMissed: false, sprite, cfg });
      return;
    }

    const offsetY = cfg.isOil || cfg.isBridge ? 14 : 6;
    const sprite = this.scene.add.image(x, y + offsetY, cfg.tex)
      .setOrigin(0.5, 1)
      .setDisplaySize(cfg.w, cfg.h)
      .setRotation(angle)
      .setDepth(22);

    this.obstacles.push({
      kind,
      x,
      y: y - cfg.h * 0.45,
      radiusX: cfg.w * 0.42,
      radiusY: cfg.h * 0.44,
      hit: false,
      nearMissed: false,
      sprite,
      cfg
    });
  }

  spawnCollectible(type, x, heightAboveGround = 48) {
    const texMap = {
      coin: 'item_coin',
      fuel: 'item_fuel',
      nitro: 'item_nitro',
      key: 'item_key'
    };
    const sizeMap = { coin: 46, fuel: 60, nitro: 62, key: 66 };
    const tintMap = { coin: 0xfacc15, fuel: 0xef4444, nitro: 0x38bdf8, key: 0xfde047 };

    const baseY = this.terrain.getY(x) - heightAboveGround;
    const glow = this.scene.add.image(x, baseY, 'soft_glow')
      .setScale(type === 'coin' ? 0.6 : 0.85)
      .setTint(tintMap[type])
      .setAlpha(0.45)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(22);

    const sprite = this.scene.add.image(x, baseY, texMap[type])
      .setDisplaySize(sizeMap[type], sizeMap[type])
      .setDepth(23);

    this.scene.tweens.add({
      targets: [sprite, glow],
      y: baseY - 8,
      duration: 900 + this.rng() * 350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    this.collectibles.push({ type, x, y: baseY, collected: false, sprite, glow });
  }

  spawnCoinLine(startX, count, spacing, heightAboveGround) {
    for (let i = 0; i < count; i++) {
      this.spawnCollectible('coin', startX + i * spacing, heightAboveGround);
    }
  }

  spawnCoinArc(startX, count, spacing, peakHeight) {
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const arc = Math.sin(t * Math.PI) * peakHeight + 48;
      this.spawnCollectible('coin', startX + i * spacing, arc);
    }
  }

  buildFinishArch() {
    const fx = this.finishX;
    const fy = this.terrain.getBaseY(fx);
    const arch = this.scene.add.container(fx, fy).setDepth(25);

    const leftPole = this.scene.add.rectangle(-16, -130, 12, 260, 0xf8fafc);
    const rightPole = this.scene.add.rectangle(16, -130, 12, 260, 0xf8fafc);
    const banner = this.scene.add.rectangle(0, -225, 190, 48, 0x0f172a).setStrokeStyle(3, 0xf58220);
    const txt = this.scene.add.text(0, -225, 'FINISH', {
      fontFamily: 'Rajdhani, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#fde047',
      letterSpacing: 4
    }).setOrigin(0.5);

    const checker = this.scene.add.graphics();
    for (let c = 0; c < 12; c++) {
      for (let r = 0; r < 2; r++) {
        checker.fillStyle((c + r) % 2 === 0 ? 0xffffff : 0x0f172a, 1);
        checker.fillRect(-90 + c * 15, -264 + r * 12, 15, 12);
      }
    }

    arch.add([leftPole, rightPole, banner, txt, checker]);
  }
}
