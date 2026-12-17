/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { PlayerStats } from '../types/game';
import { HeroCharacter } from './hero';
import { WorldManager } from './world';
import { soundManager } from './audio';
import { vibrationManager } from './vibration';
import { ScreenShakeUtility } from './screenShake';
import { getDifficultyTuning } from './levels';

export interface InputState {
  moveX: number; // -1 (left) to 1 (right) continuous joystick / held key
  moveZ: number; // 0 to 1 forward throttle
  pendingLaneDelta: number; // discrete -1 / +1 taps & swipes queued for next frame
  jump: boolean;
  jumpPressed: boolean; // edge-triggered tap
  slide: boolean;
  slidePressed: boolean;
  dash: boolean;
  dashPressed: boolean;
  attack: boolean;
  attackPressed: boolean;
}

const _heroCenter = new THREE.Vector3();
const _boxCenter = new THREE.Vector3();
const _boxSize = new THREE.Vector3();

const TUTORIAL_PROMPTS: Array<{ maxZ: number; step: number; hint: string }> = [
  { maxZ: 40, step: 1, hint: 'Swipe LEFT / RIGHT or use A / D to follow the glowing coin lanes.' },
  { maxZ: 68, step: 2, hint: 'Swipe UP or press SPACE at the Cyan Arch to Jump over the spinning blade!' },
  { maxZ: 96, step: 3, hint: 'Swipe DOWN or press C / S at the Amber Gate to Slide beneath the laser!' },
  { maxZ: 128, step: 4, hint: 'Tap DASH or press SHIFT inside the Blue Tunnel to shatter the Energy Gate!' },
  { maxZ: 220, step: 5, hint: 'Tap SLASH or press J near the Crimson Target, grab the Rift Orb, and enter the Portal!' },
];

export class PhysicsEngine {
  // Movement tuning constants
  public gravity: number = -36.0;
  public baseSpeed: number = 14.5;
  public jumpVelocity: number = 15.5;
  public doubleJumpVelocity: number = 14.0;
  public dashSpeed: number = 32.0;
  public dashDuration: number = 0.35;
  public slideDuration: number = 0.55;

  // 3-Lane Runner System
  public currentLane: number = 0; // -1: Left, 0: Center, 1: Right
  public laneWidth: number = 2.6;
  private laneCooldownTimer: number = 0;
  private lastMoveXZone: -1 | 0 | 1 = 0;

  // Velocity & timers
  public velocity: THREE.Vector3 = new THREE.Vector3();
  private coyoteTimer: number = 0;
  private jumpBufferTimer: number = 0;
  private dashTimer: number = 0;
  private slideTimer: number = 0;
  private slideBufferTimer: number = 0;
  private attackTimer: number = 0;
  private invulnerableTimer: number = 0;
  private speedBoostTimer: number = 0;
  private dashCrackleAccumulator: number = 0;
  private runTrailAccumulator: number = 0;

  // Reaction time telemetry for Adaptive Difficulty & Near-Miss tracking
  private reactionSamplesMs: number[] = [];
  private hazardApproachStart: Map<string, number> = new Map();
  private nearMissIds: Set<string> = new Set();

  // Hero Bounding Box
  public heroBox: THREE.Box3 = new THREE.Box3();

  // Dedicated Screen Shake Utility
  public screenShakeUtil: ScreenShakeUtility = new ScreenShakeUtility();
  public get screenShake(): number {
    return this.screenShakeUtil.currentStrength;
  }

  public reset(heroPos: THREE.Vector3) {
    this.velocity.set(0, 0, 0);
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dashTimer = 0;
    this.slideTimer = 0;
    this.slideBufferTimer = 0;
    this.attackTimer = 0;
    this.invulnerableTimer = 0;
    this.speedBoostTimer = 0;
    this.dashCrackleAccumulator = 0;
    this.runTrailAccumulator = 0;
    this.screenShakeUtil.reset();
    this.currentLane = 0;
    this.laneCooldownTimer = 0;
    this.lastMoveXZone = 0;
    this.reactionSamplesMs = [];
    this.hazardApproachStart.clear();
    this.nearMissIds.clear();

    // Guaranteed safe starting position flush on ground
    heroPos.set(0, 0.2, 0);
    soundManager.setComboMultiplier(1.0);
  }

  public revive(hero: HeroCharacter, world: WorldManager, stats: PlayerStats) {
    this.velocity.set(0, 0, 0);
    this.currentLane = 0;
    this.laneCooldownTimer = 0;
    this.lastMoveXZone = 0;
    this.invulnerableTimer = 3.0;
    this.dashTimer = 0;
    this.slideTimer = 0;
    this.slideBufferTimer = 0;
    this.dashCrackleAccumulator = 0;
    this.runTrailAccumulator = 0;
    this.nearMissIds.clear();
    this.screenShakeUtil.reset();

    hero.group.position.x = 0;
    hero.group.position.y = 1.1;
    world.ensureSafePlatformAt(hero.group.position.z);

    stats.currentHealth = Math.max(60, Math.ceil(stats.maxHealth * 0.6));
    stats.currentEnergy = stats.maxEnergy;
    stats.isInvulnerable = true;
    stats.isDashing = false;
    stats.isSliding = false;
    stats.hasShield = true;
  }

  private applyObstacleDamage(
    stats: PlayerStats,
    damage: number,
    heroPos: THREE.Vector3,
    world: WorldManager
  ) {
    if (stats.isInvulnerable) return;

    if (stats.hasShield) {
      stats.hasShield = false;
      this.invulnerableTimer = 1.2;
      this.screenShakeUtil.triggerImpact(0.28, 0.22);
      world.spawnPickupBurst(heroPos, 0x34d399);
      soundManager.playCrystal();
      vibrationManager.vibrateShieldBreak();
      return;
    }

    stats.currentHealth = Math.max(0, stats.currentHealth - damage);
    this.invulnerableTimer = 1.0;
    this.screenShakeUtil.triggerCollision();
    this.resetCombo(stats);
    soundManager.playHit();
    vibrationManager.vibrateCollision();
  }

