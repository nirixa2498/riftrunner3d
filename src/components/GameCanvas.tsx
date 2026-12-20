/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { HeroCharacter } from '../game/hero';
import { WorldManager, isSoftwareGl } from '../game/world';
import { PhysicsEngine, InputState } from '../game/physics';
import { BOSS_RUSH_LEVEL_ID } from '../game/levels';
import { soundManager } from '../game/audio';
import {
  GhostRecorder,
  GhostRunRecord,
  GhostSample,
  decodeGhostSamples,
  fetchTopGhostForRun,
  sampleGhostAtTime,
  saveLocalGhostRun,
  uploadGhostRunToCloud,
} from '../game/ghost';
import {
  GameState,
  LevelConfig,
  PlayerStats,
  UserSettings,
  ArmorCosmetic,
  SwordCosmetic,
  HeroCharacterConfig,
  TrailCosmetic,
  BossState,
  LiveJitterSnapshot,
  HeroMasteryModifiers,
  WorldThemeId,
} from '../types/game';
import { SkyPetDefinition, SkyPetModifiers } from '../game/skyPets';
import { UltimateId } from '../game/ultimates';
import { CompanionDroneConfig } from '../game/drones';
import { CustomNeonColors, applyNeonOverrideToTrail } from '../game/neonStudio';
import { RelicBuildModifiers } from '../game/relics';

interface GameCanvasProps {
  gameState: GameState;
  runSessionId: number;
  reviveToken: number;
  levelConfig: LevelConfig;
  initialStats: PlayerStats;
  settings: UserSettings;
  selectedHero: HeroCharacterConfig;
  selectedTrail: TrailCosmetic;
  selectedArmor: ArmorCosmetic;
  selectedSword: SwordCosmetic;
  selectedAuraColor?: string;
  adaptiveDensityFactor: number;
  magnetRadius: number;
  energyRegenRate: number;
  inputState: InputState;
  onGoalReached: (finalStats: PlayerStats) => void;
  onGameOver: (finalStats: PlayerStats) => void;
  onBossDefeated: (finalStats: PlayerStats) => void;
  onUpdateStats: (stats: PlayerStats) => void;
  onBossUpdate?: (boss: BossState | null) => void;
  onFpsUpdate?: (fps: number) => void;
  onJitterUpdate?: (snapshot: LiveJitterSnapshot) => void;
  cycleAtmosphereToken?: number;
  bestSplits?: number[];
  heroMasteryMods?: HeroMasteryModifiers;
  selectedDrone?: CompanionDroneConfig;
  customNeonColors?: CustomNeonColors;
  relicMods?: RelicBuildModifiers;
  worldThemeId?: WorldThemeId;
  selectedSkyPet?: SkyPetDefinition | null;
  skyPetLevel?: number;
  skyPetMods?: SkyPetModifiers;
  ultimateCfg?: { id: UltimateId; tier: number };
}

interface JitterAccumulator {
  totalFrames: number;
  jitterFrames: number;
  sumFrameMs: number;
  maxFrameMs: number;
  optimalFrames: number;
  fairFrames: number;
  moderateJitterFrames: number;
  heavyStallFrames: number;
  lastRunFrameNow: number;
}

function createEmptyJitterAcc(): JitterAccumulator {
  return {
    totalFrames: 0,
    jitterFrames: 0,
    sumFrameMs: 0,
    maxFrameMs: 0,
    optimalFrames: 0,
    fairFrames: 0,
    moderateJitterFrames: 0,
    heavyStallFrames: 0,
    lastRunFrameNow: 0,
  };
}

function toJitterSnapshot(acc: JitterAccumulator): LiveJitterSnapshot {
  const total = acc.totalFrames;
  const jitterFreq = total > 0 ? Number(((acc.jitterFrames / total) * 100).toFixed(2)) : 0;
  const avgMs = total > 0 ? Number((acc.sumFrameMs / total).toFixed(2)) : 16.6;
  return {
    totalFrames: total,
    jitterFrames: acc.jitterFrames,
    jitterFrequencyPct: jitterFreq,
    avgFrameMs: avgMs,
    maxFrameMs: Number(acc.maxFrameMs.toFixed(1)),
    optimalFrames: acc.optimalFrames,
    fairFrames: acc.fairFrames,
    moderateJitterFrames: acc.moderateJitterFrames,
    heavyStallFrames: acc.heavyStallFrames,
  };
}

