import Phaser from 'phaser';
import { FONTS } from '../config/constants.js';
import { getRivalProfile } from '../data/rivals.js';

const GRAVITY = 1520;

export class RivalController {
  constructor(scene, terrain, rivalId, basePlayerMaxSpeed, chapterFriction = 1, isBoss = false) {
    this.scene = scene;
    this.terrain = terrain;
    this.profile = getRivalProfile(rivalId);
    this.chapterFriction = chapterFriction;
    this.isBoss = isBoss;

    this.x = terrain.startX + 45;
    this.y = terrain.getY(this.x) - 46;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.grounded = true;
    this.finished = false;
    this.finishTime = null;
    this.bumpCooldown = 0;
    this.jumpCooldown = 0;
    this.overtakeTimer = 0;

    // Boss difficulty boosts pace slightly above standard chapter rivals
    const bossScale = isBoss ? 1.04 : 0.96;
    this.baseMaxSpeed = basePlayerMaxSpeed * this.profile.speedFactor * bossScale;

    this.container = scene.add.container(this.x, this.y).setDepth(27);
    this.shadow = scene.add.ellipse(this.x, terrain.getY(this.x) + 4, 120, 20, 0x000000, 0.4).setDepth(18);

    this.nitroFlame = scene.add.sprite(-92, 16, 'vfx_sheet', 4)
      .setScale(0.4)
      .setFlipX(true)
      .setTint(this.profile.bikeTint)
      .setVisible(false);
    this.nitroFlame.play('vfx_nitro');

    this.sprite = scene.add.sprite(0, -14, 'kai_bike', 0)
      .setScale(0.74)
      .setTint(this.profile.bikeTint);
    this.sprite.play('kai_tuck');

    const titlePrefix = isBoss ? 'BOSS • ' : '';
    this.tag = scene.add.text(0, -98, `${titlePrefix}${this.profile.name.toUpperCase()}`, {
      fontFamily: FONTS.hud,
      fontSize: '15px',
      fontStyle: 'bold',
      color: this.profile.accentHex,
      backgroundColor: '#090e18',
      padding: { x: 8, y: 3 }
    }).setOrigin(0.5);

    this.container.add([this.nitroFlame, this.sprite, this.tag]);
  }

  update(dtRaw, elapsedTime, playerBike, obstacles = [], weatherMods = { gripMod: 1 }) {
    const dt = Math.min(0.033, dtRaw);
    if (this.finished) return;

    if (this.bumpCooldown > 0) this.bumpCooldown -= dt;
    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;
    if (this.overtakeTimer > 0) this.overtakeTimer -= dt;

    const slope = this.terrain.getAngle(this.x);
    const gap = playerBike.x - this.x;

    // Overtaking surge when player pulls slightly ahead
    if (gap > 140 && gap < 500 && this.overtakeTimer <= 0 && Math.random() < 0.025) {
      this.overtakeTimer = 1.6;
    }

    const isOvertaking = this.overtakeTimer > 0;
    const rubberBand = Phaser.Math.Clamp(gap * 0.09, -85, 130) * this.profile.aggression;
    const targetSpeed = Math.max(
      340,
      this.baseMaxSpeed + rubberBand + (isOvertaking ? 95 : 0)
    );

    // Same terrain slope physics as player!
    if (this.grounded) {
      this.vx += Math.sin(slope) * 500 * dt;
      const accel = 420 * this.profile.accelFactor * this.chapterFriction * weatherMods.gripMod;
      if (this.vx < targetSpeed) {
        this.vx = Math.min(targetSpeed, this.vx + accel * dt);
      } else {
        this.vx = Phaser.Math.Linear(this.vx, targetSpeed, 2.2 * dt);
      }

      // Check upcoming obstacles & jump over them like a smart rider
      if (this.jumpCooldown <= 0) {
        for (let i = 0; i < obstacles.length; i++) {
          const obs = obstacles[i];
          if (obs.hit || obs.cfg.isRamp) continue;
          const ahead = obs.x - this.x;
          if (ahead > 55 && ahead < 135 && Math.random() < this.profile.jumpSkill * 0.45) {
            this.vy = -530;
            this.grounded = false;
            this.jumpCooldown = 0.9;
            break;
          }
        }
      }

      // Ramp launch
      for (let i = 0; i < this.terrain.ramps.length; i++) {
        const r = this.terrain.ramps[i];
        if (Math.abs(this.x - (r.x + r.width * 0.35)) < 22 && this.jumpCooldown <= 0) {
          this.vy = -Math.min(600, this.vx * 0.65);
          this.grounded = false;
          this.jumpCooldown = 0.5;
          break;
        }
      }
    } else {
      this.vy += GRAVITY * dt;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const groundY = this.terrain.getY(this.x) - 46;
    if (this.y >= groundY) {
      this.y = groundY;
      this.vy = 0;
      this.grounded = true;
      this.angle = Phaser.Math.Linear(this.angle, slope, 14 * dt);
    } else {
      this.angle = Phaser.Math.Linear(this.angle, slope * 0.45, 5 * dt);
    }

    // Bike-to-bike collision response with player
    if (
      this.bumpCooldown <= 0 &&
      !playerBike.crashed &&
      Math.abs(this.x - playerBike.x) < 92 &&
      Math.abs(this.y - playerBike.y) < 42
    ) {
      this.bumpCooldown = 0.85;
      const pushDir = playerBike.x >= this.x ? 1 : -1;
      playerBike.vx += pushDir * 65;
      this.vx -= pushDir * 55;
      const fx = this.scene.add.sprite((this.x + playerBike.x) / 2, this.y, 'vfx_sheet', 8)
        .setScale(0.45)
        .setDepth(35);
      fx.play('vfx_sparks');
      fx.once('animationcomplete', () => fx.destroy());
    }

    this.nitroFlame.setVisible(isOvertaking && !this.finished);
    this.container.setPosition(this.x, this.y);
    this.container.setRotation(this.angle);
    this.shadow.setPosition(this.x, this.terrain.getY(this.x) + 4);

    if (this.x >= this.terrain.finishX) {
      this.finished = true;
      this.finishTime = elapsedTime;
    }
  }
}
