import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants.js';
import { THEME } from '../config/theme.js';
import { audioSystem } from '../systems/AudioSystem.js';

export class HudOverlay {
  constructor(scene, level, chapter, stats, options = {}) {
    this.scene = scene;
    this.level = level;
    this.chapter = chapter;
    this.stats = stats;
    this.isEndless = Boolean(options.isEndless);

    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(100);

    this.buildTopBar();
    this.buildBottomCenterCluster();
  }

  buildTopBar() {
    const g = this.scene.add.graphics();
    // TOP LEFT: Chapter & level info
    g.fillStyle(THEME.colors.deepCharcoal, 0.88);
    g.fillRoundedRect(34, 24, 410, 78, 14);
    g.lineStyle(1.8, 0x3b4d5a, 0.9);
    g.strokeRoundedRect(34, 24, 410, 78, 14);

    g.fillStyle(THEME.colors.racingOrange, 1);
    g.fillRoundedRect(54, 64, 134, 24, 12);

    // TOP CENTER: Progress bar & checkpoints
    g.fillStyle(THEME.colors.deepCharcoal, 0.84);
    g.fillRoundedRect(640, 28, 640, 48, 24);
    g.lineStyle(1.5, 0x3b4d5a, 0.88);
    g.strokeRoundedRect(640, 28, 640, 48, 24);

    // TOP RIGHT: Coin counter & pause button
    g.fillStyle(THEME.colors.deepCharcoal, 0.88);
    g.fillRoundedRect(GAME_WIDTH - 295, 26, 165, 56, 14);
    g.lineStyle(1.8, THEME.colors.warmGold, 0.75);
    g.strokeRoundedRect(GAME_WIDTH - 295, 26, 165, 56, 14);

    g.fillStyle(THEME.colors.deepCharcoal, 0.88);
    g.fillRoundedRect(GAME_WIDTH - 110, 26, 68, 56, 14);
    g.lineStyle(1.8, 0x3b4d5a, 0.9);
    g.strokeRoundedRect(GAME_WIDTH - 110, 26, 68, 56, 14);

    this.container.add(g);

    const chTxt = this.scene.add.text(54, 36, this.isEndless ? 'ENDLESS HIGHWAY' : this.chapter.title, {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex,
      letterSpacing: 1
    });

    const lvTxt = this.scene.add.text(
      121,
      76,
      this.isEndless ? 'ENDLESS RUN' : `LEVEL ${String(this.level.id).padStart(2, '0')}`,
      {
        fontFamily: FONTS.hud,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#111820'
      }
    ).setOrigin(0.5);

    this.cpText = this.scene.add.text(200, 66, this.isEndless ? '0 m' : `CP 0/${this.level.checkpoints}`, {
      fontFamily: FONTS.hud,
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#cbd5e1'
    });

    this.timeText = this.scene.add.text(422, 66, '0.0s', {
      fontFamily: FONTS.hud,
      fontSize: '18px',
      fontStyle: 'bold',
      color: THEME.colors.warmGoldHex
    }).setOrigin(1, 0);

    this.posBadge = this.scene.add.text(468, 52, '', {
      fontFamily: FONTS.hud,
      fontSize: '25px',
      fontStyle: 'bold',
      color: THEME.colors.warmGoldHex,
      backgroundColor: '#111820',
      padding: { x: 14, y: 6 }
    }).setOrigin(0, 0.5).setVisible(Boolean(this.level.rivalId));

    this.progressBar = this.scene.add.graphics();
    this.playerDot = this.scene.add.circle(690, 52, 7, THEME.colors.racingOrange);
    this.rivalDot = this.scene.add.circle(690, 52, 6, 0x38bdf8).setVisible(Boolean(this.level.rivalId));
    this.finishIcon = this.scene.add.text(1245, 52, this.isEndless ? '∞' : 'FINISH', {
      fontFamily: FONTS.hud,
      fontSize: this.isEndless ? '20px' : '13px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex
    }).setOrigin(0.5);

    this.endlessScoreTxt = this.scene.add.text(960, 52, '', {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      fontStyle: 'bold',
      color: THEME.colors.warmGoldHex
    }).setOrigin(0.5).setVisible(this.isEndless);

    const coinIcon = this.scene.add.image(GAME_WIDTH - 262, 54, 'item_coin').setDisplaySize(30, 30);
    this.coinText = this.scene.add.text(GAME_WIDTH - 236, 54, '0', {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color: THEME.colors.warmGoldHex
    }).setOrigin(0, 0.5);

    const pauseLbl = this.scene.add.text(GAME_WIDTH - 76, 54, 'II', {
      fontFamily: FONTS.hud,
      fontSize: '25px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex
    }).setOrigin(0.5);
    const pauseZone = this.scene.add.zone(GAME_WIDTH - 76, 54, 72, 60).setInteractive({ useHandCursor: true });
    pauseZone.on('pointerdown', () => {
      audioSystem.playClick();
      this.scene.pauseGame();
    });

    this.container.add([
      chTxt, lvTxt, this.cpText, this.timeText, this.posBadge,
      this.progressBar, this.rivalDot, this.playerDot, this.finishIcon, this.endlessScoreTxt,
      coinIcon, this.coinText, pauseLbl, pauseZone
    ]);
  }