export const GameCanvas: React.FC<GameCanvasProps> = React.memo(({
  gameState,
  runSessionId,
  reviveToken,
  levelConfig,
  initialStats,
  settings,
  selectedHero,
  selectedTrail,
  selectedArmor,
  selectedSword,
  selectedAuraColor,
  adaptiveDensityFactor,
  magnetRadius,
  energyRegenRate,
  inputState,
  onGoalReached,
  onGameOver,
  onBossDefeated,
  onUpdateStats,
  onBossUpdate,
  onFpsUpdate,
  onJitterUpdate,
  cycleAtmosphereToken = 0,
  bestSplits,
  heroMasteryMods,
  selectedDrone,
  customNeonColors,
  relicMods,
  worldThemeId = 'default',
  selectedSkyPet = null,
  skyPetLevel = 0,
  skyPetMods,
  ultimateCfg,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  // Core references
  const worldRef = useRef<WorldManager | null>(null);
  const heroRef = useRef<HeroCharacter | null>(null);
  const physicsRef = useRef<PhysicsEngine | null>(null);

  // Authoritative simulation stats ref (never overwritten by mid-run React re-renders)
  const liveStatsRef = useRef<PlayerStats>({ ...initialStats });
  const runEndedRef = useRef<boolean>(false);
  const prevHeroXRef = useRef<number>(0);
  const cameraSwayRollRef = useRef<number>(0);

  // Mutable refs for all props & callbacks to avoid stale closures in tick()
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const isTutorialRef = useRef(levelConfig.id === 0);
  isTutorialRef.current = levelConfig.id === 0;

  const isBossRushRef = useRef(levelConfig.id === BOSS_RUSH_LEVEL_ID);
  isBossRushRef.current = levelConfig.id === BOSS_RUSH_LEVEL_ID;

  const adaptiveDensityRef = useRef(adaptiveDensityFactor);
  adaptiveDensityRef.current = adaptiveDensityFactor;

  const inputRef = useRef(inputState);
  inputRef.current = inputState;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const magnetRadiusRef = useRef(magnetRadius);
  magnetRadiusRef.current = magnetRadius;

  const energyRegenRef = useRef(energyRegenRate);
  energyRegenRef.current = energyRegenRate;

  const swordMultRef = useRef(selectedSword.damageMultiplier * selectedHero.damageBonus);
  swordMultRef.current = selectedSword.damageMultiplier * selectedHero.damageBonus;

  const jumpBoostRef = useRef(selectedHero.jumpBoost);
  jumpBoostRef.current = selectedHero.jumpBoost;

  const masteryModsRef = useRef<HeroMasteryModifiers | undefined>(heroMasteryMods);
  masteryModsRef.current = heroMasteryMods;

  const relicModsRef = useRef<RelicBuildModifiers | undefined>(relicMods);
  relicModsRef.current = relicMods;

  const skyPetModsRef = useRef<SkyPetModifiers | undefined>(skyPetMods);
  skyPetModsRef.current = skyPetMods;

  const ultimateCfgRef = useRef<{ id: UltimateId; tier: number } | undefined>(ultimateCfg);
  ultimateCfgRef.current = ultimateCfg;

  const onGoalReachedRef = useRef(onGoalReached);
  onGoalReachedRef.current = onGoalReached;

  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const onBossDefeatedRef = useRef(onBossDefeated);
  onBossDefeatedRef.current = onBossDefeated;

  const onUpdateStatsRef = useRef(onUpdateStats);
  onUpdateStatsRef.current = onUpdateStats;

  const onBossUpdateRef = useRef(onBossUpdate);
  onBossUpdateRef.current = onBossUpdate;

  const onFpsUpdateRef = useRef(onFpsUpdate);
  onFpsUpdateRef.current = onFpsUpdate;

  const onJitterUpdateRef = useRef(onJitterUpdate);
  onJitterUpdateRef.current = onJitterUpdate;

  const jitterAccRef = useRef<JitterAccumulator>(createEmptyJitterAcc());

  // Adventure Split-Time Comparison tracking (25%, 50%, 75%, Finish)
  const levelConfigRef = useRef(levelConfig);
  levelConfigRef.current = levelConfig;
  const bestSplitsRef = useRef<number[] | undefined>(bestSplits);
  bestSplitsRef.current = bestSplits;
  const runElapsedSecRef = useRef<number>(0);
  const currentRunSplitsRef = useRef<number[]>([]);
  const nextCheckpointIdxRef = useRef<number>(0);

  // Live Multiplayer Ghost Racing refs
  const ghostRecorderRef = useRef<GhostRecorder>(new GhostRecorder());
  const activeGhostRef = useRef<GhostRunRecord | null>(null);
  const activeGhostSamplesRef = useRef<GhostSample[]>([]);
  const ghostSampleScratchRef = useRef<{ x: number; y: number; z: number; flag: 0 | 1 | 2 | 3 | 4 | 5 | 6 }>({
    x: 0,
    y: 0.2,
    z: 0,
    flag: 0,
  });
  const selectedHeroRef = useRef(selectedHero);
  selectedHeroRef.current = selectedHero;

  // Initialize Three.js scene once
  useEffect(() => {
    if (!mountRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'w-full h-full block';
    mountRef.current.appendChild(canvas);

    const world = new WorldManager(canvas, settingsRef.current.graphicsQuality);
    world.setParticleLod(settingsRef.current.particleLod || 'auto');
    world.setDifficultyMode(settingsRef.current.difficulty || 'medium');
    world.setWorldTheme(worldThemeId);
    worldRef.current = world;

    const hero = new HeroCharacter();
    hero.applyTextureSharpness(world.getMaxAnisotropy());
    hero.applyHeroCharacter(selectedHero);
    if (selectedArmor.id !== 'armor_azure') {
      hero.applyArmorCosmetic(selectedArmor);
    }
    hero.applySwordCosmetic(selectedSword);
    hero.applyVanityAura(selectedAuraColor);
    if (selectedDrone) {
      hero.applyDroneCosmetic(selectedDrone);
    }
    hero.applySkyPet(selectedSkyPet, skyPetLevel);
    if (customNeonColors?.enabled) {
      hero.applyCustomNeonColors(customNeonColors.heroAccentHex, customNeonColors.heroGlowHex);
    }
    hero.group.position.set(0, 0.2, 0);
    world.scene.add(hero.group);
    heroRef.current = hero;

    world.setTrailCosmetic(
      customNeonColors ? applyNeonOverrideToTrail(selectedTrail, customNeonColors) : selectedTrail
    );

    const physics = new PhysicsEngine();
    physics.screenShakeUtil.setIntensityMode(settingsRef.current.screenShakeIntensity || 'medium');
    if (selectedDrone) {
      physics.setDronePerks(selectedDrone.coinPullBonus, selectedDrone.scoreBonusMult);
    }
    physics.reset(hero.group.position);
    physicsRef.current = physics;

    // Generate initial level with adaptive difficulty density factor
    world.generateLevel(levelConfig, adaptiveDensityRef.current);

    // Safe WebGL context loss listeners
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      worldRef.current?.setContextLost(true);
    };
    const handleContextRestored = () => {
      if (mountRef.current && worldRef.current) {
        worldRef.current.setContextLost(false);
        const w = Math.max(1, mountRef.current.clientWidth || window.innerWidth);
        const h = Math.max(1, mountRef.current.clientHeight || window.innerHeight);
        worldRef.current.resize(w, h);
      }
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Resize handler + ResizeObserver so canvas never mounts at 0x0
    const handleResize = () => {
      if (!mountRef.current || !world) return;
      const width = Math.max(1, mountRef.current.clientWidth || window.innerWidth);
      const height = Math.max(1, mountRef.current.clientHeight || window.innerHeight);
      world.resize(width, height);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    if (resizeObserver && mountRef.current) {
      resizeObserver.observe(mountRef.current);
    }
    handleResize();

    let frameId = 0;
    let frameCount = 0;
    let fpsTimer = performance.now();
    let hudSyncTimer = performance.now();
    let lastCoins = -1;
    let lastCrystals = -1;
    let lastHp = -1;
    let lastCombo = -1;
    let lastSlides = -1;
    let lastMultVal = 1;
    let lastShield = false;
    let lastAtmosphere = '';
    let lastTutorialStep = -1;
    let lastBossesDefeated = 0;
    let lastMilestoneId = 0;
    let lastNearMissId = 0;
    let lastCrystalFlashAt = 0;
    let lastDashFlashAt = 0;
    let lastWorldAlertId = 0;
    let lastLowEnergy = false;
    let lastGrinding = false;
    let lastWallRunning = false;
    let lastGliding = false;
    let lastGateChain = 0;
    let lastHazardKind = '';
    let lastBonusRealm = false;
    let lastPursuitActive = false;
    let lastZiplining = false;
    let lastUltReady = false;
    let lastUltActive = false;
    let lastMusicLayer = 'Cruise';
    let isDisposed = false;

    // Rolling frame-time window for >33ms adaptive particle/shadow auto-adjustment
    const perfWindowMs: number[] = [];
    let perfWindowSum = 0;
    let lastPerfAdjustAt = 0;
    let hasLoggedLoopError = false;

    const clock = new THREE.Clock();

    const tick = () => {
      if (isDisposed) return;

      try {
        const now = performance.now();
        const rawDt = clock.getDelta();
        const dt = Math.max(0.001, Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05));

      const currentGameState = gameStateRef.current;

      // FPS + Run Jitter Frequency (>30ms frame time) tracking — avoid spamming React root while idle on menus/ads
      frameCount++;
      if (now - fpsTimer >= 500) {
        const fps = Math.round((frameCount * 1000) / (now - fpsTimer));
        if (
          currentGameState === 'running' ||
          currentGameState === 'countdown' ||
          settingsRef.current.showFPS
        ) {
          if (onFpsUpdateRef.current) onFpsUpdateRef.current(fps);
          if (onJitterUpdateRef.current) {
            onJitterUpdateRef.current(toJitterSnapshot(jitterAccRef.current));
          }
        }
        frameCount = 0;
        fpsTimer = now;
      }

      const heroPos = hero.group.position;

      if (currentGameState === 'running' && !runEndedRef.current) {
        const acc = jitterAccRef.current;
        if (acc.lastRunFrameNow > 0) {
          const frameMs = now - acc.lastRunFrameNow;
          if (frameMs > 0 && frameMs < 450) {
            acc.totalFrames += 1;
            acc.sumFrameMs += frameMs;
            if (frameMs > acc.maxFrameMs) acc.maxFrameMs = frameMs;
            if (frameMs <= 16.7) {
              acc.optimalFrames += 1;
            } else if (frameMs <= 30) {
              acc.fairFrames += 1;
            } else if (frameMs <= 50) {
              acc.moderateJitterFrames += 1;
              acc.jitterFrames += 1;
            } else {
              acc.heavyStallFrames += 1;
              acc.jitterFrames += 1;
            }

            // Auto-adjustment: step down particle complexity & shadow resolution if frame-time avg consistently > 33ms
            if (!isSoftwareGl && frameMs < 180) {
              perfWindowMs.push(frameMs);
              perfWindowSum += frameMs;
              if (perfWindowMs.length > 48) {
                perfWindowSum -= perfWindowMs.shift()!;
              }

              if (
                perfWindowMs.length >= 42 &&
                now - lastPerfAdjustAt >= 3500
              ) {
                const rollingAvg = perfWindowSum / perfWindowMs.length;
                const currentTier = world.getAdaptivePerfTier();
                if (rollingAvg > 33 && currentTier < 2) {
                  const nextTier = (currentTier + 1) as 1 | 2;
                  world.setAdaptivePerfTier(nextTier);
                  perfWindowMs.length = 0;
                  perfWindowSum = 0;
                  lastPerfAdjustAt = now;
                }
              }
            }
          }
        }
        acc.lastRunFrameNow = now;

        const stats = liveStatsRef.current;

        // Track Adventure Split-Times at 25%, 50%, 75% floating island checkpoints
        runElapsedSecRef.current += dt;
        const activeCfg = levelConfigRef.current;
        const isAdventureTrack =
          activeCfg.id > 0 &&
          activeCfg.id !== BOSS_RUSH_LEVEL_ID &&
          activeCfg.trackLength > 0 &&
          activeCfg.trackLength < 50000;

        if (isAdventureTrack && nextCheckpointIdxRef.current < 3) {
          const frac = (nextCheckpointIdxRef.current + 1) * 0.25;
          if (stats.distance >= activeCfg.trackLength * frac) {
            const cpIdx = nextCheckpointIdxRef.current;
            const elapsed = Number(runElapsedSecRef.current.toFixed(2));
            currentRunSplitsRef.current[cpIdx] = elapsed;
            const prevBest = bestSplitsRef.current?.[cpIdx];
            const hasBest = typeof prevBest === 'number' && Number.isFinite(prevBest) && prevBest < 900;
            const deltaSec = hasBest ? Number((elapsed - prevBest).toFixed(2)) : null;
            const labels = ['CP1 · 25%', 'CP2 · 50%', 'CP3 · 75%'];
            stats.lastSplitTime = {
              checkpointIndex: cpIdx + 1,
              checkpointLabel: labels[cpIdx] || `CP${cpIdx + 1}`,
              elapsedSec: elapsed,
              deltaSec,
              isPersonalBest: !hasBest || elapsed <= prevBest,
              id: Math.round(now) + cpIdx,
            };
            nextCheckpointIdxRef.current += 1;
          }
        }

        const { died, reachedGoal, bossDefeated } = physics.update(
          dt,
          inputRef.current,
          hero,
          world,
          stats,
          magnetRadiusRef.current,
          energyRegenRef.current,
          swordMultRef.current,
          isTutorialRef.current,
          jumpBoostRef.current,
          isBossRushRef.current,
          masteryModsRef.current,
          relicModsRef.current,
          skyPetModsRef.current,
          ultimateCfgRef.current
        );
        if (inputRef.current.ultimatePressed) {
          inputRef.current.ultimatePressed = false;
        }

        world.update(dt, heroPos.z);

        // Speed-reactive & combat-adaptive multi-layer synth music
        soundManager.setRunSpeedRatio(THREE.MathUtils.clamp(stats.speed / 16, 0.88, 1.62));
        const activeLayer = soundManager.setMusicIntensityState({
          bossActive: Boolean(world.boss && world.boss.state.active),
          pursuitActive: Boolean(world.pursuitBoss && world.pursuitBoss.active),
          bonusRealmActive: Boolean(stats.bonusRealmState?.active),
          feverActive: stats.feverTimer > 0,
          zipliningActive: Boolean(stats.isZiplining),
          ultimateActive: Boolean(stats.ultimateState?.isActive),
        });
        stats.musicLayerLabel = activeLayer;

        // Record player ghost frame & replay holographic rival ghost live
        const elapsedMs = runElapsedSecRef.current * 1000;
        const ghostFlag: 0 | 1 | 2 | 3 | 4 | 5 | 6 = stats.isWallRunning
          ? 6
          : stats.isGliding
          ? 5
          : stats.isGrinding
          ? 4
          : stats.isDashing
          ? 3
          : stats.isSliding
          ? 2
          : !stats.grounded
          ? 1
          : 0;
        ghostRecorderRef.current.record(elapsedMs, heroPos.x, heroPos.y, heroPos.z, ghostFlag);

        const gRec = activeGhostRef.current;
        const gSamples = activeGhostSamplesRef.current;
        if (gRec && gSamples.length > 0 && levelConfigRef.current.id !== 0) {
          const sampleOut = ghostSampleScratchRef.current;
          const ok = sampleGhostAtTime(gSamples, elapsedMs, sampleOut);
          world.updateGhostRunner(sampleOut.x, sampleOut.y, sampleOut.z, gRec.heroColorHex, ok);
          stats.ghostActive = ok;
          stats.ghostName = gRec.displayName;
          stats.ghostDeltaMeters = Math.round(heroPos.z - sampleOut.z);
        } else {
          world.hideGhostRunner();
          stats.ghostActive = false;
        }

        const atmoInfo = world.getAtmosphereInfo();
        stats.atmosphereLabel = atmoInfo.label;
        stats.weatherType = atmoInfo.weather;

        const currentBossesDefeated = stats.bossesDefeated || 0;
        const currentMilestoneId = stats.lastComboMilestone?.id || 0;
        const currentNearMissId = stats.lastNearMiss?.id || 0;
        const currentWorldAlertId = stats.worldAlert?.id || 0;

        const isLowEnergyNow = stats.currentEnergy / Math.max(1, stats.maxEnergy) < 0.25;
        const isGrindingNow = Boolean(stats.isGrinding);
        const isWallRunningNow = Boolean(stats.isWallRunning);
        const isGlidingNow = Boolean(stats.isGliding);
        const currentGateChain = stats.speedGateChain || 0;

        const currentHazardKind = stats.activeWeatherHazard?.kind || '';
        const isBonusRealmNow = Boolean(stats.bonusRealmState?.active);
        const isPursuitActiveNow = Boolean(stats.pursuitBossState?.active);
        const isZipliningNow = Boolean(stats.isZiplining);
        const isUltReadyNow = Boolean(stats.ultimateState?.isReady);
        const isUltActiveNow = Boolean(stats.ultimateState?.isActive);
        const musicLayerNow = stats.musicLayerLabel || 'Cruise';
        const importantChanged =
          stats.coins !== lastCoins ||
          stats.crystals !== lastCrystals ||
          stats.currentHealth !== lastHp ||
          stats.comboCount !== lastCombo ||
          stats.slidesCount !== lastSlides ||
          stats.scoreMultiplierValue !== lastMultVal ||
          stats.hasShield !== lastShield ||
          isLowEnergyNow !== lastLowEnergy ||
          isGrindingNow !== lastGrinding ||
          isZipliningNow !== lastZiplining ||
          isUltReadyNow !== lastUltReady ||
          isUltActiveNow !== lastUltActive ||
          musicLayerNow !== lastMusicLayer ||
          isWallRunningNow !== lastWallRunning ||
          isGlidingNow !== lastGliding ||
          currentGateChain !== lastGateChain ||
          atmoInfo.label !== lastAtmosphere ||
          currentHazardKind !== lastHazardKind ||
          isBonusRealmNow !== lastBonusRealm ||
          isPursuitActiveNow !== lastPursuitActive ||
          (stats.tutorialStep || -1) !== lastTutorialStep ||
          currentBossesDefeated !== lastBossesDefeated ||
          currentMilestoneId !== lastMilestoneId ||
          currentNearMissId !== lastNearMissId ||
          currentWorldAlertId !== lastWorldAlertId ||
          (stats.crystalFlashAt || 0) !== lastCrystalFlashAt ||
          (stats.dashFlashAt || 0) !== lastDashFlashAt;

        if (importantChanged || now - hudSyncTimer >= 85) {
          lastCoins = stats.coins;
          lastCrystals = stats.crystals;
          lastHp = stats.currentHealth;
          lastCombo = stats.comboCount;
          lastSlides = stats.slidesCount;
          lastMultVal = stats.scoreMultiplierValue;
          lastShield = stats.hasShield;
          lastLowEnergy = isLowEnergyNow;
          lastGrinding = isGrindingNow;
          lastZiplining = isZipliningNow;
          lastUltReady = isUltReadyNow;
          lastUltActive = isUltActiveNow;
          lastMusicLayer = musicLayerNow;
          lastWallRunning = isWallRunningNow;
          lastGliding = isGlidingNow;
          lastGateChain = currentGateChain;
          lastAtmosphere = atmoInfo.label;
          lastHazardKind = currentHazardKind;
          lastBonusRealm = isBonusRealmNow;
          lastPursuitActive = isPursuitActiveNow;
          lastTutorialStep = stats.tutorialStep || -1;
          lastBossesDefeated = currentBossesDefeated;
          lastMilestoneId = currentMilestoneId;
          lastNearMissId = currentNearMissId;
          lastWorldAlertId = currentWorldAlertId;
          lastCrystalFlashAt = stats.crystalFlashAt || 0;
          lastDashFlashAt = stats.dashFlashAt || 0;
          hudSyncTimer = now;
          onUpdateStatsRef.current({ ...stats });
          if (onBossUpdateRef.current) {
            onBossUpdateRef.current(world.boss ? { ...world.boss.state } : null);
          }
        }

        const finalizeGhostRun = () => {
          const cfg = levelConfigRef.current;
          if (cfg.id === 0 || stats.distance < 60) return;
          const compact = ghostRecorderRef.current.buildCompact();
          if (!compact) return;
          const runMode = cfg.id === BOSS_RUSH_LEVEL_ID ? 'boss_rush' : cfg.trackLength >= 50000 ? 'endless' : 'adventure';
          const record: GhostRunRecord = {
            id: `local_${runMode}_${cfg.id}`,
            ownerId: 'local_player',
            displayName: selectedHeroRef.current.name.split('·')[0].trim().slice(0, 20) || 'YOU',
            mode: runMode,
            levelId: runMode === 'endless' ? 0 : runMode === 'boss_rush' ? 999 : cfg.id,
            heroId: selectedHeroRef.current.id,
            heroColorHex: (() => {
              const raw = selectedHeroRef.current.accentColor;
              if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
              if (typeof raw === 'string') {
                const parsed = parseInt(raw.replace('#', ''), 16);
                if (Number.isFinite(parsed)) return parsed;
              }
              return 0x22d3ee;
            })(),
            score: Math.round(stats.score),
            distance: Math.round(stats.distance),
            durationMs: Math.max(500, Math.round(runElapsedSecRef.current * 1000)),
            samplesCompact: compact,
            createdAtMs: Date.now(),
          };
          saveLocalGhostRun(record);
          void uploadGhostRunToCloud(record);
        };

        if (died) {
          runEndedRef.current = true;
          finalizeGhostRun();
          soundManager.setRunSpeedRatio(1.0);
          jitterAccRef.current.lastRunFrameNow = 0;
          if (onJitterUpdateRef.current) {
            onJitterUpdateRef.current(toJitterSnapshot(jitterAccRef.current));
          }
          onUpdateStatsRef.current({ ...stats });
          onGameOverRef.current({ ...stats });
        } else if (bossDefeated) {
          runEndedRef.current = true;
          finalizeGhostRun();
          soundManager.setRunSpeedRatio(1.0);
          jitterAccRef.current.lastRunFrameNow = 0;
          if (onJitterUpdateRef.current) {
            onJitterUpdateRef.current(toJitterSnapshot(jitterAccRef.current));
          }
          onUpdateStatsRef.current({ ...stats });
          onBossDefeatedRef.current({ ...stats });
        } else if (reachedGoal) {
          runEndedRef.current = true;
          finalizeGhostRun();
          soundManager.setRunSpeedRatio(1.0);
          if (isAdventureTrack) {
            const finishSec = Number(runElapsedSecRef.current.toFixed(2));
            const finalSplits = [
              currentRunSplitsRef.current[0] ?? Number((finishSec * 0.25).toFixed(2)),
              currentRunSplitsRef.current[1] ?? Number((finishSec * 0.5).toFixed(2)),
              currentRunSplitsRef.current[2] ?? Number((finishSec * 0.75).toFixed(2)),
              finishSec,
            ];
            const prevFinish = bestSplitsRef.current?.[3];
            const hasPrev = typeof prevFinish === 'number' && Number.isFinite(prevFinish) && prevFinish < 900;
            stats.checkpointSplits = finalSplits;
            stats.lastSplitTime = {
              checkpointIndex: 4,
              checkpointLabel: 'Portal Finish',
              elapsedSec: finishSec,
              deltaSec: hasPrev ? Number((finishSec - prevFinish).toFixed(2)) : null,
              isPersonalBest: !hasPrev || finishSec <= prevFinish,
              id: Math.round(now) + 4,
            };
          }
          jitterAccRef.current.lastRunFrameNow = 0;
          if (onJitterUpdateRef.current) {
            onJitterUpdateRef.current(toJitterSnapshot(jitterAccRef.current));
          }
          onUpdateStatsRef.current({ ...stats });
          onGoalReachedRef.current({ ...stats });
        }

        // Third-Person Dynamic Chase Camera + ScreenShakeUtility offsets
        const targetCamX = THREE.MathUtils.damp(
          world.camera.position.x,
          heroPos.x * 0.45,
          10,
          dt
        );
        const targetCamY = THREE.MathUtils.damp(
          world.camera.position.y,
          heroPos.y + 3.8,
          8,
          dt
        );
        const targetCamZ = THREE.MathUtils.damp(
          world.camera.position.z,
          heroPos.z - 6.8,
          14,
          dt
        );

        const shakeOffset = physics.screenShakeUtil.getOffset();

        // Procedural Camera Sway: subtly tilt camera roll based on lateral velocity & forward speed
        const lateralVel = (heroPos.x - prevHeroXRef.current) / Math.max(0.008, dt);
        prevHeroXRef.current = heroPos.x;
        const speedFactor = THREE.MathUtils.clamp(stats.speed / 16, 0.75, 1.45);
        const targetSwayRoll = THREE.MathUtils.clamp(
          -lateralVel * 0.011 * speedFactor,
          -0.095,
          0.095
        );
        cameraSwayRollRef.current = THREE.MathUtils.damp(
          cameraSwayRollRef.current,
          targetSwayRoll,
          11,
          dt
        );

        world.camera.position.set(
          targetCamX + shakeOffset.x,
          targetCamY + shakeOffset.y,
          targetCamZ
        );

        const safeFov = Number.isFinite(settingsRef.current.cameraFOV)
          ? THREE.MathUtils.clamp(settingsRef.current.cameraFOV, 50, 90)
          : 65;
        const targetFOV =
          stats.isDashing || stats.feverTimer > 0
            ? 82
            : stats.isGrinding || stats.isGliding
            ? Math.max(safeFov, 74)
            : safeFov;
        const nextFov = THREE.MathUtils.damp(world.camera.fov, targetFOV, 12, dt);
        if (Math.abs(nextFov - world.camera.fov) > 0.015) {
          world.camera.fov = nextFov;
          world.camera.updateProjectionMatrix();
        }

        world.camera.lookAt(heroPos.x, heroPos.y + 1.5, heroPos.z + 5.0);
        world.camera.rotation.z += cameraSwayRollRef.current + shakeOffset.roll;
      } else if (currentGameState === 'countdown' || currentGameState === 'ready') {
        jitterAccRef.current.lastRunFrameNow = 0;
        hero.update(dt, 0, true);
        world.update(dt, heroPos.z);
        prevHeroXRef.current = heroPos.x;
        cameraSwayRollRef.current = THREE.MathUtils.damp(cameraSwayRollRef.current, 0, 12, dt);

        world.camera.position.x = THREE.MathUtils.damp(world.camera.position.x, 0, 10, dt);
        world.camera.position.y = THREE.MathUtils.damp(world.camera.position.y, 3.8, 10, dt);
        world.camera.position.z = THREE.MathUtils.damp(world.camera.position.z, -6.8, 10, dt);
        world.camera.lookAt(0, 1.5, 5.0);
      } else {
        jitterAccRef.current.lastRunFrameNow = 0;
        // Showcase angle on menu/modals: keep hero & sky bridge cleanly visible on the right/center
        const sway = Math.sin(now * 0.0005) * 1.4;
        world.camera.position.set(heroPos.x - 2.2 + sway * 0.5, heroPos.y + 2.3, heroPos.z + 5.6);
        world.camera.lookAt(heroPos.x - 1.1, heroPos.y + 1.25, heroPos.z + 0.5);
        hero.update(dt, 6.5, true);
        world.update(dt, heroPos.z);
      }

      // Render with Post-Processing Bloom during Rift Dash when GPU & quality permit
      world.renderFrame(
        currentGameState === 'running' && liveStatsRef.current.isDashing,
        dt
      );
      } catch (err) {
        if (!hasLoggedLoopError) {
          hasLoggedLoopError = true;
          console.error('Game loop frame error recovered:', err);
        }
      }

      if (!isDisposed) {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      if (frameId) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      }
      hero.dispose();
      world.dispose();
      if (mountRef.current && canvas.parentNode === mountRef.current) {
        mountRef.current.removeChild(canvas);
      }
    };
  }, []);

  // Unconditional, clean run reset on session ID or level change
  useEffect(() => {
    runEndedRef.current = false;
    prevHeroXRef.current = 0;
    cameraSwayRollRef.current = 0;
    runElapsedSecRef.current = 0;
    currentRunSplitsRef.current = [];
    nextCheckpointIdxRef.current = 0;
    ghostRecorderRef.current.reset();
    activeGhostRef.current = null;
    activeGhostSamplesRef.current = [];
    soundManager.setRunSpeedRatio(1.0);
    liveStatsRef.current = { ...initialStats };
    jitterAccRef.current = createEmptyJitterAcc();
    if (onJitterUpdateRef.current) {
      onJitterUpdateRef.current(toJitterSnapshot(jitterAccRef.current));
    }

    if (levelConfig.id !== 0) {
      const runMode =
        levelConfig.id === BOSS_RUSH_LEVEL_ID
          ? 'boss_rush'
          : levelConfig.trackLength >= 50000
          ? 'endless'
          : 'adventure';
      let cancelled = false;
      fetchTopGhostForRun(runMode, levelConfig.id)
        .then((ghost) => {
          if (cancelled || !ghost) return;
          activeGhostRef.current = ghost;
          activeGhostSamplesRef.current = decodeGhostSamples(ghost.samplesCompact);
        })
        .catch(() => {
          // Graceful fallback with no ghost
        });
      // Update world/camera immediately below; cleanup returned at end
      if (worldRef.current && physicsRef.current && heroRef.current) {
        physicsRef.current.reset(heroRef.current.group.position);
        worldRef.current.setDifficultyMode(settingsRef.current.difficulty || 'medium');
        worldRef.current.generateLevel(levelConfig, adaptiveDensityRef.current);
        heroRef.current.group.position.set(0, 0.2, 0);
        heroRef.current.group.rotation.set(0, 0, 0);
        heroRef.current.animState = 'idle';

        worldRef.current.camera.position.set(0, 3.8, -6.8);
        worldRef.current.camera.lookAt(0, 1.5, 5.0);

        if (onBossUpdateRef.current) {
          onBossUpdateRef.current(
            worldRef.current.boss ? { ...worldRef.current.boss.state } : null
          );
        }
      }
      return () => {
        cancelled = true;
      };
    }

    if (worldRef.current && physicsRef.current && heroRef.current) {
      physicsRef.current.reset(heroRef.current.group.position);
      worldRef.current.setDifficultyMode(settingsRef.current.difficulty || 'medium');
      worldRef.current.generateLevel(levelConfig, adaptiveDensityRef.current);
      heroRef.current.group.position.set(0, 0.2, 0);
      heroRef.current.group.rotation.set(0, 0, 0);
      heroRef.current.animState = 'idle';

      worldRef.current.camera.position.set(0, 3.8, -6.8);
      worldRef.current.camera.lookAt(0, 1.5, 5.0);

      if (onBossUpdateRef.current) {
        onBossUpdateRef.current(
          worldRef.current.boss ? { ...worldRef.current.boss.state } : null
        );
      }
    }
  }, [runSessionId, levelConfig]);

  // Second Chance Revive on active run
  useEffect(() => {
    if (reviveToken <= 0) return;
    if (worldRef.current && physicsRef.current && heroRef.current) {
      physicsRef.current.revive(heroRef.current, worldRef.current, liveStatsRef.current);
      runEndedRef.current = false;
      onUpdateStatsRef.current({ ...liveStatsRef.current });
    }
  }, [reviveToken]);

  // Update hero character, armor, sword, trail, drone, custom neon colors & aura in real-time
  useEffect(() => {
    if (heroRef.current) {
      heroRef.current.applyHeroCharacter(selectedHero);
      if (selectedArmor.id !== 'armor_azure') {
        heroRef.current.applyArmorCosmetic(selectedArmor);
      }
      if (customNeonColors?.enabled) {
        heroRef.current.applyCustomNeonColors(
          customNeonColors.heroAccentHex,
          customNeonColors.heroGlowHex
        );
      }
    }
  }, [selectedHero, selectedArmor, customNeonColors]);

  useEffect(() => {
    if (worldRef.current) {
      const effectiveTrail = customNeonColors
        ? applyNeonOverrideToTrail(selectedTrail, customNeonColors)
        : selectedTrail;
      worldRef.current.setTrailCosmetic(effectiveTrail);
    }
  }, [selectedTrail, customNeonColors]);

  useEffect(() => {
    if (heroRef.current && selectedDrone) {
      heroRef.current.applyDroneCosmetic(selectedDrone);
    }
    if (physicsRef.current && selectedDrone) {
      physicsRef.current.setDronePerks(selectedDrone.coinPullBonus, selectedDrone.scoreBonusMult);
    }
  }, [selectedDrone]);

  useEffect(() => {
    if (heroRef.current) {
      heroRef.current.applySkyPet(selectedSkyPet, skyPetLevel);
    }
  }, [selectedSkyPet, skyPetLevel]);

  useEffect(() => {
    if (heroRef.current) {
      heroRef.current.applySwordCosmetic(selectedSword);
    }
  }, [selectedSword]);

  useEffect(() => {
    if (heroRef.current) {
      heroRef.current.applyVanityAura(selectedAuraColor);
    }
  }, [selectedAuraColor]);

  // Update graphic quality, particle LOD & screen shake intensity
  useEffect(() => {
    if (worldRef.current) {
      worldRef.current.setQuality(settings.graphicsQuality);
    }
  }, [settings.graphicsQuality]);

  useEffect(() => {
    if (worldRef.current) {
      worldRef.current.setParticleLod(settings.particleLod || 'auto');
    }
  }, [settings.particleLod]);

  useEffect(() => {
    if (physicsRef.current) {
      physicsRef.current.screenShakeUtil.setIntensityMode(
        settings.screenShakeIntensity || 'medium'
      );
    }
  }, [settings.screenShakeIntensity]);

  useEffect(() => {
    worldRef.current?.setDifficultyMode(settings.difficulty || 'medium');
  }, [settings.difficulty]);

  useEffect(() => {
    worldRef.current?.setWorldTheme(worldThemeId);
  }, [worldThemeId]);

  // Dynamic atmosphere / weather manual toggle
  useEffect(() => {
    if (cycleAtmosphereToken <= 0) return;
    worldRef.current?.cycleEndlessAtmosphere();
  }, [cycleAtmosphereToken]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full overflow-hidden select-none bg-slate-950 pointer-events-none"
    />
  );
});

GameCanvas.displayName = 'GameCanvas';
