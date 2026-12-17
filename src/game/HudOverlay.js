import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH } from '../config/constants.js';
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
    this.buildBottomGauges();
  }

  buildTopBar() {
    const g = this.scene.add.graphics();
    // Top-left chapter badge
    g.fillStyle(0x0b1019, 0.84);
    g.fillRoundedRect(34, 28, 410, 78, 12);
    g.lineStyle(1.5, 0x334155, 0.9);
    g.strokeRoundedRect(34, 28, 410, 78, 12);

    g.fillStyle(COLORS.accentOrange, 1);
    g.fillRoundedRect(56, 68, 132, 24, 12);

    // Top-center track progress bar container
    g.fillStyle(0x0b1019, 0.78);
    g.fillRoundedRect(640, 34, 640, 44, 22);
    g.lineStyle(1.5, 0x334155, 0.85);
    g.strokeRoundedRect(640, 34, 640, 44, 22);

    // Top-right coin pill & pause button
    g.fillStyle(0x0b1019, 0.86);
    g.fillRoundedRect(GAME_WIDTH - 295, 32, 165, 56, 12);
    g.lineStyle(1.5, 0x334155, 0.9);
    g.strokeRoundedRect(GAME_WIDTH - 295, 32, 165, 56, 12);

    g.fillStyle(0x0b1019, 0.86);
    g.fillRoundedRect(GAME_WIDTH - 110, 32, 66, 56, 12);
    g.lineStyle(1.5, 0x334155, 0.9);
    g.strokeRoundedRect(GAME_WIDTH - 110, 32, 66, 56, 12);

    this.container.add(g);

    const chTxt = this.scene.add.text(56, 40, this.isEndless ? 'ENDLESS HIGHWAY' : this.chapter.title, {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#ffffff',
      letterSpacing: 1
    });

    const lvTxt = this.scene.add.text(
      122,
      80,
      this.isEndless ? 'ENDLESS RUN' : `LEVEL ${String(this.level.id).padStart(2, '0')}`,
      {
        fontFamily: FONTS.hud,
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#090d16'
      }
    ).setOrigin(0.5);

    this.cpText = this.scene.add.text(202, 70, this.isEndless ? '0 m' : `CP 0/${this.level.checkpoints}`, {
      fontFamily: FONTS.hud,
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#cbd5e1'
    });

    this.timeText = this.scene.add.text(422, 70, '0.0s', {
      fontFamily: FONTS.hud,
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#fde68a'
    }).setOrigin(1, 0);

    // Dynamic Race Position badge (for rival / boss levels)
    this.posBadge = this.scene.add.text(468, 56, '', {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#fde047',
      backgroundColor: '#0b1019',
      padding: { x: 14, y: 6 }
    }).setOrigin(0, 0.5).setVisible(Boolean(this.level.rivalId));

    // Progress bar graphics & markers
    this.progressBar = this.scene.add.graphics();
    this.playerDot = this.scene.add.circle(690, 56, 7, COLORS.accentOrange);
    this.rivalDot = this.scene.add.circle(690, 56, 6, 0x38bdf8).setVisible(Boolean(this.level.rivalId));
    this.finishIcon = this.scene.add.text(1245, 56, this.isEndless ? '∞' : 'FINISH', {
      fontFamily: FONTS.hud,
      fontSize: this.isEndless ? '20px' : '13px',
      fontStyle: 'bold',
      color: '#e2e8f0'
    }).setOrigin(0.5);

    // Endless score label inside top-center bar
    this.endlessScoreTxt = this.scene.add.text(960, 56, '', {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#fde047'
    }).setOrigin(0.5).setVisible(this.isEndless);

    // Coin display
    const coinIcon = this.scene.add.image(GAME_WIDTH - 262, 60, 'item_coin').setDisplaySize(30, 30);
    this.coinText = this.scene.add.text(GAME_WIDTH - 236, 60, '0', {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#fde047'
    }).setOrigin(0, 0.5);

    // Pause button
    const pauseLbl = this.scene.add.text(GAME_WIDTH - 77, 60, 'II', {
      fontFamily: FONTS.hud,
      fontSize: '25px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    const pauseZone = this.scene.add.zone(GAME_WIDTH - 77, 60, 66, 56).setInteractive({ useHandCursor: true });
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

  buildBottomGauges() {
    const g = this.scene.add.graphics();
    g.fillStyle(0x0b1019, 0.84);
    g.fillCircle(148, GAME_HEIGHT - 120, 96);
    g.lineStyle(2, 0x334155, 0.85);
    g.strokeCircle(148, GAME_HEIGHT - 120, 96);

    g.fillStyle(0x0b1019, 0.86);
    g.fillRoundedRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT - 102, 440, 74, 12);
    g.lineStyle(1.5, 0x334155, 0.9);
    g.strokeRoundedRect(GAME_WIDTH / 2 - 220, GAME_HEIGHT - 102, 440, 74, 12);

    g.fillStyle(0x0b1019, 0.86);
    g.fillRoundedRect(GAME_WIDTH - 390, GAME_HEIGHT - 118, 350, 90, 12);
    g.lineStyle(1.5, 0x334155, 0.9);
    g.strokeRoundedRect(GAME_WIDTH - 390, GAME_HEIGHT - 118, 350, 90, 12);

    this.container.add(g);

    this.speedArc = this.scene.add.graphics();
    this.speedText = this.scene.add.text(148, GAME_HEIGHT - 130, '0', {
      fontFamily: FONTS.hud,
      fontSize: '52px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(0.5);
    const kmhLbl = this.scene.add.text(148, GAME_HEIGHT - 90, 'KM/H', {
      fontFamily: FONTS.hud,
      fontSize: '15px',
      color: '#94a3b8',
      letterSpacing: 2
    }).setOrigin(0.5);
    this.gearText = this.scene.add.text(220, GAME_HEIGHT - 70, 'G1', {
      fontFamily: FONTS.hud,
      fontSize: '18px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex
    }).setOrigin(0.5);

    const fuelIcon = this.scene.add.image(GAME_WIDTH / 2 - 186, GAME_HEIGHT - 65, 'item_fuel').setDisplaySize(34, 34);
    const eTxt = this.scene.add.text(GAME_WIDTH / 2 - 152, GAME_HEIGHT - 44, 'E', {
      fontFamily: FONTS.hud,
      fontSize: '14px',
      color: '#ef4444'
    });
    const fTxt = this.scene.add.text(GAME_WIDTH / 2 + 190, GAME_HEIGHT - 44, 'F', {
      fontFamily: FONTS.hud,
      fontSize: '14px',
      color: '#cbd5e1'
    });
    this.fuelBars = this.scene.add.graphics();

    const nitroIcon = this.scene.add.image(GAME_WIDTH - 354, GAME_HEIGHT - 74, 'item_nitro').setDisplaySize(38, 38);
    this.nitroLabel = this.scene.add.text(GAME_WIDTH - 322, GAME_HEIGHT - 104, 'NITRO [SHIFT]', {
      fontFamily: FONTS.hud,
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#38bdf8'
    });
    this.nitroBars = this.scene.add.graphics();

    this.healthLabel = this.scene.add.text(GAME_WIDTH - 322, GAME_HEIGHT - 56, 'BIKE INTEGRITY', {
      fontFamily: FONTS.hud,
      fontSize: '13px',
      color: '#cbd5e1'
    });
    this.healthBars = this.scene.add.graphics();

    this.container.add([
      this.speedArc, this.speedText, kmhLbl, this.gearText,
      fuelIcon, eTxt, fTxt, this.fuelBars,
      nitroIcon, this.nitroLabel, this.nitroBars, this.healthLabel, this.healthBars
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
    const kmh = Math.max(0, Math.round(speedPx * 0.22));
    this.speedText.setText(`${kmh}`);
    const gear = Math.min(6, Math.max(1, Math.ceil(kmh / 38)));
    this.gearText.setText(`G${gear}`);

    const maxKmh = this.stats.maxSpeedPx * 0.22 * 1.25;
    const ratio = Phaser.Math.Clamp(kmh / maxKmh, 0, 1);
    const startAng = Phaser.Math.DegToRad(140);
    const endAng = Phaser.Math.DegToRad(140 + 260 * ratio);
    this.speedArc.clear();
    this.speedArc.lineStyle(11, 0x1e293b, 0.9);
    this.speedArc.beginPath();
    this.speedArc.arc(148, GAME_HEIGHT - 120, 76, startAng, Phaser.Math.DegToRad(400), false);
    this.speedArc.strokePath();

    if (ratio > 0.01) {
      this.speedArc.lineStyle(11, ratio > 0.8 ? 0xff9f1c : COLORS.accentOrange, 1);
      this.speedArc.beginPath();
      this.speedArc.arc(148, GAME_HEIGHT - 120, 76, startAng, endAng, false);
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
      this.progressBar.fillStyle(0x1e293b, 1);
      this.progressBar.fillRoundedRect(barX, 52, barW, 8, 4);
      this.progressBar.fillStyle(COLORS.accentOrange, 1);
      this.progressBar.fillRoundedRect(barX, 52, Math.max(8, barW * p), 8, 4);
      this.playerDot.x = barX + barW * p;
      if (rivalProgress !== null && rivalProgress !== undefined) {
        this.rivalDot.x = barX + barW * Phaser.Math.Clamp(rivalProgress, 0, 1);
        this.posBadge.setText(playerAhead ? 'POS: 1ST' : 'POS: 2ND');
        this.posBadge.setColor(playerAhead ? '#4ade80' : '#f97316');
      }
      this.cpText.setText(`CP ${checkpointsHit}/${this.level.checkpoints}`);
    }

    this.coinText.setText(`${coins}`);
    this.timeText.setText(`${elapsedTime.toFixed(1)}s`);

    const fuelRatio = Phaser.Math.Clamp(fuel / this.stats.fuelCapacity, 0, 1);
    const fuelSegs = 14;
    const filledFuel = Math.round(fuelRatio * fuelSegs);
    this.fuelBars.clear();
    for (let i = 0; i < fuelSegs; i++) {
      const bx = GAME_WIDTH / 2 - 150 + i * 24;
      const by = GAME_HEIGHT - 78;
      const active = i < filledFuel;
      const col = active ? (fuelRatio < 0.25 ? 0xef4444 : (i < 5 ? 0xf58220 : 0xfbbf24)) : 0x1e293b;
      this.fuelBars.fillStyle(col, 1);
      this.fuelBars.fillRoundedRect(bx, by, 18, 22, 3);
    }

    const nitroRatio = Phaser.Math.Clamp(nitro / this.stats.nitroCapacity, 0, 1);
    const nitroSegs = 12;
    const filledNitro = Math.round(nitroRatio * nitroSegs);
    this.nitroBars.clear();
    for (let i = 0; i < nitroSegs; i++) {
      const bx = GAME_WIDTH - 322 + i * 21;
      const by = GAME_HEIGHT - 84;
      const active = i < filledNitro;
      const col = active ? (i > 8 ? 0xf58220 : 0x38bdf8) : 0x1e293b;
      this.nitroBars.fillStyle(col, 1);
      this.nitroBars.fillRoundedRect(bx, by, 16, 16, 3);
    }

    const hpRatio = Phaser.Math.Clamp(health / 100, 0, 1);
    this.healthBars.clear();
    this.healthBars.fillStyle(0x1e293b, 1);
    this.healthBars.fillRoundedRect(GAME_WIDTH - 220, GAME_HEIGHT - 53, 155, 10, 5);
    this.healthBars.fillStyle(hpRatio < 0.35 ? 0xef4444 : 0x22c55e, 1);
    this.healthBars.fillRoundedRect(GAME_WIDTH - 220, GAME_HEIGHT - 53, Math.max(4, 155 * hpRatio), 10, 5);
  }
}
