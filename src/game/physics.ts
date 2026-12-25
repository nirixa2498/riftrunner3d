/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { HeroMasteryModifiers, PlayerStats } from '../types/game';
import { HeroCharacter } from './hero';
import { WorldManager } from './world';
import { soundManager } from './audio';
import { vibrationManager } from './vibration';
import { ScreenShakeUtility } from './screenShake';
import { getDifficultyTuning } from './levels';
import { RelicBuildModifiers } from './relics';
import { SkyPetModifiers } from './skyPets';
import { getUltimateStats, UltimateId } from './ultimates';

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
  ultimatePressed?: boolean;
}

const _heroCenter = new THREE.Vector3();
const _boxCenter = new THREE.Vector3();
const _boxSize = new THREE.Vector3();

const TUTORIAL_PROMPTS: Array<{ maxZ: number; step: number; hint: string }> = [
  { maxZ: 42, step: 1, hint: 'Swipe LEFT / RIGHT or press A / D to dodge into the coin lanes!' },
  { maxZ: 72, step: 2, hint: 'Swipe UP or press SPACE to Jump cleanly over the spinning blade!' },
  { maxZ: 102, step: 3, hint: 'Swipe DOWN or press C / S to Slide beneath the laser beam!' },
  { maxZ: 146, step: 4, hint: 'Tap DASH (SHIFT) through the Gate, then Jump onto the Glowing Sky-Rail!' },
  { maxZ: 186, step: 5, hint: 'Ride the Updraft Thermal & hold JUMP in mid-air to Hover-Glide!' },
  { maxZ: 265, step: 6, hint: 'Tap SLASH (J) to smash the Drone & enter the Rift Portal (+55 Rewards)!' },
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

  // Sky-Rail Grind & Hover-Glide states
  private activeRailId: string | null = null;
  private railGrindSparkAccum: number = 0;
  private railGrindScoreAccum: number = 0;
  private railGrindSfxAccum: number = 0;
  private railJumpOffCooldown: number = 0;
  private glideTrailAccum: number = 0;
  private activeGlideZoneId: string | null = null;

  // Hit-stop freeze juice, Wall-Run Canyon & Speed-Gate state
  private hitStopTimer: number = 0;
  private activeWallRunId: string | null = null;
  private wallRunSparkAccum: number = 0;
  private wallRunScoreAccum: number = 0;
  private wallJumpOffCooldown: number = 0;

  // Grapple-Hook Swing state
  private activeGrappleId: string | null = null;
  private grappleCooldown: number = 0;
  private grappleStartY: number = 0;

  // Gravity-Flip Inverted Sky Tunnel, Mystery Supply Drop & Companion Drone state
  private activeGravityTunnelId: string | null = null;
  private lastSupplyDropMilestone: number = 0;
  private droneCoinPullBonus: number = 0;
  private droneScoreBonusMult: number = 0;
  private activeHoverBikeZoneId: string | null = null;
  private activeComboBonusSec: number = 0;
  private activeDodgeEnergyRestore: number = 0;

  // Inter-Island Energy Zipline state
  private activeZiplineId: string | null = null;
  private ziplineScoreAccum: number = 0;
  private ziplineSparkAccum: number = 0;

  // Jetpack Boost Rings & Mid-Air Ring Combo state
  private ringCombo: number = 0;
  private ringComboTimer: number = 0;

  // Active Ultimate Ability Deck runtime
  private ultimateCharge: number = 35;
  private ultimateActiveTimer: number = 0;
  private ultimateActiveMax: number = 5.0;
  private ultimateMeteorAccum: number = 0;

  // Sky Pet active timers
  private petShieldTimer: number = 0;
  private petBossBoltTimer: number = 0;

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
    this.activeRailId = null;
    this.railGrindSparkAccum = 0;
    this.railGrindScoreAccum = 0;
    this.railGrindSfxAccum = 0;
    this.railJumpOffCooldown = 0;
    this.glideTrailAccum = 0;
    this.activeGlideZoneId = null;
    this.hitStopTimer = 0;
    this.activeWallRunId = null;
    this.wallRunSparkAccum = 0;
    this.wallRunScoreAccum = 0;
    this.wallJumpOffCooldown = 0;
    this.activeGrappleId = null;
    this.grappleCooldown = 0;
    this.grappleStartY = 0;
    this.activeGravityTunnelId = null;
    this.lastSupplyDropMilestone = 0;
    this.activeHoverBikeZoneId = null;
    this.activeZiplineId = null;
    this.ziplineScoreAccum = 0;
    this.ziplineSparkAccum = 0;
    this.ringCombo = 0;
    this.ringComboTimer = 0;
    this.ultimateCharge = 35;
    this.ultimateActiveTimer = 0;
    this.ultimateMeteorAccum = 0;
    this.petShieldTimer = 0;
    this.petBossBoltTimer = 0;
    this.activeComboBonusSec = 0;
    this.activeDodgeEnergyRestore = 0;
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
    this.activeRailId = null;
    this.activeGlideZoneId = null;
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
    stats.isGrinding = false;
    stats.isWallRunning = false;
    stats.isGliding = false;
    stats.glideFuel = 100;
    stats.hasShield = true;
    this.hitStopTimer = 0;
    this.activeWallRunId = null;
    this.activeGrappleId = null;
    this.grappleCooldown = 0;
    this.activeGravityTunnelId = null;
    this.activeHoverBikeZoneId = null;
    stats.isGrappling = false;
    stats.isGravityFlipped = false;
    stats.isHoverBiking = false;
    stats.activeWeatherHazard = null;
    stats.bonusRealmState = null;
    stats.pursuitBossState = null;
    stats.isZiplining = false;
    this.activeZiplineId = null;
    this.ultimateActiveTimer = 0;
    hero.setHoverBikeActive(false);
    hero.setZipliningActive(false);
    hero.setUltimateAuraActive(false);
    world.hideGrappleRope();
  }

  public setDronePerks(coinPullBonus: number, scoreBonusMult: number) {
    this.droneCoinPullBonus = Math.max(0, coinPullBonus);
    this.droneScoreBonusMult = Math.max(0, scoreBonusMult);
  }

  public triggerHitStop(durationSec: number) {
    this.hitStopTimer = Math.max(this.hitStopTimer, Math.min(0.14, durationSec));
  }

  private applyObstacleDamage(
    stats: PlayerStats,
    damage: number,
    heroPos: THREE.Vector3,
    world: WorldManager,
    damageTakenMult: number = 1.0
  ) {
    if (stats.isInvulnerable) return;

    if (stats.hasShield) {
      stats.hasShield = false;
      this.invulnerableTimer = 1.2;
      this.triggerHitStop(0.055);
      this.screenShakeUtil.triggerImpact(0.28, 0.22);
      world.spawnPickupBurst(heroPos, 0x34d399);
      soundManager.playCrystal();
      vibrationManager.vibrateShieldBreak();
      return;
    }

    const scaledDmg = Math.max(1, Math.round(damage * damageTakenMult));
    stats.currentHealth = Math.max(0, stats.currentHealth - scaledDmg);
    this.invulnerableTimer = 1.0;
    this.triggerHitStop(0.065);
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
    stats.comboMaxTime =
      Math.max(2.0, 3.2 - Math.min(1.0, stats.difficultyTier * 0.15)) + this.activeComboBonusSec;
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
      if (world && pos && newBracket > this.lastSupplyDropMilestone) {
        this.lastSupplyDropMilestone = newBracket;
        const dropLane = ((newBracket % 3) - 1) * 2.55;
        world.spawnSupplyDrop(dropLane, 1.35, pos.z + 22);
      }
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
    isBossRush: boolean = false,
    masteryMods?: HeroMasteryModifiers,
    relicMods?: RelicBuildModifiers,
    petMods?: SkyPetModifiers,
    ultimateCfg?: { id: UltimateId; tier: number }
  ): { died: boolean; reachedGoal: boolean; bossDefeated: boolean } {
    let died = false;
    let reachedGoal = false;
    let bossDefeated = false;

    const pComboBonus = petMods?.comboTimeBonusSec ?? 0;
    const pUltChargeMult = petMods?.ultChargeMult ?? 1.0;
    const pEnergyRegen = petMods?.energyRegenPerSec ?? 0;
    const pBossBoltDmg = petMods?.bossBoltDamage ?? 0;
    const pShieldSec = petMods?.periodicShieldSec ?? 0;
    const pCoinPull = petMods?.coinPulseRadius ?? 0;

    this.activeComboBonusSec = (relicMods?.comboTimeBonusSec ?? 0) + pComboBonus;
    this.activeDodgeEnergyRestore = relicMods?.dodgeEnergyRestore ?? 0;
    const rComboScoreMult = relicMods?.comboScoreMult ?? 1.0;
    const rEnergyRegenMult = relicMods?.energyRegenMult ?? 1.0;
    const rBossDamageMult = relicMods?.bossDamageMult ?? 1.0;
    const rPursuitDmgBonus = relicMods?.pursuitDamageBonus ?? 0;
    const rBossHealOnDefeat = relicMods?.bossHealOnDefeat ?? 0;
    const rBonusRealmLootMult = relicMods?.bonusRealmLootMult ?? 1.0;
    const effectiveJumpBoost = jumpBoostMultiplier + (relicMods?.jumpBoostBonus ?? 0);
    const effectiveEnergyRegen = energyRegenRate * rEnergyRegenMult + pEnergyRegen;

    const ultSpec = getUltimateStats(
      ultimateCfg?.id ?? 'chrono_freeze',
      ultimateCfg?.tier ?? 1
    );
    const isUltActiveBefore = this.ultimateActiveTimer > 0;
    if (isUltActiveBefore) {
      this.ultimateActiveTimer = Math.max(0, this.ultimateActiveTimer - dt);
      if (ultSpec.def.id === 'chrono_freeze') {
        dt = dt * ultSpec.timeScale;
      }
    }
    const effectiveMagnetBonus =
      pCoinPull + (isUltActiveBefore && ultSpec.def.id === 'phantom_surge' ? ultSpec.magnetBonus : 0);
    if (effectiveMagnetBonus > 0) {
      magnetRadius += effectiveMagnetBonus;
    }

    const mDamageMult = (masteryMods?.damageMult ?? 1.0) * rBossDamageMult;
    const mWeakPointCritMult = masteryMods?.weakPointCritMult ?? 1.0;
    const mParryBonus = masteryMods?.parryWindowBonus ?? 0;
    const mGlideFuelMult = (masteryMods?.glideFuelMult ?? 1.0) * (relicMods?.glideFuelMult ?? 1.0);
    const mMagnetBonus = (masteryMods?.magnetBonusRadius ?? 0) + (relicMods?.magnetBonusRadius ?? 0);
    const mCoinMult = (masteryMods?.coinMult ?? 1.0) * (relicMods?.coinYieldMult ?? 1.0);
    const mCrystalMult = (masteryMods?.crystalMult ?? 1.0) * (relicMods?.crystalYieldMult ?? 1.0);
    const mGrindEnergyRegen = masteryMods?.grindEnergyRegenPerSec ?? 0;
    const mDamageTakenMult = (masteryMods?.damageTakenMult ?? 1.0) * (relicMods?.damageTakenMult ?? 1.0);
    const mDashSmashRefund = masteryMods?.dashSmashRefund ?? 0;
    const mBossPhaseHeal = masteryMods?.bossPhaseHeal ?? 0;
    const effectiveSwordMult = swordDamageMultiplier * mDamageMult;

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

    // Brief impact hit-stop freeze frame (keeps camera shake responsive for juicy feel)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.screenShakeUtil.update(dt);
      return { died: false, reachedGoal: false, bossDefeated: false };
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

    // 3. Recharge Dash Energy dynamically using upgraded capacitor rate + relic boost
    if (stats.currentEnergy < stats.maxEnergy && !stats.isDashing) {
      stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + dt * effectiveEnergyRegen);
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
      if (stats.isGliding || stats.isGrinding) {
        // Fast-dive cancel out of glide or hop off rail cleanly
        stats.isGliding = false;
        stats.isGrinding = false;
        this.activeRailId = null;
        this.railJumpOffCooldown = 0.24;
      }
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

    if (this.slideBufferTimer > 0 && stats.grounded && !stats.isGrinding && this.slideTimer <= 0 && !stats.isDashing) {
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
      overdriveScoreBoost *
      rComboScoreMult;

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

      // Check Boss melee hit, Sword Counter-Parry on incoming Counter-Orbs & launch lane-aimed Rift Blade Shot
      if (world.boss && world.boss.state.active) {
        const shotLane: -1 | 0 | 1 = pos.x < -1.3 ? -1 : pos.x > 1.3 ? 1 : 0;
        world.launchBladeWave(pos, world.boss.coreColorHex, effectiveSwordMult, shotLane);

        const parryReachX = 3.1 * (1 + mParryBonus);
        const parryReachZ = 6.4 * (1 + mParryBonus * 0.5);
        for (const orb of world.boss.counterOrbs) {
          if (orb.active && !orb.reflected) {
            const dz = orb.pos.z - pos.z;
            const dx = Math.abs(orb.pos.x - pos.x);
            if (dz >= -1.9 && dz <= parryReachZ && dx <= parryReachX) {
              orb.reflected = true;
              orb.speed = 86;
              (orb.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(0x34d399);
              (orb.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfde047);
              orb.mesh.scale.setScalar(1.38);
              soundManager.playSwordParry();
              vibrationManager.vibrateBossHit();
              this.triggerHitStop(0.085);
              world.spawnRiftDashShockwave(orb.pos, true);
              this.screenShakeUtil.triggerBossHit();
              stats.obstaclesCleared += 1;
              stats.parriesLanded = (stats.parriesLanded || 0) + 1;
              this.registerCombo(stats, 4, world, orb.pos);
              stats.score += Math.round(280 * stats.comboMultiplier * activeScoreBoost);
            }
          }
        }

        const bossDist = world.boss.group.position.distanceTo(pos);
        if (bossDist < 8.5) {
          const prevPhase = world.boss.state.phase;
          const shieldMod = world.boss.state.shieldActive ? 0.35 : 1.0;
          const baseDmg = world.boss.state.isStunned ? 92 : 40;
          const dmg = Math.round(baseDmg * effectiveSwordMult * shieldMod);
          if (world.boss.state.shieldActive && (world.boss.state.shieldHealth || 0) > 0) {
            world.boss.state.shieldHealth = Math.max(
              0,
              (world.boss.state.shieldHealth || 0) - Math.round(52 * effectiveSwordMult)
            );
            if (world.boss.state.shieldHealth <= 0) {
              world.boss.state.shieldActive = false;
              world.boss.state.isStunned = true;
              world.boss.state.stunTimer = Math.max(world.boss.state.stunTimer, 2.2);
              world.boss.state.lastCombatCallout = {
                label: 'AEGIS SHIELD SHATTERED · 2.5X CRIT!',
                tone: 'cyan',
                id: Math.round(nowMs) + 11,
              };
              soundManager.playShieldBreak();
            }
          }
          world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - dmg);
          if (mBossPhaseHeal > 0 && world.boss.state.currentHealth / Math.max(1, world.boss.state.maxHealth) <= (prevPhase === 1 ? 0.66 : 0.33)) {
            stats.currentHealth = Math.min(stats.maxHealth, stats.currentHealth + mBossPhaseHeal);
          }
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

      // Launch Blade Wave against Giant Sky Boss Pursuit if active
      if (world.pursuitBoss && world.pursuitBoss.active && !(world.boss && world.boss.state.active)) {
        const pb = world.pursuitBoss;
        const shotLane: -1 | 0 | 1 = pos.x < -1.3 ? -1 : pos.x > 1.3 ? 1 : 0;
        world.launchBladeWave(pos, 0xf43f5e, effectiveSwordMult, shotLane);
        if (shotLane === pb.lane) {
          pb.hitCount += 1 + rPursuitDmgBonus;
          world.spawnBossHitExplosion(pb.group.position, 0xf43f5e, false);
          soundManager.playHit();
          vibrationManager.vibrateBossHit();
          this.triggerHitStop(0.045);
          stats.score += Math.round(220 * stats.comboMultiplier * activeScoreBoost);
          this.registerCombo(stats, 2, world, pos);
          if (pb.hitCount >= pb.maxHits) {
            const banishPos = pb.group.position.clone();
            world.spawnBossHitExplosion(banishPos, 0xfde047, true);
            world.disposePursuitBoss();
            stats.crystals += 2;
            stats.score += Math.round(850 * stats.comboMultiplier * activeScoreBoost);
            if (rBossHealOnDefeat > 0) {
              stats.currentHealth = Math.min(stats.maxHealth, stats.currentHealth + rBossHealOnDefeat);
            }
            stats.worldAlert = {
              title: '⚔ SKY TITAN BANISHED! +2 CRYSTALS & MASSIVE BONUS!',
              tone: 'amber',
              id: Math.round(nowMs) + 93,
            };
            soundManager.playBossDefeat();
            vibrationManager.vibrateVictory();
          }
        }
      }
    }

    // 6b. Update Active Blade Wave Shots (Lane-Aimed Weak-Point Targeting & Shield/Core Damage)
    for (const wave of world.bladeWaves) {
      if (!wave.active) continue;
      wave.life -= dt;
      wave.pos.z += wave.speed * dt;
      if (world.boss && world.boss.state.active) {
        const b = world.boss;
        const hitsWeakPointLane =
          Boolean(b.state.weakPointActive) && wave.targetLane === b.state.weakPointLane;
        const aimX = hitsWeakPointLane
          ? b.group.position.x + wave.targetLane * 2.55
          : b.group.position.x + wave.targetLane * 1.45;
        const aimY = hitsWeakPointLane
          ? b.group.position.y - (wave.targetLane === 0 ? 2.15 : 1.45)
          : b.group.position.y - 0.5;
        wave.pos.x = THREE.MathUtils.damp(wave.pos.x, aimX, 11, dt);
        wave.pos.y = THREE.MathUtils.damp(wave.pos.y, aimY, 11, dt);
        wave.mesh.position.copy(wave.pos);

        const hitDist = Math.hypot(wave.pos.x - aimX, wave.pos.z - (b.group.position.z - 2.1));
        if (hitDist < 3.4 || wave.pos.z >= b.group.position.z - 0.4) {
          wave.active = false;
          wave.mesh.visible = false;
          const prevPhase = b.state.phase;

          if (hitsWeakPointLane && (b.state.weakPointHealth || 0) > 0) {
            // Direct Shootable Weak-Point Impact!
            const wpDmg = Math.round(52 * wave.damageMultiplier * mWeakPointCritMult);
            const bossCritDmg = Math.round(46 * wave.damageMultiplier * mWeakPointCritMult);
            b.state.weakPointHealth = Math.max(0, (b.state.weakPointHealth || 0) - wpDmg);
            b.state.currentHealth = Math.max(0, b.state.currentHealth - bossCritDmg);
            this.registerCombo(stats, 3, world, wave.pos);
            stats.score += Math.round(180 * stats.comboMultiplier * activeScoreBoost);

            if (b.state.weakPointHealth <= 0) {
              b.state.weakPointActive = false;
              b.state.weakPointsDestroyed = (b.state.weakPointsDestroyed || 0) + 1;
              stats.weakPointsBroken = (stats.weakPointsBroken || 0) + 1;
              b.state.shieldActive = false;
              b.state.shieldHealth = 0;
              b.state.isStunned = true;
              b.state.stunTimer = Math.max(b.state.stunTimer, 2.4);
              this.triggerHitStop(0.095);
              b.state.lastCombatCallout = {
                label: 'WEAK POINT SHATTERED · SHIELD DOWN!',
                tone: 'amber',
                id: Math.round(nowMs) + 21,
              };
              stats.score += Math.round(550 * stats.comboMultiplier * activeScoreBoost);
              world.spawnCrystal(0, 1.45, pos.z + 10);
              world.spawnBossHitExplosion(wave.pos, 0xfde047, false);
              world.spawnRiftDashShockwave(b.group.position, true);
              soundManager.playWeakPointShatter();
            } else {
              b.state.lastCombatCallout = {
                label: 'WEAK POINT HIT!',
                tone: 'amber',
                id: Math.round(nowMs) + 22,
              };
              world.spawnBossHitExplosion(wave.pos, 0xf43f5e, false);
              soundManager.playHit();
            }
          } else if (b.state.shieldActive && (b.state.shieldHealth || 0) > 0) {
            // Shield absorbs most body hits — incentivize Counter-Parry or Weak-Point lane alignment!
            const shieldDmg = Math.round(44 * wave.damageMultiplier);
            const bleedDmg = Math.round(12 * wave.damageMultiplier);
            b.state.shieldHealth = Math.max(0, (b.state.shieldHealth || 0) - shieldDmg);
            b.state.currentHealth = Math.max(0, b.state.currentHealth - bleedDmg);
            this.registerCombo(stats, 1, world, wave.pos);
            world.spawnBossHitExplosion(wave.pos, 0x22d3ee, false);

            if (b.state.shieldHealth <= 0) {
              b.state.shieldActive = false;
              b.state.isStunned = true;
              b.state.stunTimer = Math.max(b.state.stunTimer, 2.1);
              b.state.lastCombatCallout = {
                label: 'AEGIS SHIELD BROKEN · 2.5X CRIT!',
                tone: 'cyan',
                id: Math.round(nowMs) + 23,
              };
              soundManager.playShieldBreak();
            } else {
              soundManager.playHit();
            }
          } else {
            // Unshielded Core Strike
            const baseDmg = b.state.isStunned ? 86 : 36;
            const dmg = Math.round(
              baseDmg * wave.damageMultiplier * (b.state.isStunned ? mWeakPointCritMult : 1)
            );
            b.state.currentHealth = Math.max(0, b.state.currentHealth - dmg);
            this.registerCombo(stats, 2, world, b.group.position);
            world.spawnBossHitExplosion(b.group.position, b.coreColorHex, false);
            soundManager.playHit();
          }

          if (mBossPhaseHeal > 0 && b.state.currentHealth / Math.max(1, b.state.maxHealth) <= (prevPhase === 1 ? 0.66 : 0.33)) {
            stats.currentHealth = Math.min(stats.maxHealth, stats.currentHealth + mBossPhaseHeal);
          }

          vibrationManager.vibrateBossHit();
          this.screenShakeUtil.triggerBossHit();

          if (b.state.currentHealth <= 0) {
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

    // 6c. Update Boss Counter-Orb Projectiles (Incoming Parry Targets & Shield-Break Counter-Strikes)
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
            const brokeShield = Boolean(world.boss.state.shieldActive);
            world.boss.state.shieldActive = false;
            world.boss.state.shieldHealth = 0;
            const counterDmg = Math.round(
              (brokeShield ? 132 : 104) * effectiveSwordMult * mWeakPointCritMult
            );
            world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - counterDmg);
            world.boss.state.counteredHits = (world.boss.state.counteredHits || 0) + 1;
            world.boss.state.isStunned = true;
            world.boss.state.stunTimer = Math.max(world.boss.state.stunTimer, brokeShield ? 2.6 : 1.9);
            world.boss.state.lastCombatCallout = {
              label: brokeShield
                ? 'SHIELD-BREAK PARRY · 2.5X CRIT!'
                : 'COUNTER PARRY IMPACT · CORE STUNNED!',
              tone: 'emerald',
              id: Math.round(nowMs) + 31,
            };
            stats.score += Math.round((brokeShield ? 620 : 460) * stats.comboMultiplier * activeScoreBoost);
            this.registerCombo(stats, 3, world, world.boss.group.position);
            world.spawnRiftDashShockwave(world.boss.group.position, true);
            world.spawnBossHitExplosion(world.boss.group.position, 0x34d399, false);
            if (brokeShield) {
              soundManager.playShieldBreak();
            } else {
              soundManager.playBossPhaseShift(3);
            }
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
            this.applyObstacleDamage(stats, 18, pos, world, mDamageTakenMult);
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
      if (this.coyoteTimer > 0 || stats.isGrinding || stats.isWallRunning) {
        this.velocity.y = this.jumpVelocity * effectiveJumpBoost;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        stats.grounded = false;
        if (stats.isGrinding) {
          stats.isGrinding = false;
          this.activeRailId = null;
          this.railJumpOffCooldown = 0.25;
        }
        if (stats.isWallRunning) {
          stats.isWallRunning = false;
          this.activeWallRunId = null;
          this.wallJumpOffCooldown = 0.26;
          this.speedBoostTimer = Math.max(this.speedBoostTimer, 0.75);
        }
        stats.jumpsCount = (stats.jumpsCount || 0) + 1;
        hero.animState = 'jump';
        world.spawnTrailParticleBurst(pos, 'jump', false);
        soundManager.playJump();
        vibrationManager.vibrateJump();
        this.recordReactionIfDodging(world, pos.z, stats);
      } else if (stats.canDoubleJump && !stats.grounded) {
        this.velocity.y = this.doubleJumpVelocity * effectiveJumpBoost;
        stats.canDoubleJump = false;
        stats.isGliding = false;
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
      ? 12.8
      : isHardLevel && activeLevel
      ? 19.5 + Math.min(7.5, (activeLevel.id - 5) * 0.8)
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

    // 9b. Thermal Air-Section & Manual Wing Hover-Glide Evaluation
    const activeThermal = world.glideZones.find(
      (gz) => pos.z >= gz.zStart - 0.8 && pos.z <= gz.zEnd
    );
    if (activeThermal && !stats.isDashing && !stats.isSliding) {
      if (this.activeGlideZoneId !== activeThermal.id) {
        this.activeGlideZoneId = activeThermal.id;
        stats.glideFuel = 100;
        stats.canDoubleJump = true;
        this.velocity.y = Math.max(this.velocity.y, 13.2);
        stats.grounded = false;
        soundManager.playGlideDeploy();
        vibrationManager.vibrateJump();
        world.spawnTrailParticleBurst(pos, 'glide', true);
      }
      stats.isGliding = true;
    } else {
      if (activeThermal === undefined) {
        this.activeGlideZoneId = null;
      }
      // Allow holding Jump mid-air during descent to engage Hover-Glide Wings across bottomless chasms
      const canManualGlide =
        !stats.grounded &&
        !stats.isGrinding &&
        !stats.isDashing &&
        !stats.isSliding &&
        input.jump &&
        this.velocity.y <= -0.3 &&
        (stats.glideFuel ?? 100) > 1;

      if (canManualGlide) {
        if (!stats.isGliding) {
          soundManager.playGlideDeploy();
          world.spawnTrailParticleBurst(pos, 'glide', true);
        }
        stats.isGliding = true;
        stats.glideFuel = Math.max(0, (stats.glideFuel ?? 100) - (dt * 28) / mGlideFuelMult);
      } else {
        stats.isGliding = false;
      }
    }

    let forwardSpeed = scaledBaseSpeed;
    if (stats.isDashing) {
      forwardSpeed = Math.max(this.dashSpeed, scaledBaseSpeed * 1.6);
    } else if (stats.isWallRunning) {
      forwardSpeed = scaledBaseSpeed * 1.28;
    } else if (stats.isGrinding) {
      forwardSpeed = this.speedBoostTimer > 0 ? scaledBaseSpeed * 1.46 : scaledBaseSpeed * 1.24;
    } else if (stats.isGliding) {
      forwardSpeed = scaledBaseSpeed * 1.14;
    } else if (this.speedBoostTimer > 0) {
      forwardSpeed = scaledBaseSpeed * 1.5;
    } else if (input.moveZ > 0.8) {
      forwardSpeed = scaledBaseSpeed * 1.2;
    }

    this.velocity.z = forwardSpeed;

    // Apply gravity (low-gravity Hover-Glide thermal control when gliding)
    if (stats.isGliding) {
      this.velocity.y += this.gravity * 0.18 * dt;
      if (activeThermal) {
        // Gentle thermal buoyancy inside air section so player glides smoothly across gaps
        if (pos.y < 3.1) {
          this.velocity.y = Math.max(this.velocity.y, 4.6);
        } else {
          this.velocity.y = Math.max(this.velocity.y, -1.6);
        }
      } else {
        this.velocity.y = Math.max(this.velocity.y, -2.0);
      }
      if (!stats.isAttacking) {
        hero.animState = 'glide';
      }
      this.glideTrailAccum += dt;
      if (this.glideTrailAccum >= 0.065) {
        this.glideTrailAccum = 0;
        world.spawnTrailParticleBurst(pos, 'glide', false);
      }
    } else {
      this.velocity.y += this.gravity * weatherMod.gravityMult * dt;
    }

    // Update Hero Position
    pos.z += this.velocity.z * dt;
    pos.y += this.velocity.y * dt;

    // Map currentLane (-1 = Left, 0 = Center, +1 = Right) to (-currentLane * laneWidth) + weather & storm wind gust push
    const activeWindZone = world.windGustZones.find(
      (wg) => pos.z >= wg.zStart && pos.z <= wg.zEnd
    );
    const stormWindShift =
      activeWindZone && !stats.isHoverBiking && !stats.isGrinding && !stats.isWallRunning && !stats.isGrappling
        ? activeWindZone.dir * 0.92
        : 0;
    const targetLaneX = -this.currentLane * this.laneWidth + weatherMod.windForceX + stormWindShift;
    const dxToLane = targetLaneX - pos.x;
    pos.x = THREE.MathUtils.damp(pos.x, targetLaneX, 15, dt);

    // Subtle lateral banking lean into screen-left/screen-right turns (accentuated during glide)
    const bankMult = stats.isGliding ? 0.14 : 0.08;
    const targetTiltZ = THREE.MathUtils.clamp(-dxToLane * bankMult, -0.34, 0.34);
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

    // 10. Platform & Sky-Rail Ground Collision Detection
    if (this.railJumpOffCooldown > 0) {
      this.railJumpOffCooldown -= dt;
    }

    let onPlatform = false;
    let onSkyRail = false;
    let overCollapsed = false;

    // 10a. Check Magnetic Sky-Rail Boost Ramp & Grinding Latch
    if (this.railJumpOffCooldown <= 0 && !stats.isDashing && !stats.isSliding) {
      // Gentle magnetic attraction pull toward approaching Sky-Rail within outer funnel
      const magneticCandidate = world.skyRails.find(
        (rail) =>
          pos.z >= (rail.rampZStart ?? rail.zStart) - 0.8 &&
          pos.z <= rail.zEnd + 0.5 &&
          Math.abs(pos.x - rail.x) <= 2.35 &&
          pos.y >= rail.y - 1.15 &&
          pos.y <= rail.y + 2.15 &&
          this.velocity.y <= 5.5
      );
      if (magneticCandidate && this.activeRailId !== magneticCandidate.id) {
        pos.x = THREE.MathUtils.damp(pos.x, magneticCandidate.x, 12, dt);
        if (Math.abs(pos.x - magneticCandidate.x) <= 2.05) {
          pos.y = THREE.MathUtils.damp(pos.y, magneticCandidate.y + 0.12, 10, dt);
        }
      }

      const matchedRail = world.skyRails.find(
        (rail) =>
          pos.z >= (rail.rampZStart ?? rail.zStart) - 0.25 &&
          pos.z <= rail.zEnd + 0.55 &&
          Math.abs(pos.x - rail.x) <= 1.85 &&
          pos.y >= rail.y - 1.05 &&
          pos.y <= rail.y + 1.55 &&
          this.velocity.y <= 5.5
      );

      if (matchedRail) {
        onSkyRail = true;
        onPlatform = true;
        stats.isGliding = false;
        stats.glideFuel = 100;
        stats.canDoubleJump = true;

        // Elevate hero smoothly along the entry Speed Boost Ramp up onto the rail deck
        if (
          matchedRail.hasBoostRamp &&
          matchedRail.rampZStart !== undefined &&
          pos.z < matchedRail.zStart
        ) {
          const rampSpan = Math.max(0.5, matchedRail.zStart - matchedRail.rampZStart);
          const rampProgress = THREE.MathUtils.clamp((pos.z - matchedRail.rampZStart) / rampSpan, 0, 1);
          pos.y = THREE.MathUtils.lerp(0.24, matchedRail.y + 0.08, rampProgress);
        } else {
          pos.y = matchedRail.y + 0.08;
        }
        pos.x = THREE.MathUtils.damp(pos.x, matchedRail.x, 24, dt);
        this.velocity.y = 0;

        if (this.activeRailId !== matchedRail.id) {
          this.activeRailId = matchedRail.id;
          this.railGrindSparkAccum = 0;
          this.railGrindScoreAccum = 0;
          this.railGrindSfxAccum = 0;
          if (matchedRail.hasBoostRamp) {
            this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.35);
            soundManager.playRiftDash();
          }
          soundManager.playRailLatch();
          vibrationManager.vibrateLaneSwitch();
          world.spawnTrailParticleBurst(pos, 'grind', true);
          this.registerCombo(stats, 1, world, pos);
        }

        if (!stats.isAttacking) {
          hero.animState = 'grind';
        }
        this.railGrindSparkAccum += dt;
        if (this.railGrindSparkAccum >= 0.036) {
          this.railGrindSparkAccum = 0;
          world.spawnTrailParticleBurst(pos, 'grind', false);
        }
        this.railGrindSfxAccum += dt;
        if (this.railGrindSfxAccum >= 0.19) {
          this.railGrindSfxAccum = 0;
          soundManager.playRailGrindSpark();
        }
        this.railGrindScoreAccum += dt;
        if (this.railGrindScoreAccum >= 0.2) {
          this.railGrindScoreAccum = 0;
          stats.score += Math.round(14 * stats.comboMultiplier * activeScoreBoost);
        }
        if (mGrindEnergyRegen > 0) {
          stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + mGrindEnergyRegen * dt);
        }
      }
    }

    if (!onSkyRail) {
      if (this.activeRailId !== null) {
        // Grant smooth chasm exit lift + spark shower when launching off the end of a magnetic sky-rail
        this.velocity.y = Math.max(this.velocity.y, 4.4);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 0.85);
        world.spawnTrailParticleBurst(pos, 'grind', true);
      }
      this.activeRailId = null;
      stats.isGrinding = false;
    } else {
      stats.isGrinding = true;
    }

    // 10b. Holographic Wall-Run Canyon Detection & Momentum Assist
    if (this.wallJumpOffCooldown > 0) {
      this.wallJumpOffCooldown -= dt;
    }
    let onWallRun = false;
    if (!onSkyRail && this.wallJumpOffCooldown <= 0 && !stats.isDashing) {
      const matchedWall = world.wallRuns.find(
        (wr) =>
          pos.z >= wr.zStart - 0.5 &&
          pos.z <= wr.zEnd + 0.35 &&
          Math.abs(pos.x - wr.xWall) <= 2.35 &&
          pos.y >= wr.yBottom - 0.45 &&
          pos.y <= wr.yTop
      );
      if (matchedWall) {
        onWallRun = true;
        onPlatform = true;
        stats.isGliding = false;
        stats.glideFuel = 100;
        stats.canDoubleJump = true;

        const clingX = matchedWall.xWall - matchedWall.side * 0.78;
        pos.x = THREE.MathUtils.damp(pos.x, clingX, 20, dt);
        pos.y = THREE.MathUtils.damp(pos.y, Math.max(1.85, pos.y), 12, dt);
        this.velocity.y = 0;
        hero.group.rotation.z = THREE.MathUtils.damp(
          hero.group.rotation.z,
          matchedWall.side * 0.42,
          14,
          dt
        );

        if (this.activeWallRunId !== matchedWall.id) {
          this.activeWallRunId = matchedWall.id;
          this.wallRunSparkAccum = 0;
          this.wallRunScoreAccum = 0;
          soundManager.playRailLatch();
          vibrationManager.vibrateLaneSwitch();
          world.spawnTrailParticleBurst(pos, 'grind', true);
          this.registerCombo(stats, 1, world, pos);
        }

        this.wallRunSparkAccum += dt;
        if (this.wallRunSparkAccum >= 0.045) {
          this.wallRunSparkAccum = 0;
          world.spawnTrailParticleBurst(pos, 'grind', false);
        }
        this.wallRunScoreAccum += dt;
        if (this.wallRunScoreAccum >= 0.22) {
          this.wallRunScoreAccum = 0;
          stats.score += Math.round(18 * stats.comboMultiplier * activeScoreBoost);
        }
      }
    }
    if (!onWallRun) {
      if (this.activeWallRunId !== null) {
        this.velocity.y = Math.max(this.velocity.y, 4.2);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 0.9);
      }
      this.activeWallRunId = null;
      stats.isWallRunning = false;
    } else {
      stats.isWallRunning = true;
    }

    // 10c. Timed Speed-Gate Ring Pass-Through Chaining
    for (const gate of world.speedGates) {
      if (gate.triggered || gate.expired) continue;
      if (Math.abs(pos.z - gate.z) <= 1.45) {
        const dx = pos.x - gate.x;
        const dy = pos.y + 0.95 - gate.y;
        if (Math.hypot(dx, dy) <= gate.radius + 0.95) {
          gate.triggered = true;
          gate.mesh.visible = false;
          const nextChain = (stats.speedGateChain || 0) + 1;
          stats.speedGateChain = nextChain;
          this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.65);
          stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + 28);
          stats.score += Math.round(150 * Math.min(5, nextChain) * activeScoreBoost);
          this.registerCombo(stats, 2, world, pos);
          this.triggerHitStop(0.03);
          this.screenShakeUtil.triggerImpact(0.18, 0.16);
          world.spawnPickupBurst(pos, 0xfde047);
          soundManager.playRiftDash();
          soundManager.playCrystal();
          vibrationManager.vibrateCrystalPickup();
        }
      }
    }

    // 10d. Grapple-Hook Auto-Latch Swings Across Broken Sky Chasms
    if (this.grappleCooldown > 0) {
      this.grappleCooldown -= dt;
    }
    let isGrapplingNow = false;
    if (this.grappleCooldown <= 0 && !onSkyRail && !onWallRun) {
      const activeAnchor = this.activeGrappleId
        ? world.grappleAnchors.find((ga) => ga.id === this.activeGrappleId)
        : undefined;
      const candidate =
        activeAnchor ||
        world.grappleAnchors.find(
          (ga) =>
            !ga.used &&
            pos.z >= ga.z - 10.5 &&
            pos.z <= ga.z + 1.5 &&
            Math.abs(pos.x - ga.x) <= 3.9
        );

      if (candidate && pos.z <= candidate.z + 10.0) {
        isGrapplingNow = true;
        onPlatform = true;
        stats.isGliding = false;
        stats.glideFuel = 100;
        stats.canDoubleJump = true;

        if (this.activeGrappleId !== candidate.id) {
          this.activeGrappleId = candidate.id;
          this.grappleStartY = Math.max(0.4, pos.y);
          candidate.used = true;
          this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.35);
          stats.score += Math.round(120 * stats.comboMultiplier * activeScoreBoost);
          this.registerCombo(stats, 1, world, pos);
          this.triggerHitStop(0.025);
          this.screenShakeUtil.triggerImpact(0.14, 0.14);
          world.spawnPickupBurst(new THREE.Vector3(candidate.x, candidate.y, candidate.z), 0x22d3ee);
          soundManager.playRailLatch();
          vibrationManager.vibrateLaneSwitch();
        }

        // Smooth sinusoidal upward swing arc through the chasm
        const swingSpan = 20.5;
        const progress = THREE.MathUtils.clamp((pos.z - (candidate.z - 10.5)) / swingSpan, 0, 1);
        const arcDip = Math.sin(progress * Math.PI);
        const targetSwingY = Math.max(this.grappleStartY, 1.2) + arcDip * 2.55;
        pos.y = THREE.MathUtils.damp(pos.y, targetSwingY, 16, dt);
        pos.x = THREE.MathUtils.damp(pos.x, candidate.x, 8, dt);
        this.velocity.y = 0;
        hero.group.rotation.x = THREE.MathUtils.damp(hero.group.rotation.x, (progress - 0.5) * -0.45, 14, dt);
        world.updateGrappleRope(pos, candidate.x, candidate.y, candidate.z);
      }
    }
    if (!isGrapplingNow) {
      if (this.activeGrappleId !== null) {
        this.activeGrappleId = null;
        this.grappleCooldown = 0.25;
        this.velocity.y = Math.max(this.velocity.y, 6.2);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.0);
        hero.group.rotation.x = THREE.MathUtils.damp(hero.group.rotation.x, 0, 18, dt);
      }
      stats.isGrappling = false;
      world.hideGrappleRope();
    } else {
      stats.isGrappling = true;
    }

    // 10e. Gravity-Flip Inverted Sky Tunnel Sections
    const matchedTunnel =
      !onSkyRail && !onWallRun && !isGrapplingNow
        ? world.gravityTunnels.find((gt) => pos.z >= gt.zStart - 0.5 && pos.z <= gt.zEnd + 0.5)
        : undefined;
    if (matchedTunnel) {
      onPlatform = true;
      stats.isGliding = false;
      stats.glideFuel = 100;
      stats.canDoubleJump = true;
      if (this.activeGravityTunnelId !== matchedTunnel.id) {
        this.activeGravityTunnelId = matchedTunnel.id;
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.6);
        stats.score += Math.round(
          130 * stats.comboMultiplier * activeScoreBoost * (1 + this.droneScoreBonusMult)
        );
        this.registerCombo(stats, 1, world, pos);
        this.triggerHitStop(0.03);
        soundManager.playRiftDash();
        vibrationManager.vibrateLaneSwitch();
      }
      const invertedY = matchedTunnel.ceilingY - 1.95;
      pos.y = THREE.MathUtils.damp(pos.y, invertedY, 14, dt);
      this.velocity.y = 0;
      hero.group.rotation.z = THREE.MathUtils.damp(hero.group.rotation.z, Math.PI, 12, dt);
      stats.isGravityFlipped = true;
    } else {
      if (this.activeGravityTunnelId !== null) {
        this.activeGravityTunnelId = null;
        this.velocity.y = Math.max(this.velocity.y, 3.0);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.0);
      }
      stats.isGravityFlipped = false;
      if (!onWallRun) {
        hero.group.rotation.z = THREE.MathUtils.damp(hero.group.rotation.z, 0, 14, dt);
      }
    }

    // 10f. Combo-Triggered Mystery Supply Drop Pickup
    for (const sd of world.supplyDrops) {
      if (sd.collected) continue;
      if (Math.abs(pos.z - sd.z) <= 1.8 && Math.abs(pos.x - sd.x) <= 1.9 && Math.abs(pos.y + 0.9 - sd.y) <= 2.3) {
        sd.collected = true;
        sd.mesh.visible = false;
        const roll = Math.random();
        let rewardLabel = '+150 Coins!';
        let tone: 'amber' | 'cyan' | 'emerald' | 'fuchsia' = 'amber';
        if (roll < 0.3) {
          stats.coins += 150;
          rewardLabel = 'DROP: +150 Coins!';
          tone = 'amber';
        } else if (roll < 0.58) {
          stats.crystals += 12;
          rewardLabel = 'DROP: +12 Crystals!';
          tone = 'cyan';
        } else if (roll < 0.82) {
          stats.hasShield = true;
          stats.feverTimer = Math.max(stats.feverTimer, 6.0);
          stats.feverMaxTime = Math.max(stats.feverMaxTime, 6.0);
          rewardLabel = 'DROP: Shield + Fever!';
          tone = 'emerald';
        } else {
          const bonus = Math.round(350 * (1 + this.droneScoreBonusMult));
          stats.score += bonus;
          rewardLabel = `DROP: +${bonus} Score!`;
          tone = 'fuchsia';
        }
        stats.lastSupplyDropReward = {
          label: rewardLabel,
          tone,
          id: Date.now() + Math.random(),
        };
        this.triggerHitStop(0.035);
        this.screenShakeUtil.triggerImpact(0.2, 0.16);
        world.spawnPickupBurst(new THREE.Vector3(sd.x, sd.y, sd.z), 0xfacc15);
        soundManager.playVictory();
        vibrationManager.vibrateCrystalPickup();
      }
    }

    // 10g. Hover-Bike Turbo Transformation Segments
    const matchedBike = world.hoverBikeZones.find(
      (hb) => pos.z >= hb.zStart - 0.5 && pos.z <= hb.zEnd + 0.5
    );
    if (matchedBike) {
      if (this.activeHoverBikeZoneId !== matchedBike.id) {
        this.activeHoverBikeZoneId = matchedBike.id;
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 2.2);
        stats.score += Math.round(
          160 * stats.comboMultiplier * activeScoreBoost * (1 + this.droneScoreBonusMult)
        );
        this.registerCombo(stats, 1, world, pos);
        this.triggerHitStop(0.03);
        soundManager.playRiftDash();
        vibrationManager.vibrateSkyFever();
      }
      this.speedBoostTimer = Math.max(this.speedBoostTimer, 0.55);
      stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + dt * 18);
      stats.isHoverBiking = true;
      hero.setHoverBikeActive(true);
    } else {
      this.activeHoverBikeZoneId = null;
      stats.isHoverBiking = false;
      hero.setHoverBikeActive(false);
    }

    // 10h. Storm Weather Hazards (Lightning Strike telegraphs & Crosswind Gust alerts)
    let nextHazardAlert: PlayerStats['activeWeatherHazard'] = null;
    const insideWindZone = world.windGustZones.find(
      (wg) => pos.z >= wg.zStart && pos.z <= wg.zEnd
    );
    if (insideWindZone) {
      nextHazardAlert = {
        kind: 'wind',
        label: insideWindZone.dir > 0 ? 'CROSSWIND GUST →' : '← CROSSWIND GUST',
        dir: insideWindZone.dir,
      };
    }

    for (const ls of world.lightningStrikes) {
      const dz = ls.z - pos.z;
      if (dz < 18 && dz > -1.5) {
        if (!nextHazardAlert || ls.boltActive) {
          nextHazardAlert = {
            kind: 'lightning',
            label: ls.boltActive ? '⚡ LIGHTNING STRIKE!' : '⚡ LIGHTNING TARGET AHEAD',
          };
        }
      }
      if (Math.abs(pos.z - ls.z) <= ls.radius && Math.abs(pos.x - ls.x) <= ls.radius && pos.y < 3.2) {
        if (ls.boltActive && !ls.hitPlayer && !stats.isInvulnerable && !stats.isDashing) {
          ls.hitPlayer = true;
          world.spawnPickupBurst(pos, 0xfef08a);
          this.applyObstacleDamage(stats, isTutorial ? 5 : 22, pos, world, mDamageTakenMult);
        }
      } else if (pos.z > ls.z + 1.8 && !ls.hitPlayer && !ls.dodgedAwarded) {
        ls.dodgedAwarded = true;
        stats.score += Math.round(75 * stats.comboMultiplier * activeScoreBoost);
        this.registerCombo(stats, 1, world, pos);
      }
    }
    stats.activeWeatherHazard = nextHazardAlert;
    stats.skyPhaseLabel = world.getSkyPhaseLabel();
    stats.worldThemeLabel = world.getWorldThemeLabel();

    // 10i. Portal Rift Gates -> Bonus Sky Realms
    for (const pg of world.portalGates) {
      if (pg.entered) continue;
      if (
        Math.abs(pos.z - pg.z) < 1.35 &&
        Math.abs(pos.x - pg.x) < 1.48 &&
        pos.y < 3.6
      ) {
        pg.entered = true;
        pg.mesh.visible = false;
        world.activateBonusSkyRealm(pg.realmKind, pos.z);
        this.invulnerableTimer = Math.max(this.invulnerableTimer, 1.25);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 2.4);
        const realmBonus = Math.round(
          280 * rBonusRealmLootMult * stats.comboMultiplier * activeScoreBoost
        );
        stats.score += realmBonus;
        stats.crystals += 1;
        this.registerCombo(stats, 3, world, pos);
        this.triggerHitStop(0.045);
        this.screenShakeUtil.triggerImpact(0.28, 0.22);
        world.spawnRiftDashShockwave(pos, true);
        soundManager.playVictory();
        vibrationManager.vibrateSkyFever();
      }
    }

    if (world.bonusRealmTimer > 0 && world.bonusRealmKind) {
      stats.bonusRealmState = {
        active: true,
        label: world.bonusRealmLabel || 'Bonus Sky Realm',
        kind: world.bonusRealmKind,
        timeLeft: Number(world.bonusRealmTimer.toFixed(1)),
        maxTime: world.bonusRealmMaxTime,
      };
    } else {
      stats.bonusRealmState = null;
    }

    // 10j. Giant Sky Boss Pursuit Projectiles & HUD Sync
    if (world.pursuitBoss && world.pursuitBoss.active) {
      const pb = world.pursuitBoss;
      for (const proj of pb.projectiles) {
        if (!proj.active) continue;
        proj.pos.z -= proj.speed * dt;
        proj.mesh.position.copy(proj.pos);
        if (
          !stats.isDashing &&
          !stats.isInvulnerable &&
          Math.abs(proj.pos.z - pos.z) < 1.25 &&
          Math.abs(proj.pos.x - pos.x) < 1.15 &&
          Math.abs(proj.pos.y - (pos.y + 0.9)) < 1.45
        ) {
          proj.active = false;
          proj.mesh.visible = false;
          world.spawnPickupBurst(proj.pos, 0xf43f5e);
          this.applyObstacleDamage(stats, isTutorial ? 5 : 22, pos, world, mDamageTakenMult);
        } else if (proj.pos.z < pos.z - 2.5) {
          proj.active = false;
          proj.mesh.visible = false;
          stats.score += Math.round(90 * stats.comboMultiplier * activeScoreBoost);
          this.registerCombo(stats, 1, world, pos);
        }
      }
      stats.pursuitBossState = {
        active: true,
        title: pb.title,
        timeLeft: Number(pb.durationRemaining.toFixed(1)),
        maxTime: pb.maxDuration,
        hits: pb.hitCount,
        maxHits: pb.maxHits,
        incomingLane: pb.lane,
      };
    } else {
      stats.pursuitBossState = null;
    }

    // 10k. Inter-Island Energy Ziplines (twin glowing overhead sky cables)
    let onEnergyZipline = false;
    for (const ez of world.energyZiplines) {
      if (
        pos.z >= ez.zStart - 1.4 &&
        pos.z <= ez.zEnd + 0.3 &&
        Math.abs(pos.x - ez.x) <= 1.85 &&
        pos.y >= 1.25
      ) {
        if (this.activeZiplineId !== ez.id) {
          this.activeZiplineId = ez.id;
          soundManager.playRailLatch();
          vibrationManager.vibrateJump();
          this.registerCombo(stats, 2, world, pos);
          this.ultimateCharge = Math.min(100, this.ultimateCharge + 8 * pUltChargeMult);
        }
        onEnergyZipline = true;
        pos.x = THREE.MathUtils.damp(pos.x, ez.x, 14, dt);
        const rideY = ez.y - 1.75;
        pos.y = THREE.MathUtils.damp(pos.y, rideY, 16, dt);
        this.velocity.y = 0;
        onPlatform = true;
        this.ziplineScoreAccum += dt;
        this.ziplineSparkAccum += dt;
        if (this.ziplineScoreAccum >= 0.25) {
          this.ziplineScoreAccum = 0;
          stats.score += Math.round(35 * stats.comboMultiplier * activeScoreBoost);
          this.ultimateCharge = Math.min(100, this.ultimateCharge + 2.5 * pUltChargeMult);
        }
        if (this.ziplineSparkAccum >= 0.08) {
          this.ziplineSparkAccum = 0;
          world.emitSparkRing(new THREE.Vector3(pos.x, ez.y, pos.z), ez.colorHex, 1.35, 0.22);
          soundManager.playRailGrindSpark();
        }
        break;
      }
    }
    if (!onEnergyZipline && this.activeZiplineId !== null) {
      this.activeZiplineId = null;
      this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.1);
      this.velocity.y = Math.max(this.velocity.y, 9.5);
    }
    stats.isZiplining = onEnergyZipline;
    hero.setZipliningActive(onEnergyZipline);

    // 10k2. Jetpack Boost Rings & Mid-Air Ring Combos
    if (this.ringComboTimer > 0) {
      this.ringComboTimer -= dt;
      if (this.ringComboTimer <= 0) {
        this.ringCombo = 0;
      }
    }
    for (const jr of world.jetpackRings) {
      if (jr.claimed) continue;
      if (
        Math.abs(pos.z - jr.z) <= 1.85 &&
        Math.abs(pos.x - jr.x) <= jr.radius + 0.55 &&
        Math.abs(pos.y + 0.9 - jr.y) <= jr.radius + 0.9
      ) {
        jr.claimed = true;
        jr.mesh.visible = false;
        this.ringCombo += 1;
        this.ringComboTimer = 3.8;
        this.velocity.y = Math.max(this.velocity.y, 12.2);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.35);
        stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + 28);
        const bonusScore = 75 * this.ringCombo;
        const bonusCoins = 5 * this.ringCombo;
        stats.score += Math.round(bonusScore * stats.comboMultiplier * activeScoreBoost);
        stats.coins += bonusCoins;
        this.ultimateCharge = Math.min(100, this.ultimateCharge + 10 * pUltChargeMult);
        this.registerCombo(stats, 2, world, pos);
        world.emitSparkRing(new THREE.Vector3(jr.x, jr.y, jr.z), this.ringCombo >= 3 ? 0xfacc15 : 0x38bdf8, 3.6, 0.36);
        soundManager.playJetpackRingCombo(this.ringCombo);
        vibrationManager.vibrateJump();
        stats.jetpackRingCombo = {
          count: this.ringCombo,
          bonus: bonusScore,
          id: Math.round(performance.now()),
        };
      }
    }

    // 10l. Sky Pet Active Perks (Periodic Shield & Auto Boss Plasma Bolt)
    if (pShieldSec > 0 && !stats.hasShield) {
      this.petShieldTimer += dt;
      if (this.petShieldTimer >= pShieldSec) {
        this.petShieldTimer = 0;
        stats.hasShield = true;
        world.emitSparkRing(pos, 0x34d399, 3.2, 0.35);
        soundManager.playPowerupShield();
      }
    } else if (stats.hasShield) {
      this.petShieldTimer = 0;
    }

    if (pBossBoltDmg > 0 && ((world.boss && world.boss.state.active) || (world.pursuitBoss && world.pursuitBoss.active))) {
      this.petBossBoltTimer += dt;
      if (this.petBossBoltTimer >= 3.8) {
        this.petBossBoltTimer = 0;
        if (world.boss && world.boss.state.active) {
          world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - pBossBoltDmg);
          world.emitSparkRing(world.boss.group.position, 0xe879f9, 3.6, 0.36);
        }
        if (world.pursuitBoss && world.pursuitBoss.active) {
          world.pursuitBoss.hitCount = Math.min(world.pursuitBoss.maxHits, world.pursuitBoss.hitCount + 1);
          world.emitSparkRing(world.pursuitBoss.group.position, 0xe879f9, 3.4, 0.34);
        }
      }
    }

    // 10m. Active Ultimate Ability Deck (charge, trigger, VFX & combat effects)
    if (this.ultimateActiveTimer <= 0) {
      const chargeRate =
        (stats.isZiplining || stats.isGrinding ? 9.5 : stats.comboCount >= 5 ? 7.8 : 5.4) *
        pUltChargeMult;
      this.ultimateCharge = Math.min(100, this.ultimateCharge + dt * chargeRate);
    }

    if (input.ultimatePressed && this.ultimateCharge >= 100 && this.ultimateActiveTimer <= 0) {
      this.ultimateCharge = 0;
      this.ultimateActiveTimer = ultSpec.durationSec;
      this.ultimateActiveMax = ultSpec.durationSec;
      this.ultimateMeteorAccum = 0;
      soundManager.playUltimateActivate(ultSpec.def.id);
      vibrationManager.vibrateSkyFever();
      this.screenShakeUtil.triggerImpact(0.36, 0.28);
      hero.setUltimateAuraActive(true, ultSpec.def.accentHex);

      if (ultSpec.def.id === 'chrono_freeze') {
        world.spawnChronoFreezePulse(pos);
      } else if (ultSpec.def.id === 'solar_nova') {
        world.spawnSolarNovaWave(pos, 0xfacc15);
        const cleared = world.destroyObstaclesInRange(pos.z - 2, pos.z + ultSpec.clearRange);
        stats.obstaclesCleared += cleared;
        stats.score += cleared * 120 + 400;
        stats.currentHealth = Math.min(stats.maxHealth, stats.currentHealth + ultSpec.healAmount);
        stats.currentEnergy = stats.maxEnergy;
      } else if (ultSpec.def.id === 'phantom_surge') {
        this.invulnerableTimer = Math.max(this.invulnerableTimer, ultSpec.durationSec + 0.5);
        this.speedBoostTimer = Math.max(this.speedBoostTimer, ultSpec.durationSec);
        world.spawnRiftDashShockwave(pos, true);
      } else if (ultSpec.def.id === 'meteor_rain') {
        world.spawnMeteorRainStrike(pos);
      }

      if (world.boss && world.boss.state.active) {
        world.boss.state.currentHealth = Math.max(0, world.boss.state.currentHealth - ultSpec.bossDamage);
        world.emitSparkRing(world.boss.group.position, ultSpec.def.accentColorNum, 5.2, 0.45);
      }
      if (world.pursuitBoss && world.pursuitBoss.active) {
        world.pursuitBoss.hitCount = Math.min(
          world.pursuitBoss.maxHits,
          world.pursuitBoss.hitCount + (ultSpec.def.id === 'solar_nova' || ultSpec.def.id === 'meteor_rain' ? 2 : 1)
        );
      }
    }

    if (this.ultimateActiveTimer > 0) {
      stats.score += Math.round(dt * 95 * ultSpec.scoreMult);
      if (ultSpec.def.id === 'phantom_surge') {
        this.invulnerableTimer = Math.max(this.invulnerableTimer, 0.35);
      } else if (ultSpec.def.id === 'meteor_rain') {
        this.ultimateMeteorAccum += dt;
        if (this.ultimateMeteorAccum >= 0.32) {
          this.ultimateMeteorAccum = 0;
          world.spawnMeteorRainStrike(pos);
          const smashed = world.destroyObstaclesInRange(pos.z + 2, pos.z + 32);
          if (smashed > 0) {
            stats.obstaclesCleared += smashed;
            stats.score += smashed * 95;
          }
        }
      }
    } else if (isUltActiveBefore) {
      hero.setUltimateAuraActive(false);
    }

    stats.ultimateState = {
      id: ultSpec.def.id,
      label: ultSpec.def.name,
      accentHex: ultSpec.def.accentHex,
      charge: Math.round(this.ultimateCharge),
      isReady: this.ultimateCharge >= 100 && this.ultimateActiveTimer <= 0,
      isActive: this.ultimateActiveTimer > 0,
      timeLeft: Number(this.ultimateActiveTimer.toFixed(1)),
      maxDuration: this.ultimateActiveMax,
    };

    if (!onSkyRail && !onEnergyZipline && !isGrapplingNow && !matchedTunnel) {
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

            if (plat.isCollapsible && !plat.isCollapsed && plat.collapseTimer === 0) {
              plat.collapseTimer = isEasyLevel ? 0.78 : 0.42;
              vibrationManager.vibrateJump();
              this.screenShakeUtil.triggerImpact(0.18, 0.12);
            }
            break;
          }
        }
      }
    }

    if (((pos.z < 18 && !overCollapsed) || isEasyLevel || isTutorial || (isBossRush && !overCollapsed)) && pos.y <= 0.22) {
      onPlatform = true;
    }

    stats.grounded = onPlatform;
    if (stats.grounded) {
      stats.isGliding = false;
      stats.glideFuel = 100;
    }

    // Re-sync hero hitbox cleanly after platform/rail ground clamping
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
    const passivePull = mMagnetBonus + this.droneCoinPullBonus;
    const magnetActive = stats.magnetTimer > 0 || passivePull > 0;
    const effectiveMagnetRadius =
      stats.magnetTimer > 0 ? magnetRadius + passivePull : passivePull;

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
          stats.score += Math.round(10 * mCoinMult * stats.comboMultiplier * activeScoreBoost);
          world.spawnCoinSparks(itemPos);
          soundManager.playCoin();
          vibrationManager.vibrateCoinPickup();
        } else if (item.type === 'crystal') {
          stats.crystals += 1;
          stats.crystalFlashAt = Math.round(nowMs);
          this.registerCombo(stats, 2, world, itemPos);
          const crystalMult = stats.crystalScoreMultiplier ?? diffTuning.crystalScoreMult;
          stats.score += Math.round(50 * crystalMult * mCrystalMult * stats.comboMultiplier * activeScoreBoost);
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
            if (mDashSmashRefund > 0) {
              stats.currentEnergy = Math.min(stats.maxEnergy, stats.currentEnergy + mDashSmashRefund);
            }
            this.registerCombo(stats, 3);
            stats.score += Math.round(200 * stats.comboMultiplier * activeScoreBoost);
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          } else if (!stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world, mDamageTakenMult);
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
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world, mDamageTakenMult);
          }
        } else if (obs.type === 'laser') {
          if (!stats.isSliding && !stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 30, pos, world, mDamageTakenMult);
          }
        } else if (obs.type === 'blade') {
          if (!stats.isInvulnerable) {
            obs.clearedCounted = true;
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world, mDamageTakenMult);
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
            this.applyObstacleDamage(stats, isTutorial ? 5 : 25, pos, world, mDamageTakenMult);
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
            this.applyObstacleDamage(stats, isTutorial ? 5 : 28, pos, world, mDamageTakenMult);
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
            this.applyObstacleDamage(stats, isTutorial ? 5 : 30, pos, world, mDamageTakenMult);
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
            this.applyObstacleDamage(stats, isTutorial ? 5 : 26, pos, world, mDamageTakenMult);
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
            this.applyObstacleDamage(stats, isTutorial ? 5 : 28, pos, world, mDamageTakenMult);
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
          if (this.activeDodgeEnergyRestore > 0) {
            stats.currentEnergy = Math.min(
              stats.maxEnergy,
              stats.currentEnergy + this.activeDodgeEnergyRestore
            );
          }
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
            this.applyObstacleDamage(stats, 20, pos, world, mDamageTakenMult);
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