  private registerCombo(
    stats: PlayerStats,
    amount: number = 1,
    world?: WorldManager,
    pos?: THREE.Vector3
  ) {
    const prevCount = stats.comboCount;
    const prevBracket = Math.floor(stats.comboCount / 15);
    const prevMultiplier = stats.comboMultiplier;
    stats.comboCount += amount;
    if (stats.comboCount > stats.maxCombo) {
      stats.maxCombo = stats.comboCount;
    }
    stats.comboMultiplier = Math.min(
      5.0,
      Number((1.0 + Math.floor(stats.comboCount / 4) * 0.5).toFixed(1))
    );
    stats.comboMaxTime = Math.max(2.0, 3.2 - Math.min(1.0, stats.difficultyTier * 0.15));
    stats.comboTimer = stats.comboMaxTime;

    soundManager.setComboMultiplier(stats.comboMultiplier);
    if (stats.comboMultiplier > prevMultiplier) {
      soundManager.playComboEscalation(stats.comboMultiplier);
    }

    // Explosive Combo Milestone Detection (10x / 15x / 25x / 50x)
    let crossedMilestone: 10 | 15 | 25 | 50 | null = null;
    if (prevCount < 50 && stats.comboCount >= 50) {
      crossedMilestone = 50;
    } else if (prevCount < 25 && stats.comboCount >= 25) {
      crossedMilestone = 25;
    } else if (prevCount < 15 && stats.comboCount >= 15) {
      crossedMilestone = 15;
    } else if (prevCount < 10 && stats.comboCount >= 10) {
      crossedMilestone = 10;
    }

    if (crossedMilestone) {
      stats.lastComboMilestone = {
        count: crossedMilestone,
        id: Date.now() + Math.random(),
      };
      this.screenShakeUtil.triggerComboMilestone(crossedMilestone);
      if (world && pos) {
        world.spawnComboMilestoneBurst(pos, crossedMilestone);
      }
      soundManager.playComboEscalation(5.0);
      vibrationManager.vibrateSkyFever();
    }

    const newBracket = Math.floor(stats.comboCount / 15);
    if (newBracket > prevBracket && stats.comboCount >= 15) {
      stats.feverTimer = stats.feverMaxTime;
      if (world && pos && !crossedMilestone) {
        world.spawnCrystalSparks(pos);
      }
      soundManager.playCrystal();
      vibrationManager.vibrateSkyFever();
    }
  }

  private handleBossDefeat(
    world: WorldManager,
    stats: PlayerStats,
    heroPos: THREE.Vector3,
    activeScoreBoost: number,
    isBossRush: boolean
  ): boolean {
    if (!world.boss) return false;
    const defeatedBossNum = world.boss.state.bossNumber || 1;
    world.spawnBossHitExplosion(world.boss.group.position, world.boss.coreColorHex, true);
    soundManager.playBossDefeat();
    vibrationManager.vibrateVictory();
    this.screenShakeUtil.triggerImpact(0.85, 0.5);

    stats.bossesDefeated = (stats.bossesDefeated || 0) + 1;
    stats.score += Math.round(1500 * activeScoreBoost);
    stats.crystals += 15;
    stats.coins += 25;

    if (isBossRush) {
      // Escalating elite rewards for Endless Boss Rush survival
      const bountyCoins = Math.round(50 + (defeatedBossNum - 1) * 35);
      const bountyCrystals = Math.round(25 + (defeatedBossNum - 1) * 15);
      const bountyScore = Math.round(3000 * (1 + (defeatedBossNum - 1) * 0.45) * activeScoreBoost);
      stats.score += bountyScore;
      stats.coins += bountyCoins;
      stats.crystals += bountyCrystals;
      stats.currentHealth = Math.min(stats.maxHealth, stats.currentHealth + 35);
      stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + 60);
      stats.feverTimer = stats.feverMaxTime; // Trigger instant 3x Sky Fever score frenzy!
      this.registerCombo(stats, 6, world, heroPos);
      world.spawnBossDefeatBountyBurst(heroPos, defeatedBossNum);
      world.spawnNextBossRushGuardian(heroPos.z, defeatedBossNum + 1);
      return false;
    }

