import Phaser from 'phaser';
import { COLORS, FONTS, GAME_WIDTH } from '../config/constants.js';
import { audioSystem } from '../systems/AudioSystem.js';

const RAD_TO_DEG = 180 / Math.PI;

export class StuntSystem {
  constructor(scene, cameraSystem) {
    this.scene = scene;
    this.cameraSystem = cameraSystem;

    this.totalStuntScore = 0;
    this.totalStuntsCount = 0;
    this.flipsCount = 0;
    this.longestAirSec = 0;
    this.longestWheelieSec = 0;
    this.maxComboReached = 1;

    this.combo = 1;
    this.comboTimer = 0;
    this.comboWindow = 3.4;

    this.airTime = 0;
    this.airAccumAngle = 0;
    this.airFlipsDone = 0;
    this.wasGrounded = true;

    this.wheelieTime = 0;
    this.wheelieActive = false;
    this.wheeliePointBank = 0;
    this.popupSlot = 0;

    this.buildStuntHud();
  }

  buildStuntHud() {
    this.hud = this.scene.add.container(GAME_WIDTH - 235, 168).setScrollFactor(0).setDepth(101);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x0b1019, 0.84);
    bg.fillRoundedRect(-170, -56, 340, 114, 12);
    bg.lineStyle(1.5, 0x334155, 0.9);
    bg.strokeRoundedRect(-170, -56, 340, 114, 12);

    this.stuntTitle = this.scene.add.text(-150, -42, 'STUNT READY', {
      fontFamily: FONTS.hud,
      fontSize: '20px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 1.5
    });

    this.comboBadge = this.scene.add.text(150, -42, '1X', {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#fde047'
    }).setOrigin(1, 0);

    this.airTimeText = this.scene.add.text(-150, -10, 'AIR: 0.00s', {
      fontFamily: FONTS.hud,
      fontSize: '17px',
      color: '#cbd5e1'
    });

    this.scoreText = this.scene.add.text(150, -10, 'SCORE: 0', {
      fontFamily: FONTS.hud,
      fontSize: '19px',
      fontStyle: 'bold',
      color: '#ffffff'
    }).setOrigin(1, 0);

    this.comboBarBg = this.scene.add.rectangle(0, 32, 300, 7, 0x1e293b);
    this.comboBarFill = this.scene.add.rectangle(-150, 32, 0, 7, COLORS.accentOrange).setOrigin(0, 0.5);