  buildBottomCenterCluster() {
    // Bottom-Center compact instrument cluster leaving Bottom-Left & Bottom-Right clear for Touch Controls
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 74;

    const g = this.scene.add.graphics();
    g.fillStyle(THEME.colors.deepCharcoal, 0.88);
    g.fillRoundedRect(cx - 320, cy - 54, 640, 108, 18);
    g.lineStyle(1.8, 0x3b4d5a, 0.92);
    g.strokeRoundedRect(cx - 320, cy - 54, 640, 108, 18);

    // Speedometer dial circle on left of center cluster
    g.fillStyle(THEME.colors.darkSlate, 0.92);
    g.fillCircle(cx - 245, cy, 46);
    this.container.add(g);

    this.speedArc = this.scene.add.graphics();
    this.speedText = this.scene.add.text(cx - 245, cy - 6, '0', {
      fontFamily: FONTS.hud,
      fontSize: '34px',
      fontStyle: 'bold',
      color: THEME.colors.softCreamHex
    }).setOrigin(0.5);
    const kmhLbl = this.scene.add.text(cx - 245, cy + 20, 'KM/H', {
      fontFamily: FONTS.hud,
      fontSize: '12px',
      color: '#9db1b8'
    }).setOrigin(0.5);
    this.gearText = this.scene.add.text(cx - 186, cy + 32, 'G1', {
      fontFamily: FONTS.hud,
      fontSize: '15px',
      fontStyle: 'bold',
      color: THEME.colors.racingOrangeHex
    }).setOrigin(0.5);

    // Fuel row (middle-top of center cluster)
    const fuelIcon = this.scene.add.image(cx - 150, cy - 24, 'item_fuel').setDisplaySize(24, 24);
    const fuelLbl = this.scene.add.text(cx - 130, cy - 34, 'FUEL', {
      fontFamily: FONTS.hud,
      fontSize: '13px',
      fontStyle: 'bold',
      color: THEME.colors.warmGoldHex
    });
    this.fuelBars = this.scene.add.graphics();

    // Nitro row (middle-bottom of center cluster)
    const nitroIcon = this.scene.add.image(cx - 150, cy + 16, 'item_nitro').setDisplaySize(26, 26);
    this.nitroLabel = this.scene.add.text(cx - 130, cy + 6, 'NITRO', {
      fontFamily: FONTS.hud,
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.nitroBars = this.scene.add.graphics();

    // Integrity / Damage bar (bottom strip)
    this.healthLabel = this.scene.add.text(cx + 128, cy + 22, 'INTEGRITY', {
      fontFamily: FONTS.hud,
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#cbd5e1'
    });
    this.healthBars = this.scene.add.graphics();

    this.container.add([
      this.speedArc, this.speedText, kmhLbl, this.gearText,
      fuelIcon, fuelLbl, this.fuelBars,
      nitroIcon, this.nitroLabel, this.nitroBars,
      this.healthLabel, this.healthBars
    ]);
  }

  update({
    speedPx,
    fuel,
    nitro,
    health,
    progress,
    rivalProgress,
    playerAhead,
    coins,
    checkpointsHit,
    elapsedTime,
    distanceMeters,
    endlessScore
  }) {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - 74;

    const kmh = Math.max(0, Math.round(speedPx * 0.22));
    this.speedText.setText(`${kmh}`);
    const gear = Math.min(6, Math.max(1, Math.ceil(kmh / 38)));
    this.gearText.setText(`G${gear}`);

    const maxKmh = this.stats.maxSpeedPx * 0.22 * 1.25;
    const ratio = Phaser.Math.Clamp(kmh / maxKmh, 0, 1);
    const startAng = Phaser.Math.DegToRad(140);
    const endAng = Phaser.Math.DegToRad(140 + 260 * ratio);
    this.speedArc.clear();
    this.speedArc.lineStyle(7, 0x111820, 0.9);
    this.speedArc.beginPath();
    this.speedArc.arc(cx - 245, cy, 38, startAng, Phaser.Math.DegToRad(400), false);
    this.speedArc.strokePath();

    if (ratio > 0.01) {
      this.speedArc.lineStyle(7, ratio > 0.8 ? THEME.colors.warmGold : THEME.colors.racingOrange, 1);
      this.speedArc.beginPath();
      this.speedArc.arc(cx - 245, cy, 38, startAng, endAng, false);
      this.speedArc.strokePath();
    }

    if (this.isEndless) {
      this.progressBar.clear();
      this.playerDot.setVisible(false);
      this.finishIcon.setVisible(false);
      this.endlessScoreTxt.setText(`DIST: ${Math.floor(distanceMeters || 0)} m   •   SCORE: ${Math.floor(endlessScore || 0).toLocaleString()}`);
      this.cpText.setText(`${Math.floor(distanceMeters || 0)} m`);
    } else {
      const barX = 685;
      const barW = 520;
      const p = Phaser.Math.Clamp(progress, 0, 1);
      this.progressBar.clear();
      this.progressBar.fillStyle(0x202c35, 1);
      this.progressBar.fillRoundedRect(barX, 48, barW, 8, 4);
      this.progressBar.fillStyle(THEME.colors.racingOrange, 1);
      this.progressBar.fillRoundedRect(barX, 48, Math.max(8, barW * p), 8, 4);
      this.playerDot.x = barX + barW * p;
      if (rivalProgress !== null && rivalProgress !== undefined) {
        this.rivalDot.x = barX + barW * Phaser.Math.Clamp(rivalProgress, 0, 1);
        this.posBadge.setText(playerAhead ? 'POS: 1ST' : 'POS: 2ND');
        this.posBadge.setColor(playerAhead ? '#4ade80' : THEME.colors.racingOrangeHex);
      }
      this.cpText.setText(`CP ${checkpointsHit}/${this.level.checkpoints}`);
    }

    this.coinText.setText(`${coins}`);
    this.timeText.setText(`${elapsedTime.toFixed(1)}s`);

    // Fuel segmented bar (12 segments)
    const fuelRatio = Phaser.Math.Clamp(fuel / this.stats.fuelCapacity, 0, 1);
    const fuelSegs = 12;
    const filledFuel = Math.round(fuelRatio * fuelSegs);
    this.fuelBars.clear();
    for (let i = 0; i < fuelSegs; i++) {
      const bx = cx - 80 + i * 20;
      const by = cy - 32;
      const active = i < filledFuel;
      const col = active ? (fuelRatio < 0.25 ? 0xef4444 : (i < 4 ? THEME.colors.racingOrange : THEME.colors.warmGold)) : 0x202c35;
      this.fuelBars.fillStyle(col, 1);
      this.fuelBars.fillRoundedRect(bx, by, 15, 16, 3);
    }

    // Nitro segmented bar (10 segments)
    const nitroRatio = Phaser.Math.Clamp(nitro / this.stats.nitroCapacity, 0, 1);
    const nitroSegs = 10;
    const filledNitro = Math.round(nitroRatio * nitroSegs);
    this.nitroBars.clear();
    for (let i = 0; i < nitroSegs; i++) {
      const bx = cx - 80 + i * 20;
      const by = cy + 6;
      const active = i < filledNitro;
      const col = active ? (i > 7 ? THEME.colors.racingOrange : 0x38bdf8) : 0x202c35;
      this.nitroBars.fillStyle(col, 1);
      this.nitroBars.fillRoundedRect(bx, by, 15, 15, 3);
    }

    // Integrity / Damage bar on right side of center cluster
    const hpRatio = Phaser.Math.Clamp(health / 100, 0, 1);
    this.healthBars.clear();
    this.healthBars.fillStyle(0x202c35, 1);
    this.healthBars.fillRoundedRect(cx + 128, cy + 4, 170, 12, 6);
    this.healthBars.fillStyle(hpRatio < 0.35 ? 0xef4444 : 0x22c55e, 1);
    this.healthBars.fillRoundedRect(cx + 128, cy + 4, Math.max(6, 170 * hpRatio), 12, 6);
  }
}