    world.boss.state.active = false;
    world.boss.group.visible = false;
    return true;
  }

  private resetCombo(stats: PlayerStats) {
    stats.comboCount = 0;
    stats.comboMultiplier = 1.0;
    stats.comboTimer = 0;
    soundManager.setComboMultiplier(1.0);
  }

  private recordReactionIfDodging(world: WorldManager, heroZ: number, stats: PlayerStats) {
    const now = performance.now();
    for (const obs of world.obstacles) {
      if (!obs.isActive || obs.type === 'speed_pad' || obs.type === 'jump_pad') continue;
      const dz = obs.z - heroZ;
      if (dz > 1.5 && dz < 22) {
        const start = this.hazardApproachStart.get(obs.id);
        if (start !== undefined) {
          const reaction = Math.max(120, Math.min(1100, now - start));
          this.reactionSamplesMs.push(reaction);
          if (this.reactionSamplesMs.length > 24) {
            this.reactionSamplesMs.shift();
          }
          const avg =
            this.reactionSamplesMs.reduce((s, v) => s + v, 0) / this.reactionSamplesMs.length;
          stats.avgReactionMs = Math.round(avg);
          this.hazardApproachStart.delete(obs.id);
        }
      }
    }
  }

  public update(
    dt: number,
    input: InputState,
    hero: HeroCharacter,
    world: WorldManager,
    stats: PlayerStats,
    magnetRadius: number,
    energyRegenRate: number,
    swordDamageMultiplier: number,
    isTutorial: boolean = false,
    jumpBoostMultiplier: number = 1.0,
    isBossRush: boolean = false
  ): { died: boolean; reachedGoal: boolean; bossDefeated: boolean } {
    let died = false;
    let reachedGoal = false;
    let bossDefeated = false;

    const pos = hero.group.position;
    const nowMs = performance.now();

    // Record hazard entry timestamps for reaction-time telemetry
    for (const obs of world.obstacles) {
      if (!obs.isActive || obs.type === 'speed_pad' || obs.type === 'jump_pad') continue;
      const dz = obs.z - pos.z;
      if (dz > 2 && dz < 26 && !this.hazardApproachStart.has(obs.id)) {
        this.hazardApproachStart.set(obs.id, nowMs);
      } else if (dz < -5) {
        this.hazardApproachStart.delete(obs.id);
      }
    }

    // Update dedicated Screen Shake utility
    this.screenShakeUtil.update(dt);

    // Fetch live gameplay weather physics modifiers ('Clear Sky' | 'Thunderstorm' | 'Golden Hour')
    const weatherMod = world.getWeatherPhysicsModifier();
    stats.dynamicWeather = weatherMod.weatherKind;
    stats.lightningFlash = weatherMod.lightningFlash;
    if (weatherMod.lightningFlash) {
      this.screenShakeUtil.triggerLightning();
    }

    // 1. Invulnerability timer
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer -= dt;
      stats.isInvulnerable = this.invulnerableTimer > 0;
    } else {
      stats.isInvulnerable = false;
    }

    // 2. Speed boost timer
    if (this.speedBoostTimer > 0) {
      this.speedBoostTimer -= dt;
    }

    // 3. Recharge Dash Energy dynamically using upgraded capacitor rate
    if (stats.currentEnergy < stats.maxEnergy && !stats.isDashing) {
      stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + dt * energyRegenRate);
    }

    // 3b. Combo timer decay & Power-Up timers decay
    if (stats.comboCount > 0) {
      stats.comboTimer = Math.max(0, stats.comboTimer - dt);
      if (stats.comboTimer <= 0) {
        this.resetCombo(stats);
      }
    }

    if (stats.magnetTimer > 0) {
      stats.magnetTimer = Math.max(0, stats.magnetTimer - dt);
    }

    if (stats.scoreMultiplierTimer > 0) {
      stats.scoreMultiplierTimer = Math.max(0, stats.scoreMultiplierTimer - dt);
      if (stats.scoreMultiplierTimer <= 0) {
        stats.scoreMultiplierValue = 1;
      }
    }

    if (stats.feverTimer > 0) {
      stats.feverTimer = Math.max(0, stats.feverTimer - dt);
    }

    // 4. Dash execution & physics (with customizable particle trail + Screen-Shake + Bloom surge trigger)
    const wantsDash = input.dash || input.dashPressed;
    input.dashPressed = false;
    if (wantsDash && stats.currentEnergy >= 30 && this.dashTimer <= 0) {
      this.dashTimer = this.dashDuration;
      this.dashCrackleAccumulator = 0;
      stats.currentEnergy -= 30;
      stats.isDashing = true;
      stats.dashesCount = (stats.dashesCount || 0) + 1;
      stats.dashFlashAt = Math.round(nowMs);
      hero.animState = 'dash';
      this.screenShakeUtil.triggerDash(0.24);
      world.spawnTrailParticleBurst(pos, 'dash', true);
      soundManager.playRiftDash();
      vibrationManager.vibrateDash();
      this.recordReactionIfDodging(world, pos.z, stats);
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      stats.isDashing = true;
      hero.animState = 'dash';
      this.dashCrackleAccumulator += dt;
      if (this.dashCrackleAccumulator >= 0.042) {
        this.dashCrackleAccumulator = 0;
        world.spawnTrailParticleBurst(pos, 'dash', false);
      }
      if (this.dashTimer <= 0) {
        stats.isDashing = false;
        this.dashCrackleAccumulator = 0;
        hero.animState = stats.grounded ? 'run' : 'jump';
      }
    } else if (this.speedBoostTimer > 0) {
      this.dashCrackleAccumulator += dt;
      if (this.dashCrackleAccumulator >= 0.055) {
        this.dashCrackleAccumulator = 0;
        world.spawnTrailParticleBurst(pos, 'speed', false);
      }
    } else {
      this.runTrailAccumulator += dt;
      if (this.runTrailAccumulator >= 0.055) {
        this.runTrailAccumulator = 0;
        world.spawnTrailParticleBurst(pos, 'run', false);
      }
    }

    // 5. Slide / Fast-Fall Slam & Buffered Dodge Roll execution
    const wantsSlide = input.slide || input.slidePressed;
    input.slidePressed = false;
    if (wantsSlide) {
      if (!stats.grounded && !stats.isDashing) {
        // Subway Surfers / Temple Run fast-fall drop straight into slide
        this.velocity.y = Math.min(this.velocity.y, -30.0);
        this.slideBufferTimer = 0.28;
      } else {
        this.slideBufferTimer = 0.14;
      }
    } else if (this.slideBufferTimer > 0) {
      this.slideBufferTimer -= dt;
    }

    if (this.slideBufferTimer > 0 && stats.grounded && this.slideTimer <= 0 && !stats.isDashing) {
      this.slideBufferTimer = 0;
      this.slideTimer = this.slideDuration;
      stats.isSliding = true;
      stats.slidesCount = (stats.slidesCount || 0) + 1;
      hero.animState = 'slide';
      soundManager.playSlide();
      vibrationManager.vibrateSlide();
      this.recordReactionIfDodging(world, pos.z, stats);
    }

    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      stats.isSliding = true;
      hero.animState = 'slide';
      if (this.slideTimer <= 0) {
        stats.isSliding = false;
        hero.animState = stats.grounded ? 'run' : 'jump';
      }
    }

    // 6. Attack action
    const wantsAttack = input.attack || input.attackPressed;
    input.attackPressed = false;
    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        stats.isAttacking = false;
      }
    }

    const permanentStreakMult = Math.max(1.0, stats.streakScoreMultiplier || 1.0);
    const activeOrbMult =
      stats.scoreMultiplierTimer > 0 ? Math.max(2, stats.scoreMultiplierValue || 2) : 1;
    const overdriveScoreBoost = stats.overdriveMode ? 1.35 : 1.0;
    const activeScoreBoost =
      activeOrbMult *
      (stats.feverTimer > 0 ? 2 : 1) *
      permanentStreakMult *
      overdriveScoreBoost;

    if (wantsAttack && !stats.isAttacking) {
      stats.isAttacking = true;
      this.attackTimer = 0.3;
      hero.triggerAttack();
      soundManager.playSlash();
      vibrationManager.vibrateAttack();
      this.recordReactionIfDodging(world, pos.z, stats);

      // Check for nearby destructible obstacles or Boss
      for (const obs of world.obstacles) {
        if (
          obs.isActive &&
          obs.type !== 'speed_pad' &&
          obs.type !== 'jump_pad' &&
          obs.type !== 'surge_ring' &&
          obs.mesh.position.distanceTo(pos) < 4.3
        ) {
          obs.isActive = false;
          obs.clearedCounted = true;
          obs.mesh.visible = false;
          const isEliteHazard =
            obs.type === 'sweeper_drone' ||
            obs.type === 'pulse_barrier' ||
            obs.type === 'shock_ring' ||
            obs.type === 'plasma_mine' ||
            obs.type === 'crusher_piston';
          if (isEliteHazard) {
            world.spawnRiftDashShockwave(obs.mesh.position, true);
          } else {
            world.spawnPickupBurst(obs.mesh.position, 0x38bdf8);
          }
          this.screenShakeUtil.triggerImpact(0.28, 0.2);
          soundManager.playHit();
          vibrationManager.vibrateCollision();
          stats.obstaclesCleared += 1;
          this.registerCombo(stats, isEliteHazard ? 3 : 2, world, pos);
          const baseSlashPoints =
            obs.type === 'shock_ring'
              ? 165
              : obs.type === 'sweeper_drone' || obs.type === 'plasma_mine'
              ? 135
              : 75;
          stats.score += Math.round(baseSlashPoints * stats.comboMultiplier * activeScoreBoost);
        }
      }

      // Check Boss melee hit, Sword Counter-Parry on incoming Counter-Orbs & launch homing Rift Blade Wave
      if (world.boss && world.boss.state.active) {
        world.launchBladeWave(pos, world.boss.coreColorHex, swordDamageMultiplier);

        for (const orb of world.boss.counterOrbs) {
          if (orb.active && !orb.reflected) {
            const dz = orb.pos.z - pos.z;
            const dx = Math.abs(orb.pos.x - pos.x);
            if (dz >= -1.8 && dz <= 6.2 && dx <= 3.1) {
              orb.reflected = true;
              orb.speed = 84;
              (orb.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(0x34d399);
              (orb.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfde047);
              orb.mesh.scale.setScalar(1.35);
              soundManager.playSwordParry();
              vibrationManager.vibrateBossHit();
              world.spawnRiftDashShockwave(orb.pos, true);
              this.screenShakeUtil.triggerBossHit();
              stats.obstaclesCleared += 1;
              this.registerCombo(stats, 4, world, orb.pos);
              stats.score += Math.round(250 * stats.comboMultiplier * activeScoreBoost);
            }
          }
        }

        const bossDist = world.boss.group.position.distanceTo(pos);
        if (bossDist < 8.5) {
          const baseDmg = world.boss.state.isStunned ? 84 : 38;
          const dmg = Math.round(baseDmg * swordDamageMultiplier);
          world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - dmg);
          this.registerCombo(stats, 2, world, pos);
          world.spawnBossHitExplosion(world.boss.group.position, world.boss.coreColorHex, false);
          soundManager.playHit();
          vibrationManager.vibrateBossHit();
          this.screenShakeUtil.triggerBossHit();

          if (world.boss.state.currentHealth <= 0) {
            if (this.handleBossDefeat(world, stats, pos, activeScoreBoost, isBossRush)) {
              bossDefeated = true;
            }
          }
        }
      }
    }

    // 6b. Update Active Blade Wave Projectiles
    for (const wave of world.bladeWaves) {
      if (!wave.active) continue;
      wave.life -= dt;
      wave.pos.z += wave.speed * dt;
      if (world.boss && world.boss.state.active) {
        wave.pos.x = THREE.MathUtils.damp(wave.pos.x, world.boss.group.position.x, 8, dt);
        wave.pos.y = THREE.MathUtils.damp(wave.pos.y, world.boss.group.position.y - 0.5, 8, dt);
        wave.mesh.position.copy(wave.pos);

        const hitDist = Math.hypot(
          wave.pos.x - world.boss.group.position.x,
          wave.pos.z - world.boss.group.position.z
        );
        if (hitDist < 3.8) {
          wave.active = false;
          wave.mesh.visible = false;
          const baseDmg = world.boss.state.isStunned ? 78 : 34;
          const dmg = Math.round(baseDmg * wave.damageMultiplier);
          world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - dmg);
          this.registerCombo(stats, 2, world, world.boss.group.position);
          world.spawnBossHitExplosion(world.boss.group.position, world.boss.coreColorHex, false);
          soundManager.playHit();
          vibrationManager.vibrateBossHit();
          this.screenShakeUtil.triggerBossHit();

          if (world.boss.state.currentHealth <= 0) {
            if (this.handleBossDefeat(world, stats, pos, activeScoreBoost, isBossRush)) {
              bossDefeated = true;
            }
          }
          continue;
        }
      } else {
        wave.mesh.position.copy(wave.pos);
      }

      if (wave.life <= 0) {
        wave.active = false;
        wave.mesh.visible = false;
      }
    }

    // 6c. Update Boss Counter-Orb Projectiles (Incoming Parry Targets & Reflected Counter-Strikes)
    if (world.boss && world.boss.state.active) {
      let incomingCount = 0;
      for (const orb of world.boss.counterOrbs) {
        if (!orb.active) continue;
        orb.ringMesh.rotation.z += dt * 7.5;
        orb.ringMesh.rotation.x += dt * 4.2;

        if (orb.reflected) {
          orb.pos.z += orb.speed * dt;
          orb.pos.x = THREE.MathUtils.damp(orb.pos.x, world.boss.group.position.x, 12, dt);
          orb.pos.y = THREE.MathUtils.damp(orb.pos.y, world.boss.group.position.y - 0.3, 12, dt);
          orb.mesh.position.copy(orb.pos);

          const hitDist = Math.hypot(
            orb.pos.x - world.boss.group.position.x,
            orb.pos.z - world.boss.group.position.z
          );
          if (hitDist < 3.9 || orb.pos.z >= world.boss.group.position.z + 1.5) {
            orb.active = false;
            orb.mesh.visible = false;
            const counterDmg = Math.round(98 * swordDamageMultiplier);
            world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - counterDmg);
            world.boss.state.counteredHits = (world.boss.state.counteredHits || 0) + 1;
            world.boss.state.isStunned = true;
            world.boss.state.stunTimer = Math.max(world.boss.state.stunTimer, 1.6);
            stats.score += Math.round(450 * stats.comboMultiplier * activeScoreBoost);
            this.registerCombo(stats, 3, world, world.boss.group.position);
            world.spawnRiftDashShockwave(world.boss.group.position, true);
            world.spawnBossHitExplosion(world.boss.group.position, 0x34d399, false);
            soundManager.playBossPhaseShift(3);
            vibrationManager.vibrateBossHit();
            this.screenShakeUtil.triggerBossHit();

            if (world.boss.state.currentHealth <= 0) {
              if (this.handleBossDefeat(world, stats, pos, activeScoreBoost, isBossRush)) {
                bossDefeated = true;
              }
            }
          }
        } else {
          orb.pos.z -= orb.speed * dt;
          orb.mesh.position.copy(orb.pos);
          if (orb.pos.z > pos.z - 0.5 && orb.pos.z < pos.z + 11) {
            incomingCount += 1;
          }

          if (
            !stats.isDashing &&
            !stats.isInvulnerable &&
            Math.abs(orb.pos.x - pos.x) < 1.15 &&
            Math.abs(orb.pos.z - pos.z) < 1.25 &&
            Math.abs(orb.pos.y - (pos.y + 0.9)) < 1.45
          ) {
            orb.active = false;
            orb.mesh.visible = false;
            this.applyObstacleDamage(stats, 18, pos, world);
          } else if (orb.pos.z < pos.z - 4.0) {
            orb.active = false;
            orb.mesh.visible = false;
          }
        }
      }
      world.boss.state.counterOrbsActive = incomingCount;
    }

    // 7. Jumping & Coyote Time / Jump Buffering
    if (stats.grounded) {
      this.coyoteTimer = 0.15; // 150ms coyote time
      stats.canDoubleJump = true;
    } else {
      this.coyoteTimer -= dt;
    }

    const wantsJump = input.jump || input.jumpPressed;
    input.jumpPressed = false;
    if (wantsJump) {
      this.jumpBufferTimer = 0.12; // 120ms jump buffer
    } else {
      this.jumpBufferTimer -= dt;
    }

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.velocity.y = this.jumpVelocity * jumpBoostMultiplier;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        stats.grounded = false;
        stats.jumpsCount = (stats.jumpsCount || 0) + 1;
        hero.animState = 'jump';
        world.spawnTrailParticleBurst(pos, 'jump', false);
        soundManager.playJump();
        vibrationManager.vibrateJump();
        this.recordReactionIfDodging(world, pos.z, stats);
      } else if (stats.canDoubleJump && !stats.grounded) {
        this.velocity.y = this.doubleJumpVelocity * jumpBoostMultiplier;
        stats.canDoubleJump = false;
        this.jumpBufferTimer = 0;
        stats.jumpsCount = (stats.jumpsCount || 0) + 1;
        hero.animState = 'double_jump';
        world.spawnTrailParticleBurst(pos, 'double_jump', true);
        soundManager.playDoubleJump();
        vibrationManager.vibrateDoubleJump();
      }
    }

    // 8. 3-Lane Handling (Edge-triggered discrete lane transitions with deadzone buffer)
    if (this.laneCooldownTimer > 0) {
      this.laneCooldownTimer -= dt;
    }

    const LANE_DEADZONE = 0.22;
    const LANE_THRESHOLD = 0.42;

    if (input.pendingLaneDelta !== 0 && this.laneCooldownTimer <= 0) {
      const step = Math.sign(input.pendingLaneDelta);
      input.pendingLaneDelta -= step;
      const nextLane = Math.max(-1, Math.min(1, this.currentLane + step));
      if (nextLane !== this.currentLane) {
        this.currentLane = nextLane;
        this.laneCooldownTimer = 0.06;
        soundManager.playLaneShift();
        vibrationManager.vibrateLaneSwitch();
        this.recordReactionIfDodging(world, pos.z, stats);
      } else {
        input.pendingLaneDelta = 0;
      }
      this.lastMoveXZone = step as -1 | 0 | 1;
      input.moveX = 0;
    } else if (Math.abs(input.moveX) <= LANE_DEADZONE) {
      this.lastMoveXZone = 0;
    } else if (Math.abs(input.moveX) >= LANE_THRESHOLD && this.laneCooldownTimer <= 0) {
      const zone: -1 | 1 = input.moveX < 0 ? -1 : 1;
      if (zone !== this.lastMoveXZone) {
        const nextLane = Math.max(-1, Math.min(1, this.currentLane + zone));
        this.lastMoveXZone = zone;
        if (nextLane !== this.currentLane) {
          this.currentLane = nextLane;
          this.laneCooldownTimer = 0.12;
          soundManager.playLaneShift();
          vibrationManager.vibrateLaneSwitch();
          this.recordReactionIfDodging(world, pos.z, stats);
        }
      }
    }

    // 9. Linear Movement Speed Scaling + Weather Speed Modifier
    const distanceTraveled = Math.max(0, pos.z);
    const difficultyTier = Math.floor(distanceTraveled / 500);
    stats.difficultyTier = difficultyTier;

    const activeLevel = world.getActiveLevelConfig();
    const isHardLevel = Boolean(activeLevel && activeLevel.id >= 6);
    const isEasyLevel = Boolean(activeLevel && activeLevel.id >= 1 && activeLevel.id <= 5);

    const basePresetSpeed = isTutorial
      ? 11.2
      : isEasyLevel
      ? 13.0
      : isHardLevel && activeLevel
      ? 18.5 + Math.min(7.0, (activeLevel.id - 5) * 0.75)
      : isBossRush
      ? 16.5 + Math.min(6.5, (stats.bossesDefeated || 0) * 0.8)
      : this.baseSpeed;

    const diffTuning = getDifficultyTuning(world.getDifficultyMode());
    stats.difficulty = diffTuning.id;
    stats.crystalScoreMultiplier = diffTuning.crystalScoreMult;

    const overdriveSpeedMult = stats.overdriveMode && !isTutorial ? 1.18 : 1.0;
    const difficultySpeedMult = isTutorial ? 1.0 : diffTuning.speedMult;
    const scaledBaseSpeed =
      Math.min(44.0, (basePresetSpeed + difficultyTier * 2.5) * overdriveSpeedMult * difficultySpeedMult) *
      weatherMod.speedMult;

    let forwardSpeed = scaledBaseSpeed;
    if (stats.isDashing) {
      forwardSpeed = Math.max(this.dashSpeed, scaledBaseSpeed * 1.6);
    } else if (this.speedBoostTimer > 0) {
      forwardSpeed = scaledBaseSpeed * 1.5;
    } else if (input.moveZ > 0.8) {
      forwardSpeed = scaledBaseSpeed * 1.2;
    }

    this.velocity.z = forwardSpeed;

    // Apply gravity (scaled subtly by dynamic weather)
    this.velocity.y += this.gravity * weatherMod.gravityMult * dt;

    // Update Hero Position
    pos.z += this.velocity.z * dt;
    pos.y += this.velocity.y * dt;

    // Map currentLane (-1 = Left, 0 = Center, +1 = Right) to (-currentLane * laneWidth) + subtle weather wind gust offset
    const targetLaneX = -this.currentLane * this.laneWidth + weatherMod.windForceX;
    const dxToLane = targetLaneX - pos.x;
    pos.x = THREE.MathUtils.damp(pos.x, targetLaneX, 15, dt);

    // Subtle lateral banking lean into screen-left/screen-right turns
    const targetTiltZ = THREE.MathUtils.clamp(-dxToLane * 0.08, -0.22, 0.22);
    hero.group.rotation.z = THREE.MathUtils.damp(hero.group.rotation.z, targetTiltZ, 12, dt);

    // Guaranteed floor safety in starting safe runway, Tutorial, or Boss Rush pursuit deck
    if (pos.z < 75 || isTutorial || isBossRush) {
      if (pos.y < 0.2) {
        pos.y = 0.2;
        this.velocity.y = 0;
        stats.grounded = true;
      }
    }

    // Update Hero Bounding Box (crouched during slide)
    const boxHeight = stats.isSliding ? 0.7 : 1.8;
    _boxCenter.set(pos.x, pos.y + boxHeight / 2, pos.z);
    _boxSize.set(0.65, boxHeight, 0.65);
    this.heroBox.setFromCenterAndSize(_boxCenter, _boxSize);

    // 10. Platform Ground Collision Detection
    let onPlatform = false;
    let overCollapsed = false;
    for (const plat of world.platforms) {
      if (plat.isCollapsed) {
        if (pos.z >= plat.zCenter - 16 && pos.z <= plat.zEnd + 1) {
          overCollapsed = true;
        }
        continue;
      }

      if (this.heroBox.intersectsBox(plat.box)) {
        const platTop = plat.box.max.y;
        if (pos.y >= platTop - 0.5 && this.velocity.y <= 0) {
          pos.y = platTop;
          this.velocity.y = 0;
          onPlatform = true;

          if (plat.isCollapsible && plat.collapseTimer === 0) {
            plat.collapseTimer = 0.75;
            vibrationManager.vibrateJump();
          }
          break;
        }
      }
    }

    if ((pos.z < 75 || isTutorial || (isBossRush && !overCollapsed)) && pos.y <= 0.22) {
      onPlatform = true;
    }

    stats.grounded = onPlatform;

    // Re-sync hero hitbox cleanly after platform ground clamping
    _boxCenter.set(pos.x, pos.y + boxHeight / 2, pos.z);
    this.heroBox.setFromCenterAndSize(_boxCenter, _boxSize);

    // Genuine Void fall death check
    if (pos.y < -14) {
      stats.currentHealth = 0;
      soundManager.playHit();
      vibrationManager.vibrateCollision();
      this.screenShakeUtil.triggerCollision();
      died = true;
      return { died, reachedGoal, bossDefeated };
    }

    // 11. Collectibles Check (Exact Euclidean Magnet Proximity & Precise Hitbox Intersection)
    _heroCenter.set(pos.x, pos.y + (stats.isSliding ? 0.45 : 0.95), pos.z);
    const magnetActive = stats.magnetTimer > 0;
    const effectiveMagnetRadius = magnetRadius;

    for (const item of world.collectibles) {
      if (item.collected) continue;

      const itemPos = item.mesh.position;
      const euclideanDist = _heroCenter.distanceTo(itemPos);

      // Magnet only engages when coin/crystal enters strictly inside magnetRadius
      const isMagneticTarget =
        magnetActive &&
        (item.type === 'coin' || item.type === 'crystal') &&
        euclideanDist < effectiveMagnetRadius;

      if (isMagneticTarget) {
        itemPos.lerp(_heroCenter, Math.min(1, dt * 16));
        item.pos.copy(itemPos);
      }

      // Exact physical intersection distance from articulated heroBox to item center
      const contactRadius =
        item.type === 'coin'
          ? 0.38
          : item.type === 'crystal'
          ? 0.46
          : 0.5;
      const hitboxDist = this.heroBox.distanceToPoint(itemPos);

      const touchedItem =
        hitboxDist <= contactRadius ||
        (isMagneticTarget && _heroCenter.distanceTo(itemPos) <= 0.55);

      if (touchedItem) {
        item.collected = true;
        item.mesh.visible = false;

        if (item.type === 'coin') {
          stats.coins += 1;
          this.registerCombo(stats, 1, world, itemPos);
          stats.score += Math.round(10 * stats.comboMultiplier * activeScoreBoost);
          world.spawnCoinSparks(itemPos);
          soundManager.playCoin();
          vibrationManager.vibrateCoinPickup();
        } else if (item.type === 'crystal') {
          stats.crystals += 1;
          stats.crystalFlashAt = Math.round(nowMs);
          this.registerCombo(stats, 2, world, itemPos);
          const crystalMult = stats.crystalScoreMultiplier ?? diffTuning.crystalScoreMult;
          stats.score += Math.round(50 * crystalMult * stats.comboMultiplier * activeScoreBoost);
          world.spawnCrystalSparks(itemPos);
          soundManager.playCrystal();
          vibrationManager.vibrateCrystalPickup();
        } else if (item.type === 'energy') {
          stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + item.value);
          world.spawnPowerupSparks(itemPos, 'energy');
          soundManager.playEnergyOrb();
          vibrationManager.vibrateCoinPickup();
        } else if (item.type === 'powerup_magnet') {
          stats.magnetTimer = stats.magnetMaxTime;
          world.spawnPowerupSparks(itemPos, 'powerup_magnet');
          soundManager.playPowerupMagnet();
          vibrationManager.vibrateMagnetPickup();
        } else if (item.type === 'powerup_shield') {
          stats.hasShield = true;
          world.spawnPowerupSparks(itemPos, 'powerup_shield');
          soundManager.playPowerupShield();
          vibrationManager.vibrateShieldPickup();
        } else if (item.type === 'powerup_multiplier') {
          // 2x-5x Rift Orb Score Multiplier for 10 seconds
          const roll = Math.random();
          const chosenMult =
            roll > 0.84 ? 5 : roll > 0.6 ? 4 : roll > 0.3 ? 3 : 2;
          stats.scoreMultiplierValue = chosenMult;
          stats.scoreMultiplierMaxTime = 10;
          stats.scoreMultiplierTimer = 10;
          world.spawnPowerupSparks(itemPos, 'powerup_multiplier');
          soundManager.playPowerupMultiplier(chosenMult);
          vibrationManager.vibrateMultiplierPickup();
        }
      }
    }

    // 12. Obstacles Collision Detection & Clean Dodge Tracking
    for (const obs of world.obstacles) {
      if (!obs.isActive) continue;

      if (this.heroBox.intersectsBox(obs.box)) {
        if (obs.type === 'rift_gate') {
          if (stats.isDashing) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnRiftDashShockwave(obs.mesh.position, true);
            this.screenShakeUtil.triggerImpact(0.32, 0.25);
            stats.obstaclesCleared += 1;
            this.registerCombo(stats, 3);
            stats.score += Math.round(200 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world);
            pos.z -= 2.0;
          }
        } else if (obs.type === 'speed_pad') {
          if (this.speedBoostTimer <= 0.2) {
            world.spawnDashEnergyCrackle(pos, true);
            soundManager.playRiftDash();
            vibrationManager.vibrateDash();
          }
          this.speedBoostTimer = 2.5;
        } else if (obs.type === 'jump_pad') {
          this.velocity.y = 22;
          stats.grounded = false;
          soundManager.playDoubleJump();
          vibrationManager.vibrateDoubleJump();
        } else if (obs.type === 'roller') {
          if (!stats.isSliding && !stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world);
          }
        } else if (obs.type === 'laser') {
          if (!stats.isSliding && !stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 30, pos, world);
          }
        } else if (obs.type === 'blade') {
          if (!stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world);
          }
        } else if (obs.type === 'sweeper_drone') {
          if (stats.isDashing || stats.isAttacking) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnRiftDashShockwave(obs.mesh.position, true);
            this.screenShakeUtil.triggerImpact(0.28, 0.22);
            stats.obstaclesCleared += 1;
            this.registerCombo(stats, 2, world, obs.mesh.position);
            stats.score += Math.round(150 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnPickupBurst(obs.mesh.position, 0xf43f5e);
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world);
          }
        } else if (obs.type === 'pulse_barrier') {
          if (stats.isDashing) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnRiftDashShockwave(obs.mesh.position, true);
            this.screenShakeUtil.triggerImpact(0.3, 0.22);
            stats.obstaclesCleared += 1;
            this.registerCombo(stats, 3, world, obs.mesh.position);
            stats.score += Math.round(165 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 28, pos, world);
          }
        } else if (obs.type === 'crusher_piston') {
          if (stats.isDashing) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnRiftDashShockwave(obs.mesh.position, true);
            this.screenShakeUtil.triggerImpact(0.32, 0.24);
            stats.obstaclesCleared += 1;
            this.registerCombo(stats, 2, world, obs.mesh.position);
            stats.score += Math.round(150 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 30, pos, world);
            pos.z -= 1.1;
          }
        } else if (obs.type === 'shock_ring') {
          if (stats.isDashing || stats.isAttacking) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnRiftDashShockwave(obs.mesh.position, true);
            this.screenShakeUtil.triggerImpact(0.3, 0.22);
            stats.obstaclesCleared += 1;
            this.registerCombo(stats, 3, world, obs.mesh.position);
            stats.score += Math.round(180 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnPickupBurst(obs.mesh.position, 0xf43f5e);
            this.applyObstacleDamage(stats, isTutorial ? 5 : 26, pos, world);
          }
        } else if (obs.type === 'plasma_mine') {
          if (stats.isDashing || stats.isAttacking) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnRiftDashShockwave(obs.mesh.position, true);
            this.screenShakeUtil.triggerImpact(0.28, 0.22);
            stats.obstaclesCleared += 1;
            this.registerCombo(stats, 2, world, obs.mesh.position);
            stats.score += Math.round(145 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.isActive = false;
            obs.clearedCounted = true;
            obs.mesh.visible = false;
            world.spawnPickupBurst(obs.mesh.position, 0xd946ef);
            this.applyObstacleDamage(stats, isTutorial ? 5 : 28, pos, world);
          }
        } else if (obs.type === 'surge_ring') {
          obs.isActive = false;
          obs.clearedCounted = true;
          obs.mesh.visible = false;
          stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + 45);
          stats.coins += 3;
          this.speedBoostTimer = Math.max(this.speedBoostTimer, 2.4);
          this.registerCombo(stats, 2, world, obs.mesh.position);
          stats.score += Math.round(135 * stats.comboMultiplier * activeScoreBoost);
          stats.worldAlert = {
            title: '⚡ HYPER-SURGE RING · +45 ENERGY & +3 COINS!',
            tone: 'amber',
            id: Math.round(nowMs) + 7,
          };
          world.spawnCrystalSparks(obs.mesh.position);
          world.spawnRiftDashShockwave(obs.mesh.position, true);
          soundManager.playPowerupMultiplier(3);
          vibrationManager.vibrateCrystalPickup();
        }
      } else if (
        !obs.clearedCounted &&
        obs.type !== 'speed_pad' &&
        obs.type !== 'jump_pad' &&
        obs.type !== 'surge_ring' &&
        obs.z < pos.z - 1.5
      ) {
        obs.clearedCounted = true;
        stats.obstaclesCleared += 1;
        // Close-Call Near-Miss Bonus when passing right beside or directly over a hazard
        if (
          !this.nearMissIds.has(obs.id) &&
          Math.abs(obs.mesh.position.x - pos.x) <= 2.95
        ) {
          this.nearMissIds.add(obs.id);
          const nearMissBonus = Math.round(35 * stats.comboMultiplier * activeScoreBoost);
          stats.score += nearMissBonus;
          stats.lastNearMiss = {
            bonus: nearMissBonus,
            id: Math.floor(performance.now() * 100) + this.nearMissIds.size,
          };
          this.registerCombo(stats, 1, world, pos);
          world.spawnCoinSparks(pos);
        }
      }
    }

    // 13. Boss Shockwave Check
    if (world.boss && world.boss.state.active) {
      for (const sw of world.boss.shockwaves) {
        if (sw.active && stats.grounded && !stats.isInvulnerable) {
          const heroDistToCenter = Math.hypot(
            pos.x - sw.mesh.position.x,
            pos.z - sw.mesh.position.z
          );
          if (Math.abs(heroDistToCenter - sw.radius) < 1.2) {
            this.applyObstacleDamage(stats, 20, pos, world);
          }
        }
      }
    }

    // 14. Goal / Portal Detection
    if (world.finishPortal && this.heroBox.intersectsBox(world.finishPortalBox)) {
      reachedGoal = true;
      if (isTutorial) {
        stats.tutorialCompleted = true;
      }
    }

    if (stats.currentHealth <= 0) {
      died = true;
    }

    // Update Interactive Tutorial prompt & step progression
    if (isTutorial) {
      const prompt =
        TUTORIAL_PROMPTS.find((p) => pos.z <= p.maxZ) ||
        TUTORIAL_PROMPTS[TUTORIAL_PROMPTS.length - 1];
      stats.tutorialStep = prompt.step;
      stats.tutorialTotalSteps = TUTORIAL_PROMPTS.length;
      stats.tutorialHint = prompt.hint;
    }

    if (world.pendingWorldAlert) {
      stats.worldAlert = world.pendingWorldAlert;
      world.pendingWorldAlert = null;
    }

    // Update Distance & Speed stats
    stats.distance = Math.floor(Math.max(0, pos.z));
    stats.speed = Math.floor(forwardSpeed);

    // Update 8D spatial SFX stereo panning from hero lateral lane position
    soundManager.setSpatialPanByLaneX(pos.x, !stats.grounded);

    // Update Hero character visual animation
    hero.update(dt, forwardSpeed, stats.grounded);

    return { died, reachedGoal, bossDefeated };
  }
}