    this.hud.add([bg, this.stuntTitle, this.comboBadge, this.airTimeText, this.scoreText, this.comboBarBg, this.comboBarFill]);
  }

  spawnPopup(text, color = '#fde047', scaleBoost = 1) {
    const startY = 225 + (this.popupSlot % 3) * 44;
    this.popupSlot += 1;
    const popup = this.scene.add.text(GAME_WIDTH / 2, startY, text, {
      fontFamily: FONTS.hud,
      fontSize: `${Math.round(32 * scaleBoost)}px`,
      fontStyle: 'bold',
      color,
      stroke: '#070a10',
      strokeThickness: 6
    }).setOrigin(0.5).setScrollFactor(0).setDepth(104).setScale(0.7);

    this.scene.tweens.add({
      targets: popup,
      scale: 1.05,
      y: startY - 36,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: popup,
          y: startY - 72,
          alpha: 0,
          duration: 750,
          delay: 250,
          onComplete: () => popup.destroy()
        });
      }
    });

    this.scene.tweens.add({
      targets: this.hud,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 110,
      yoyo: true
    });
  }

  awardStunt(name, basePoints, color = '#fde047', extendCombo = true) {
    const pts = Math.round(basePoints * this.combo);
    this.totalStuntScore += pts;
    this.totalStuntsCount += 1;
    if (extendCombo) {
      this.combo = Math.min(8, this.combo + 1);
      this.comboTimer = this.comboWindow;
      this.maxComboReached = Math.max(this.maxComboReached, this.combo);
    }
    this.stuntTitle.setText(name);
    this.spawnPopup(`${name}  +${pts}`, color, this.combo >= 3 ? 1.15 : 1);
    return pts;
  }

  registerNearMiss() {
    const pts = Math.round(110 * this.combo);
    this.totalStuntScore += pts;
    this.totalStuntsCount += 1;
    this.combo = Math.min(8, this.combo + 1);
    this.comboTimer = this.comboWindow;
    this.maxComboReached = Math.max(this.maxComboReached, this.combo);
    audioSystem.playNearMiss();
    this.stuntTitle.setText('NEAR MISS!');
    this.spawnPopup(`NEAR MISS!  +${pts}`, '#38bdf8', 0.96);
    return pts;
  }

  onCrash() {
    this.combo = 1;
    this.comboTimer = 0;
    this.airTime = 0;
    this.airAccumAngle = 0;
    this.airFlipsDone = 0;
    this.wheelieTime = 0;
    this.wheelieActive = false;
    this.stuntTitle.setText('COMBO LOST!');
    this.cameraSystem?.setSlowMo(1.0);
  }

  update(dt, bike, slopeAngle) {
    if (bike.crashed) return;

    // Combo decay timer (paused while airborne or wheelieing!)
    if (this.combo > 1 && bike.grounded && !this.wheelieActive) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        if (this.combo >= 3) {
          audioSystem.playComboCashIn();
        }
        this.combo = 1;
        this.comboTimer = 0;
        this.stuntTitle.setText('STUNT READY');
      }
    }

    // 1. Airborne stunt & flip tracking (strictly real physics angle integration)
    if (!bike.grounded) {
      if (this.wasGrounded) {
        this.airTime = 0;
        this.airAccumAngle = 0;
        this.airFlipsDone = 0;
      }

      this.airTime += dt;
      this.longestAirSec = Math.max(this.longestAirSec, this.airTime);
      this.airAccumAngle += bike.angVel * dt;

      const absDeg = Math.abs(this.airAccumAngle) * RAD_TO_DEG;
      const completedFlips = Math.floor((absDeg + 48) / 360);

      if (completedFlips > this.airFlipsDone) {
        this.airFlipsDone = completedFlips;
        this.flipsCount += 1;
        const isFrontFlip = this.airAccumAngle > 0;
        const prefix = completedFlips >= 2 ? `${completedFlips}X ` : '';
        const label = `${prefix}${isFrontFlip ? 'FRONT FLIP!' : 'BACKFLIP!'}`;
        audioSystem.playStuntFlip(this.combo);
        this.awardStunt(label, 280 * completedFlips, '#f58220', true);
        // Trigger brief cinematic slow-mo peak
        this.cameraSystem?.triggerStuntSlowMo(0.42);
      } else if (this.airTime > 0.65) {
        this.stuntTitle.setText('BIG AIR!');
      }

      // Close out wheelie if launched into air
      if (this.wheelieActive) {
        this.wheelieActive = false;
        this.wheelieTime = 0;
      }
    } else {
      // Just landed from air!
      if (!this.wasGrounded && (this.airTime >= 0.45 || this.airFlipsDone > 0)) {
        const diffDeg = Math.abs(Phaser.Math.Angle.Wrap(bike.angle - slopeAngle)) * RAD_TO_DEG;
        const airPts = Math.round(this.airTime * 170);
        if (airPts > 0) {
          this.awardStunt(`AIR TIME ${this.airTime.toFixed(1)}s`, airPts, '#e2e8f0', this.airFlipsDone === 0);
        }

        if (diffDeg <= 14) {
          audioSystem.playPerfectLanding(this.combo);
          bike.nitro = Math.min(bike.stats.nitroCapacity, bike.nitro + 14);
          this.awardStunt('PERFECT LANDING!', 160, '#4ade80', true);
        }

        // Consecutive multi-stunt bonus in one jump
        if (this.airFlipsDone >= 1 && this.combo >= 3) {
          this.totalStuntScore += 100 * this.combo;
        }
      }
      this.airTime = 0;
      this.airAccumAngle = 0;
      this.airFlipsDone = 0;

      // 2. Real Wheelie Detection (rear wheel grounded, front wheel lifted, moving forward)
      const relDeg = Phaser.Math.Angle.Wrap(bike.angle - slopeAngle) * RAD_TO_DEG;
      const isWheeliePose = bike.rearGrounded && !bike.frontGrounded && bike.vx > 165 && relDeg < -9 && relDeg > -55;

      if (isWheeliePose) {
        this.wheelieTime += dt;
        this.longestWheelieSec = Math.max(this.longestWheelieSec, this.wheelieTime);
        if (this.wheelieTime >= 0.35) {
          if (!this.wheelieActive) {
            this.wheelieActive = true;
            this.wheeliePointBank = 0;
            this.stuntTitle.setText('WHEELIE!');
            this.comboTimer = this.comboWindow;
          }
          const tickPts = 140 * dt * this.combo;
          this.wheeliePointBank += tickPts;
          this.totalStuntScore += Math.round(tickPts);
        }
      } else if (this.wheelieActive) {
        if (this.wheelieTime >= 0.7) {
          this.totalStuntsCount += 1;
          this.combo = Math.min(8, this.combo + 1);
          this.comboTimer = this.comboWindow;
          this.maxComboReached = Math.max(this.maxComboReached, this.combo);
          this.spawnPopup(`WHEELIE ${this.wheelieTime.toFixed(1)}s  +${Math.round(this.wheeliePointBank)}`, '#fbbf24', 0.95);
        }
        this.wheelieActive = false;
        this.wheelieTime = 0;
      } else {
        this.wheelieTime = 0;
      }
    }

    this.wasGrounded = bike.grounded;

    // Update Stunt HUD
    const activeTime = !bike.grounded ? this.airTime : (this.wheelieActive ? this.wheelieTime : 0);
    const modeLabel = this.wheelieActive ? 'WHEELIE' : 'AIR';
    this.airTimeText.setText(`${modeLabel}: ${activeTime.toFixed(2)}s`);
    this.comboBadge.setText(`${this.combo}X`);
    this.scoreText.setText(`SCORE: ${Math.round(this.totalStuntScore).toLocaleString()}`);

    const ratio = this.combo > 1 ? Phaser.Math.Clamp(this.comboTimer / this.comboWindow, 0, 1) : 0;
    this.comboBarFill.width = 300 * ratio;
  }

  getBonusCoins() {
    return Math.floor(this.totalStuntScore / 25);
  }

  getSummary() {
    return {
      stuntScore: Math.round(this.totalStuntScore),
      maxCombo: this.maxComboReached,
      totalStunts: this.totalStuntsCount,
      flips: this.flipsCount,
      longestAir: this.longestAirSec,
      longestWheelie: this.longestWheelieSec,
      stuntCoins: this.getBonusCoins()
    };
  }
}
