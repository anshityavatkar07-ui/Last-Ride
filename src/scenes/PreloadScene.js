import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.PRELOAD });
  }

  preload() {
    const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg');
    bg.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    bg.setAlpha(0.28);

    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x070a10, 0.72);
    overlay.setDepth(1);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120, 'LAST RIDE', {
      fontFamily: FONTS.display,
      fontSize: '78px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 10
    }).setOrigin(0.5).setDepth(2);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 48, 'BEYOND THE HORIZON', {
      fontFamily: FONTS.hud,
      fontSize: '28px',
      color: COLORS.accentOrangeHex,
      letterSpacing: 8
    }).setOrigin(0.5).setDepth(2);

    const barW = 560;
    const barH = 14;
    const barX = GAME_WIDTH / 2 - barW / 2;
    const barY = GAME_HEIGHT / 2 + 45;

    const barBg = this.add.graphics().setDepth(2);
    barBg.fillStyle(0x161e2e, 0.95);
    barBg.fillRoundedRect(barX, barY, barW, barH, 7);
    barBg.lineStyle(1.5, 0x334155, 0.9);
    barBg.strokeRoundedRect(barX, barY, barW, barH, 7);

    const barFill = this.add.graphics().setDepth(3);
    const statusText = this.add.text(GAME_WIDTH / 2, barY + 40, 'Preparing Shadow 07...', {
      fontFamily: FONTS.body,
      fontSize: '18px',
      color: '#cbd5e1'
    }).setOrigin(0.5).setDepth(2);

    this.load.on('progress', (val) => {
      barFill.clear();
      barFill.fillStyle(COLORS.accentOrange, 1);
      barFill.fillRoundedRect(barX + 2, barY + 2, Math.max(12, (barW - 4) * val), barH - 4, 5);
    });

    this.load.on('fileprogress', (file) => {
      statusText.setText(`Loading ${file.key}...`);
    });

    // Chapter key art + parallax layers
    for (let i = 1; i <= 5; i++) {
      this.load.image(`ch${i}_key`, `assets/backgrounds/ch${i}_key.jpg`);
      this.load.image(`ch${i}_far`, `assets/backgrounds/ch${i}_far.jpg`);
      this.load.image(`ch${i}_mid`, `assets/backgrounds/ch${i}_mid.png`);
    }
    this.load.image('fg_roadside', 'assets/backgrounds/fg_roadside.png');

    // Characters & Bike
    this.load.image('kai_portrait', 'assets/characters/kai_portrait.png');
    this.load.image('kai_hero', 'assets/characters/kai_hero.png');
    this.load.image('shadow07_garage', 'assets/sprites/shadow07_garage.png');

    this.load.spritesheet('kai_bike', 'assets/sprites/kai_bike_sheet.png', {
      frameWidth: 256,
      frameHeight: 256
    });
    this.load.spritesheet('bike_only', 'assets/sprites/bike_only_sheet.png', {
      frameWidth: 256,
      frameHeight: 256
    });

    // Collectibles
    this.load.image('item_coin', 'assets/collectibles/coin.png');
    this.load.image('item_fuel', 'assets/collectibles/fuel_can.png');
    this.load.image('item_nitro', 'assets/collectibles/nitro_bottle.png');
    this.load.image('item_key', 'assets/collectibles/mystery_key.png');

    // Obstacles
    const obsKeys = [
      'rock', 'boulder', 'crate', 'broken_fence',
      'barrier', 'cone', 'oil_spill', 'broken_bridge',
      'ramp', 'spikes', 'fallen_tree', 'warning_sign'
    ];
    obsKeys.forEach((k) => {
      this.load.image(`obs_${k}`, `assets/obstacles/${k}.png`);
    });

    // VFX Spritesheet
    this.load.spritesheet('vfx_sheet', 'assets/vfx/vfx_sheet.png', {
      frameWidth: 256,
      frameHeight: 256
    });
  }

  create() {
    this.createAnimations();
    this.createProceduralTextures();
    this.scene.start(SCENE_KEYS.MAIN_MENU);
  }

  createAnimations() {
    this.anims.create({
      key: 'kai_cruise',
      frames: this.anims.generateFrameNumbers('kai_bike', { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1
    });
    this.anims.create({
      key: 'kai_tuck',
      frames: this.anims.generateFrameNumbers('kai_bike', { start: 4, end: 7 }),
      frameRate: 12,
      repeat: -1
    });
    this.anims.create({
      key: 'kai_brake',
      frames: this.anims.generateFrameNumbers('kai_bike', { start: 8, end: 11 }),
      frameRate: 10,
      repeat: -1
    });
    this.anims.create({
      key: 'kai_air',
      frames: this.anims.generateFrameNumbers('kai_bike', { start: 12, end: 15 }),
      frameRate: 8,
      repeat: 0
    });

    this.anims.create({
      key: 'vfx_dust',
      frames: this.anims.generateFrameNumbers('vfx_sheet', { start: 0, end: 3 }),
      frameRate: 12,
      repeat: 0
    });
    this.anims.create({
      key: 'vfx_nitro',
      frames: this.anims.generateFrameNumbers('vfx_sheet', { start: 4, end: 7 }),
      frameRate: 16,
      repeat: -1
    });
    this.anims.create({
      key: 'vfx_sparks',
      frames: this.anims.generateFrameNumbers('vfx_sheet', { start: 8, end: 11 }),
      frameRate: 14,
      repeat: 0
    });
    this.anims.create({
      key: 'vfx_smoke',
      frames: this.anims.generateFrameNumbers('vfx_sheet', { start: 12, end: 15 }),
      frameRate: 10,
      repeat: 0
    });
  }

  createProceduralTextures() {
    // Soft circular glow texture for sun shafts, collectibles & headlights
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    for (let r = 64; r >= 4; r -= 6) {
      const alpha = ((64 - r) / 64) * 0.25;
      g.fillStyle(0xffffff, alpha);
      g.fillCircle(64, 64, r);
    }
    g.generateTexture('soft_glow', 128, 128);
    g.destroy();
  }
}
