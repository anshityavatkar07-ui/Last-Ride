import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { UPGRADE_DEFS, getComputedBikeStats, getUpgradeCost } from '../data/upgrades.js';
import {
  BIKE_MODELS,
  EXHAUST_OPTIONS,
  HEADLIGHT_OPTIONS,
  PAINT_OPTIONS,
  WHEEL_OPTIONS,
  getCustomizationConfig
} from '../data/customization.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { attachBikeCustomVisuals } from '../game/BikeVisualBuilder.js';
import { createButton, createCoinBadge, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

const CATEGORIES = [
  { key: 'upgrades', label: 'UPGRADES' },
  { key: 'models', label: 'MODELS' },
  { key: 'paint', label: 'PAINT' },
  { key: 'wheels', label: 'WHEELS' },
  { key: 'exhaust', label: 'EXHAUST' },
  { key: 'headlight', label: 'HEADLIGHT' }
];

export class GarageScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.GARAGE });
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    this.activeCategory = 'upgrades';
    this.previewOverride = null;
    this.pendingPurchase = null;

    // 1. Detailed 2D Garage Environment
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.12);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x080c14, 0.88);

    // Industrial garage beams, wall panels & overhead shop lamps
    const env = this.add.graphics();
    env.fillStyle(0x101726, 0.9);
    env.fillRect(0, 0, GAME_WIDTH, 145);
    env.lineStyle(2, 0x1e293b, 0.8);
    for (let x = 140; x < 920; x += 260) {
      env.fillStyle(0x1b2436, 1);
      env.fillRect(x - 40, 145, 80, 16);
      env.fillStyle(0xfef08a, 0.9);
      env.fillRect(x - 28, 161, 56, 5);
    }

    // Overhead warm spotlight glow cones
    [220, 480, 740].forEach((lx) => {
      this.add.image(lx, 360, 'soft_glow').setScale(4.8, 5.8).setTint(0xffb347).setAlpha(0.15).setBlendMode(Phaser.BlendModes.ADD);
    });

    // Header
    this.add.text(72, 42, 'GARAGE WORKSHOP', {
      fontFamily: FONTS.display,
      fontSize: '44px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 4
    });
    this.add.text(74, 94, 'CUSTOMIZATION  •  PERFORMANCE TUNING', {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      color: COLORS.accentOrangeHex,
      letterSpacing: 4
    });

    this.coinBadge = createCoinBadge(this, GAME_WIDTH - 340, 70, saveSystem.getCoins());
    createButton(this, GAME_WIDTH - 135, 70, 175, 52, 'BACK', () => {
      fadeToScene(this, SCENE_KEYS.MAIN_MENU);
    }, { fontSize: 20 });

    // Left Showcase Panel (Turntable Platform + Live Customized Motorcycle)
    createPanel(this, 480, 565, 820, 790, { fillColor: 0x0b111c, fillAlpha: 0.92, borderColor: 0x2b364a });

    // Turntable pedestal & glowing rim
    const platG = this.add.graphics();
    platG.fillStyle(0x161f30, 1);
    platG.fillEllipse(480, 620, 670, 95);
    platG.lineStyle(3, COLORS.accentOrange, 0.55);
    platG.strokeEllipse(480, 620, 668, 92);
    platG.lineStyle(1.5, 0x38bdf8, 0.35);
    platG.strokeEllipse(480, 620, 560, 68);

    // Bike turntable animation container
    this.bikeStage = this.add.container(480, 445);
    this.tweens.add({
      targets: this.bikeStage,
      y: 438,
      angle: 0.8,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Kai badge
    this.add.image(155, 290, 'kai_portrait').setScale(0.24).setAlpha(0.92);
    this.modelTitleTxt = this.add.text(215, 224, '', {
      fontFamily: FONTS.hud,
      fontSize: '23px',
      fontStyle: 'bold',
      color: '#ffffff'
    });
    this.modelSubTxt = this.add.text(215, 254, '', {
      fontFamily: FONTS.body,
      fontSize: '14px',
      color: '#94a3b8'
    });

    // Live Stats Summary
    this.statSummaryText = this.add.text(120, 690, '', {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      color: '#e2e8f0',
      lineSpacing: 9
    });

    const continueId = saveSystem.getContinueLevelId();
    createButton(this, 480, 895, 360, 62, `RIDE LEVEL ${continueId}`, () => {
      fadeToScene(this, SCENE_KEYS.GAME, { levelId: continueId });
    }, { primary: true, fontSize: 23 });

    // Right Category Navigation Tabs
    this.tabsContainer = this.add.container(0, 0);
    this.contentContainer = this.add.container(0, 0);
    this.confirmContainer = this.add.container(0, 0).setDepth(60);

    this.renderCategoryTabs();
    this.renderCategoryContent();
    this.refreshBikePreview();
  }

  renderCategoryTabs() {
    this.tabsContainer.removeAll(true);
    const startX = 1005;
    const gap = 152;
    CATEGORIES.forEach((cat, idx) => {
      const btn = createButton(
        this,
        startX + idx * gap,
        175,
        142,
        48,
        cat.label,
        () => {
          this.activeCategory = cat.key;
          this.previewOverride = null;
          this.pendingPurchase = null;
          this.renderCategoryTabs();
          this.renderCategoryContent();
          this.refreshBikePreview();
          this.renderConfirmModal();
        },
        { primary: this.activeCategory === cat.key, fontSize: 15 }
      );
      this.tabsContainer.add(btn);
    });
  }

  refreshBikePreview() {
    this.bikeStage.removeAll(true);
    const custom = { ...saveSystem.getData().customization, ...(this.previewOverride || {}) };
    const cfg = getCustomizationConfig(custom);

    const bikeSprite = this.add.image(0, 0, 'shadow07_garage')
      .setScale(0.66 * cfg.model.scaleMod)
      .setTint(cfg.model.tint);

    this.bikeStage.add(bikeSprite);
    attachBikeCustomVisuals(this, this.bikeStage, custom, 'garage');

    this.modelTitleTxt.setText(cfg.model.name);
    this.modelSubTxt.setText(`${cfg.paint.name}  •  ${cfg.wheels.name}  •  ${cfg.exhaust.name}`);

    const stats = getComputedBikeStats(saveSystem.getData().upgrades, custom);
    const maxKmh = Math.round(stats.maxSpeedPx * 0.22);
    this.statSummaryText.setText(
      `TOP SPEED: ~${maxKmh} KM/H        SAFE LANDING: ±${Math.round(stats.safeLandingDeg)}°\n` +
      `FUEL TANK: ${stats.fuelCapacity} L            NITRO BOOST: ${stats.nitroCapacity} CAP\n` +
      `GRIP RATING: ${Math.round(stats.gripFactor * 100)}%         BRAKE POWER: ${Math.round((stats.brakeForce / 620) * 100)}%`
    );
    this.coinBadge.setCoins(saveSystem.getCoins());
  }

  renderCategoryContent() {
    this.contentContainer.removeAll(true);

    if (this.activeCategory === 'upgrades') {
      const startX = 1160;
      const startY = 328;
      const colGap = 452;
      const rowGap = 232;

      UPGRADE_DEFS.forEach((def, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        this.buildUpgradeCard(def, startX + col * colGap, startY + row * rowGap);
      });
      return;
    }

    // Visual Customization Grids
    const catMap = {
      models: { list: BIKE_MODELS, slot: 'model', plural: 'models' },
      paint: { list: PAINT_OPTIONS, slot: 'paint', plural: 'paints' },
      wheels: { list: WHEEL_OPTIONS, slot: 'wheels', plural: 'wheels' },
      exhaust: { list: EXHAUST_OPTIONS, slot: 'exhaust', plural: 'exhausts' },
      headlight: { list: HEADLIGHT_OPTIONS, slot: 'headlight', plural: 'headlights' }
    };

    const meta = catMap[this.activeCategory];
    if (!meta) return;

    const startX = 1160;
    const startY = 335;
    const colGap = 452;
    const rowGap = 225;

    meta.list.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      this.buildCustomItemCard(item, meta.slot, meta.plural, startX + col * colGap, startY + row * rowGap);
    });
  }

  buildUpgradeCard(def, cx, cy) {
    const panel = createPanel(this, cx, cy, 424, 212, { fillColor: 0x101624, fillAlpha: 0.92, borderColor: 0x2d3a50 });
    const title = this.add.text(cx - 186, cy - 86, def.name, {
      fontFamily: FONTS.hud,
      fontSize: '25px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex
    });
    const sub = this.add.text(cx - 186, cy - 55, def.subtitle, { fontFamily: FONTS.body, fontSize: '13px', color: '#cbd5e1' });
    const desc = this.add.text(cx - 186, cy - 30, def.description, {
      fontFamily: FONTS.body,
      fontSize: '13px',
      color: '#94a3b8',
      wordWrap: { width: 372 }
    });

    const lv = saveSystem.getUpgradeLevel(def.key);
    const cost = getUpgradeCost(def, lv);
    const val = def.baseStat + lv * def.statPerLevel;

    const statTxt = this.add.text(cx + 186, cy - 84, `LV ${lv}/${def.maxLevel} • ${val} ${def.unit}`, {
      fontFamily: FONTS.hud,
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(1, 0);

    const pips = [];
    for (let i = 0; i < def.maxLevel; i++) {
      pips.push(this.add.rectangle(cx - 166 + i * 38, cy + 26, 30, 10, i < lv ? COLORS.accentOrange : 0x263145));
    }

    const canAfford = cost !== null && saveSystem.getCoins() >= cost;
    const costTxt = this.add.text(
      cx - 186,
      cy + 66,
      cost === null ? 'MAXED OUT' : `${cost} COINS`,
      {
        fontFamily: FONTS.hud,
        fontSize: '20px',
        fontStyle: 'bold',
        color: cost === null ? '#4ade80' : (canAfford ? '#fde047' : '#f87171')
      }
    ).setOrigin(0, 0.5);

    const buyBtn = createButton(
      this,
      cx + 100,
      cy + 66,
      175,
      46,
      cost === null ? 'MAX' : 'UPGRADE',
      () => {
        if (cost === null) return;
        if (!canAfford) {
          audioSystem.playBrake();
          this.cameras.main.shake(110, 0.004);
          return;
        }
        this.pendingPurchase = {
          kind: 'upgrade',
          def,
          cost,
          nextLv: lv + 1
        };
        this.renderConfirmModal();
      },
      { primary: canAfford, disabled: cost === null, fontSize: 17 }
    );

    this.contentContainer.add([panel, title, sub, desc, statTxt, ...pips, costTxt, buyBtn]);
  }

  buildCustomItemCard(item, slot, plural, cx, cy) {
    const owned = saveSystem.isOwned(plural, item.id);
    const equipped = saveSystem.getData().customization[slot] === item.id;
    const unlockedChapter = Math.ceil(saveSystem.getData().unlockedLevelId / 3);
    const chapterFreeUnlock = item.unlockChapter && unlockedChapter >= item.unlockChapter;
    if (chapterFreeUnlock && !owned) {
      saveSystem.unlockItem(plural, item.id);
    }

    const isOwnedNow = saveSystem.isOwned(plural, item.id);
    const panel = createPanel(this, cx, cy, 424, 206, {
      fillColor: equipped ? 0x162033 : 0x101624,
      fillAlpha: 0.94,
      borderColor: equipped ? COLORS.accentOrange : 0x2d3a50
    });

    // Color swatch / preview indicator
    const swatchColor = item.color ?? item.rimColor ?? item.bodyColor ?? item.beamColor ?? 0xf58220;
    const swatch = this.add.circle(cx - 166, cy - 58, 16, swatchColor).setStrokeStyle(2, 0xffffff, 0.7);

    const nameTxt = this.add.text(cx - 138, cy - 72, item.name.toUpperCase(), {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#ffffff'
    });

    const detail = item.description || item.subtitle || item.unlockText ||
      (item.speedBoost ? `+${item.speedBoost} Speed Boost` : item.gripBoost ? `+${Math.round(item.gripBoost * 100)}% Grip` : 'Custom Styling');
    const descTxt = this.add.text(cx - 184, cy - 30, detail, {
      fontFamily: FONTS.body,
      fontSize: '13px',
      color: '#94a3b8',
      wordWrap: { width: 372 }
    });

    const canAfford = saveSystem.getCoins() >= (item.cost || 0);
    const statusText = equipped
      ? 'EQUIPPED'
      : isOwnedNow
        ? 'OWNED'
        : `${item.cost} COINS`;

    const statusObj = this.add.text(cx - 184, cy + 56, statusText, {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      fontStyle: 'bold',
      color: equipped ? '#4ade80' : isOwnedNow ? '#38bdf8' : (canAfford ? '#fde047' : '#f87171')
    }).setOrigin(0, 0.5);

    const previewBtn = createButton(this, cx + 10, cy + 56, 110, 42, 'PREVIEW', () => {
      this.previewOverride = { [slot]: item.id };
      this.refreshBikePreview();
    }, { fontSize: 14 });

    const actionLabel = equipped ? 'ACTIVE' : isOwnedNow ? 'EQUIP' : 'BUY';
    const actionBtn = createButton(
      this,
      cx + 132,
      cy + 56,
      120,
      42,
      actionLabel,
      () => {
        if (equipped) return;
        if (isOwnedNow) {
          saveSystem.equipItem(slot, item.id);
          this.previewOverride = null;
          audioSystem.playUpgrade();
          this.flashUpgradeEffect();
          this.renderCategoryContent();
          this.refreshBikePreview();
          return;
        }
        if (!canAfford) {
          audioSystem.playBrake();
          this.cameras.main.shake(110, 0.004);
          return;
        }
        this.pendingPurchase = {
          kind: 'custom',
          item,
          slot,
          plural,
          cost: item.cost
        };
        this.renderConfirmModal();
      },
      { primary: !equipped && (isOwnedNow || canAfford), disabled: equipped, fontSize: 15 }
    );

    this.contentContainer.add([panel, swatch, nameTxt, descTxt, statusObj, previewBtn, actionBtn]);
  }

  renderConfirmModal() {
    this.confirmContainer.removeAll(true);
    if (!this.pendingPurchase) return;

    const p = this.pendingPurchase;
    const itemName = p.kind === 'upgrade' ? `${p.def.name} LV ${p.nextLv}` : p.item.name;

    const backdrop = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x05080f, 0.68).setInteractive();
    const box = createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, 600, 290, {
      fillColor: 0x0e1626,
      fillAlpha: 0.98,
      borderColor: COLORS.accentOrange
    });

    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 80, 'CONFIRM PURCHASE', {
      fontFamily: FONTS.display,
      fontSize: '30px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);

    const msg = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, `Purchase ${itemName} for ${p.cost} Coins?`, {
      fontFamily: FONTS.body,
      fontSize: '20px',
      color: '#fde68a'
    }).setOrigin(0.5);

    const confirmBtn = createButton(this, GAME_WIDTH / 2 - 125, GAME_HEIGHT / 2 + 72, 200, 52, 'CONFIRM', () => {
      if (saveSystem.spendCoins(p.cost)) {
        if (p.kind === 'upgrade') {
          saveSystem.setUpgradeLevel(p.def.key, p.nextLv);
        } else {
          saveSystem.unlockItem(p.plural, p.item.id);
          saveSystem.equipItem(p.slot, p.item.id);
          this.previewOverride = null;
        }
        audioSystem.playUpgrade();
        this.flashUpgradeEffect();
      }
      this.pendingPurchase = null;
      this.renderConfirmModal();
      this.renderCategoryContent();
      this.refreshBikePreview();
    }, { primary: true, fontSize: 19 });

    const cancelBtn = createButton(this, GAME_WIDTH / 2 + 125, GAME_HEIGHT / 2 + 72, 200, 52, 'CANCEL', () => {
      this.pendingPurchase = null;
      this.renderConfirmModal();
    }, { fontSize: 19 });

    this.confirmContainer.add([backdrop, box, title, msg, confirmBtn, cancelBtn]);
  }

  flashUpgradeEffect() {
    const spark = this.add.sprite(480, 445, 'vfx_sheet', 8).setScale(1.6).setDepth(20);
    spark.play('vfx_sparks');
    spark.once('animationcomplete', () => spark.destroy());

    this.tweens.add({
      targets: this.bikeStage,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 110,
      yoyo: true
    });
  }
}
