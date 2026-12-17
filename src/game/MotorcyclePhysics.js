import Phaser from 'phaser';
import { audioSystem } from '../systems/AudioSystem.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { attachBikeCustomVisuals } from './BikeVisualBuilder.js';

const GRAVITY = 1520;
const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

function normalizeAngle(rad) {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class MotorcyclePhysics {
  constructor(scene, terrain, stats, chapter, options = {}) {
    this.scene = scene;
    this.terrain = terrain;
    this.stats = stats;
    this.chapter = chapter;
    this.weatherSystem = options.weatherSystem || null;
    this.cameraSystem = options.cameraSystem || null;
    this.stuntSystem = options.stuntSystem || null;
    this.isEndless = Boolean(options.isEndless);

    this.x = terrain.startX;
    this.y = terrain.getY(this.x) - 52;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.angVel = 0;

    this.halfWheelbase = 52;
    this.rideHeight = 46;
    this.suspOffset = 0;
    this.suspVel = 0;

    this.grounded = true;
    this.rearGrounded = true;
    this.frontGrounded = true;
    this.airTime = 0;
    this.coyoteTimer = 0;

    this.fuel = stats.fuelCapacity;
    this.nitro = stats.nitroCapacity * 0.72;
    this.health = 100;
    this.isNitroActive = false;
    this.crashed = false;
    this.oilSlipTimer = 0;
    this.invulnTimer = 0;
    this.jumpCooldown = 0;
    this.slopeAngle = 0;

    const custom = saveSystem.getData().customization;

    // Build visual container
    this.container = scene.add.container(this.x, this.y).setDepth(30);
    this.groundShadow = scene.add.ellipse(this.x, terrain.getY(this.x) + 4, 130, 22, 0x000000, 0.48).setDepth(18);

    // Main Kai + Shadow 07 animated sprite (tinted subtly by chosen model)
    this.sprite = scene.add.sprite(0, -14, 'kai_bike', 0).setScale(0.76);
    this.sprite.play('kai_cruise');

    // Attach equipped customization layers (paint trim, wheels, exhaust, headlight)
    this.customVisuals = attachBikeCustomVisuals(scene, this.container, custom, 'game');
    this.sprite.setTint(this.customVisuals.cfg.model.tint);
    this.container.setScale(this.customVisuals.cfg.model.scaleMod);

    // Nitro exhaust flame sprite (tinted by chosen exhaust)
    this.nitroFlame = scene.add.sprite(-96, 18, 'vfx_sheet', 4)
      .setScale(0.45)
      .setFlipX(true)
      .setTint(this.customVisuals.cfg.exhaust.flameTint)
      .setVisible(false);
    this.nitroFlame.play('vfx_nitro');

    this.container.add([this.nitroFlame, this.sprite]);
    this.container.bringToTop(this.sprite);
    // Keep custom overlays layered cleanly on top of bike sprite
    this.container.bringToTop(this.customVisuals.paintOverlay);
    this.customVisuals.wheelSpinners.forEach((w) => this.container.bringToTop(w));
    this.container.bringToTop(this.customVisuals.beam);

    this.dustTimer = 0;
    this.lastCheckpointX = this.x;
    this.lastCheckpointY = this.y;
  }

  setCheckpoint(x) {
    this.lastCheckpointX = x;
    this.lastCheckpointY = this.terrain.getY(x) - this.rideHeight - 10;
  }

  triggerJump(boostScale = 1.0) {
    if (this.crashed || this.jumpCooldown > 0) return false;
    if (this.grounded || this.coyoteTimer > 0) {
      this.vy = Math.min(this.vy, 0) - 585 * boostScale;
      this.angVel -= 1.4;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpCooldown = 0.25;
      audioSystem.playJump();
      this.spawnVfx('vfx_dust', this.x - 36, this.y + 38, 0.42);
      return true;
    }
    return false;
  }

  applyDamage(amount, reason = 'Heavy impact!') {
    if (this.crashed || this.invulnTimer > 0) return;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = 0.75;
    if (saveSystem.getData().settings.cameraShake) {
      this.scene.cameras.main.shake(180, 0.01);
    }
    this.spawnVfx('vfx_sparks', this.x, this.y + 10, 0.65);

    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.4,
      duration: 90,
      yoyo: true,
      repeat: 3
    });

    if (this.health <= 0) {
      this.crash(reason);
    }
  }

  crash(reason = 'Shadow 07 crashed!') {
    if (this.crashed) return;
    this.crashed = true;
    this.isNitroActive = false;
    this.nitroFlame.setVisible(false);
    this.stuntSystem?.onCrash();
    audioSystem.playCrash();
    audioSystem.updateEngine(0, false, false, true);
    this.spawnVfx('vfx_sparks', this.x, this.y, 1.0);
    this.spawnVfx('vfx_smoke', this.x, this.y - 10, 0.9);
    if (saveSystem.getData().settings.cameraShake) {
      this.scene.cameras.main.shake(320, 0.018);
    }

    this.scene.tweens.add({
      targets: this.container,
      angle: this.container.angle + 65,
      y: this.container.y + 20,
      duration: 420,
      ease: 'Cubic.easeOut'
    });

    if (this.onCrashCallback) {
      this.onCrashCallback(reason);
    }
  }

  spawnVfx(animKey, x, y, scale = 0.5) {
    const fx = this.scene.add.sprite(x, y, 'vfx_sheet', 0).setScale(scale).setDepth(35);
    fx.play(animKey);
    fx.once('animationcomplete', () => fx.destroy());
  }

  update(dtRaw, input) {
    if (this.crashed) return;

    const dt = Math.min(0.033, dtRaw);
    const subSteps = 2;
    const stepDt = dt / subSteps;

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.oilSlipTimer > 0) this.oilSlipTimer -= dt;
    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;

    if (input.jumpJustPressed) {
      this.triggerJump(1.0);
    }

    for (let s = 0; s < subSteps; s++) {
      this._stepPhysics(stepDt, input);
      if (this.crashed) return;
    }

    // Update stunt detector with live physics state
    this.stuntSystem?.update(dt, this, this.slopeAngle);

    // Visual sync & animations
    this.container.setPosition(this.x, this.y + this.suspOffset);
    this.container.setRotation(this.angle);
    this.customVisuals.updateWheelSpin(this.vx, dt);

    // Ground shadow tracks terrain directly below bike
    const shadowTerrainY = this.terrain.getY(this.x);
    const heightAboveGround = Math.max(0, shadowTerrainY - (this.y + this.rideHeight));
    const shadowScale = Math.max(0.42, 1 - heightAboveGround / 280);
    this.groundShadow.setPosition(this.x, shadowTerrainY + 6);
    this.groundShadow.setScale(shadowScale, shadowScale * 0.85);
    this.groundShadow.setAlpha(0.48 * shadowScale);

    // Sprite animation selection
    const speedRatio = Math.min(1, Math.abs(this.vx) / this.stats.maxSpeedPx);
    if (!this.grounded && this.airTime > 0.12) {
      if (this.sprite.anims.currentAnim?.key !== 'kai_air') {
        this.sprite.play('kai_air', true);
      }
    } else if (input.brake && this.vx > 60) {
      if (this.sprite.anims.currentAnim?.key !== 'kai_brake') {
        this.sprite.play('kai_brake', true);
      }
    } else if (input.leanForward || this.isNitroActive || speedRatio > 0.72) {
      if (this.sprite.anims.currentAnim?.key !== 'kai_tuck') {
        this.sprite.play('kai_tuck', true);
      }
    } else {
      if (this.sprite.anims.currentAnim?.key !== 'kai_cruise') {
        this.sprite.play('kai_cruise', true);
      }
    }
    this.sprite.anims.timeScale = 0.65 + speedRatio * 1.4;

    this.nitroFlame.setVisible(this.isNitroActive);

    // Dust & exhaust trail particles
    this.dustTimer -= dt;
    if (this.grounded && Math.abs(this.vx) > 150 && this.dustTimer <= 0) {
      this.dustTimer = this.isNitroActive ? 0.08 : 0.16;
      const rearX = this.x - Math.cos(this.angle) * 58;
      const rearY = this.y + this.rideHeight + Math.sin(this.angle) * 18;
      const dust = this.scene.add.sprite(rearX, rearY, 'vfx_sheet', 0)
        .setScale(0.32 + speedRatio * 0.18)
        .setAlpha(0.65)
        .setTint(this.chapter.dustColor)
        .setDepth(24);
      dust.play('vfx_dust');
      dust.once('animationcomplete', () => dust.destroy());
    }

    audioSystem.updateEngine(speedRatio, input.accelerate && this.fuel > 0, this.isNitroActive, false);
  }

  _stepPhysics(dt, input) {
    const prevVy = this.vy;
    const wasGrounded = this.grounded;

    if (!this.isNitroActive && this.nitro < this.stats.nitroCapacity) {
      this.nitro = Math.min(this.stats.nitroCapacity, this.nitro + 2.0 * dt);
    }

    // Fuel consumption
    if (this.fuel > 0) {
      const baseRate = this.scene.level.fuelRate || 2.5;
      const drain = input.accelerate ? baseRate * 1.15 : baseRate * 0.25;
      this.fuel = Math.max(0, this.fuel - drain * dt);
      if (this.fuel <= 0 && Math.abs(this.vx) < 25) {
        this.crash('Out of fuel! Collect red fuel cans along the road.');
        return;
      }
    }

    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.angle = normalizeAngle(this.angle + this.angVel * dt);

    if (this.x < 120) {
      this.x = 120;
      if (this.vx < 0) this.vx = 0;
    }

    // Suspension spring-damper recovery
    this.suspVel += (-this.suspOffset * 140 - this.suspVel * 14) * dt;
    this.suspOffset = Phaser.Math.Clamp(this.suspOffset + this.suspVel * dt, -14, 18);

    // Two separate wheel contact points
    const cosA = Math.cos(this.angle);
    const sinA = Math.sin(this.angle);
    const rearX = this.x - cosA * this.halfWheelbase;
    const frontX = this.x + cosA * this.halfWheelbase;

    const rearTerrainY = this.terrain.getY(rearX);
    const frontTerrainY = this.terrain.getY(frontX);

    const rearWheelBottomY = this.y - sinA * this.halfWheelbase + this.rideHeight;
    const frontWheelBottomY = this.y + sinA * this.halfWheelbase + this.rideHeight;

    const rearPen = rearWheelBottomY - rearTerrainY;
    const frontPen = frontWheelBottomY - frontTerrainY;

    this.rearGrounded = rearPen >= -5 && this.vy >= -140;
    this.frontGrounded = frontPen >= -5 && this.vy >= -140;
    this.grounded = this.rearGrounded || this.frontGrounded;

    const slopeAngle = Math.atan2(frontTerrainY - rearTerrainY, Math.max(20, frontX - rearX));
    this.slopeAngle = slopeAngle;

    if (this.grounded) {
      this.coyoteTimer = 0.12;

      const maxPen = Math.max(rearPen, frontPen);
      if (maxPen > 0) {
        this.y -= maxPen;
      }

      if (!wasGrounded && this.airTime > 0.18) {
        const diffDeg = Math.abs(normalizeAngle(this.angle - slopeAngle)) * RAD_TO_DEG;
        const impactRatio = Math.min(1, Math.max(0.2, prevVy / 900));
        this.suspOffset = Math.min(16, prevVy * 0.018);
        audioSystem.playLanding(impactRatio);
        this.cameraSystem?.triggerLandingKick(impactRatio);

        if (diffDeg > 94) {
          this.crash('Flipped on landing! Balance pitch in mid-air with W / S.');
          return;
        }
        if (diffDeg > this.stats.safeLandingDeg + 18) {
          this.applyDamage(34, 'Hard angled landing wrecked the forks!');
          if (this.crashed) return;
        } else if (prevVy > this.stats.crashImpactLimit + 180) {
          this.applyDamage(26, 'Extreme impact damaged the frame!');
          if (this.crashed) return;
        } else if (diffDeg < 18 && this.airTime > 0.38) {
          this.nitro = Math.min(this.stats.nitroCapacity, this.nitro + 8);
          this.spawnVfx('vfx_sparks', this.x, this.y + 36, 0.38);
        }
      }

      this.airTime = 0;

      if (this.vy > 0) this.vy = Math.sin(slopeAngle) * this.vx * 0.45;

      // Wheelie / tuck pitch on ground!
      let targetAngle = slopeAngle;
      if (input.leanBack) targetAngle -= 22 * DEG_TO_RAD;
      else if (input.leanForward) targetAngle += 7 * DEG_TO_RAD;

      const angleDiff = normalizeAngle(targetAngle - this.angle);
      this.angVel += angleDiff * 36 * dt;
      this.angVel *= Math.pow(0.06, dt);

      // Combine chapter friction + weather grip/brake modifiers
      const weatherMods = this.weatherSystem
        ? this.weatherSystem.getPhysicsModifiers()
        : { gripMod: 1, brakeMod: 1 };
      const slipMod = this.oilSlipTimer > 0 ? 0.45 : 1.0;
      const traction = this.chapter.friction * this.stats.gripFactor * weatherMods.gripMod * slipMod;

      // Slope gravity
      this.vx += Math.sin(slopeAngle) * 520 * dt;

      const wantsNitro = input.nitro && this.nitro > 1 && this.fuel > 0;
      if (wantsNitro && !this.isNitroActive) {
        audioSystem.playNitroBurst();
      }
      this.isNitroActive = wantsNitro;

      const endlessSpeedScale = this.isEndless ? Math.min(1.38, 1 + this.x / 240000) : 1;
      const currentMaxSpeed =
        this.stats.maxSpeedPx *
        endlessSpeedScale *
        (this.isNitroActive ? 1.32 : 1.0) *
        (this.oilSlipTimer > 0 ? 0.8 : 1.0);

      if (this.isNitroActive) {
        this.nitro = Math.max(0, this.nitro - 25 * dt);
        this.vx += (this.stats.accelRate + this.stats.nitroPower) * traction * dt;
      } else if (input.accelerate && this.fuel > 0) {
        this.vx += this.stats.accelRate * traction * dt;
      } else if (input.brake) {
        if (this.vx > 20) {
          this.vx = Math.max(0, this.vx - this.stats.brakeForce * traction * weatherMods.brakeMod * dt);
        } else {
          this.vx = Math.max(-180, this.vx - 260 * dt);
        }
      } else {
        this.vx *= Math.pow(0.76, dt);
      }

      if (this.vx > currentMaxSpeed) {
        this.vx = Phaser.Math.Linear(this.vx, currentMaxSpeed, 6 * dt);
      }

      // Ramp launch assist
      for (let i = 0; i < this.terrain.ramps.length; i++) {
        const r = this.terrain.ramps[i];
        const lipX = r.x + r.width * 0.36;
        if (Math.abs(frontX - lipX) < 16 && this.vx > 320 && this.jumpCooldown <= 0) {
          this.vy = -Math.min(660, this.vx * 0.7);
          this.angVel = -1.25;
          this.grounded = false;
          this.jumpCooldown = 0.35;
          audioSystem.playJump();
          break;
        }
      }
    } else {
      // Airborne
      this.airTime += dt;
      if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
      this.isNitroActive = input.nitro && this.nitro > 1 && this.fuel > 0;
      if (this.isNitroActive) {
        this.nitro = Math.max(0, this.nitro - 20 * dt);
        this.vx += Math.cos(this.angle) * this.stats.nitroPower * 0.6 * dt;
      }

      // Responsive airborne pitch control for flips
      if (input.leanForward) {
        this.angVel += 8.6 * dt;
      } else if (input.leanBack) {
        this.angVel -= 8.6 * dt;
      } else {
        this.angVel *= Math.pow(0.35, dt);
      }
      this.angVel = Phaser.Math.Clamp(this.angVel, -6.2, 6.2);
    }
  }
}
