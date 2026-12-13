/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { DailyMissionsHUD } from './components/DailyMissionsHUD';
import { TouchControls } from './components/TouchControls';
import { MainMenu } from './components/MainMenu';
import { LevelSelectModal } from './components/LevelSelectModal';
import { HeroShopModal } from './components/HeroShopModal';
import { SettingsModal } from './components/SettingsModal';
import { PauseModal } from './components/PauseModal';
import { GameOverModal } from './components/GameOverModal';
import { VictoryModal } from './components/VictoryModal';
import { MilestonesModal } from './components/MilestonesModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { DailyChallengesModal } from './components/DailyChallengesModal';
import { RewardedBonusModal, RewardedBonusType } from './components/RewardedBonusModal';
import { LuckySpinModal, SpinReward } from './components/LuckySpinModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { HudLayoutEditorModal } from './components/HudLayoutEditorModal';
import { soundManager } from './game/audio';
import { vibrationManager } from './game/vibration';
import { admobManager, NativeAdPayload } from './game/admob';
import {
  clearLeaderboardEntries,
  loadLeaderboardEntries,
  loadPlayerCallsign,
  recordRunToLeaderboard,
  savePlayerCallsign,
} from './game/leaderboard';
import {
  applyRunProgressToDaily,
  claimAchievementTierInState,
  claimDailyCheckpointInState,
  claimDailyQuestMilestoneInState,
  claimMissionRewardInState,
  claimStreakMilestoneInState,
  claimWeeklyBountyInState,
  getClaimableDailyCount,
  getPassiveCoinBonusInfo,
  getRewardForLoginStreak,
  getStreakScoreMultiplier,
  rerollDailyQuestInState,
  rerollProceduralMiniMissions,
  selectVanityAuraInState,
  syncDailyStateWithToday,
} from './game/dailyChallenges';
import {
  BOSS_RUSH_LEVEL_ID,
  BOSS_RUSH_LEVEL,
  ENDLESS_LEVEL_ID,
  TOTAL_CAMPAIGN_LEVELS,
  TUTORIAL_LEVEL,
  HERO_CHARACTERS,
  TRAIL_COSMETICS,
  ARMOR_COSMETICS,
  SWORD_COSMETICS,
  VANITY_AURAS,
  getLevelConfig,
} from './game/levels';
import {
  appendJitterRecord,
  appendPerformanceSample,
  computeAdaptiveDifficultyFactor,
  getTotalStarsEarned,
  loadGameSave,
  saveGameSave,
  loadSettings,
  saveSettings,
  GameSaveData,
  PRE_RUN_BOOSTERS,
} from './game/storage';
import {
  GameState,
  GameMode,
  PlayerStats,
  UserSettings,
  HeroCharacterConfig,
  TrailCosmetic,
  ArmorCosmetic,
  SwordCosmetic,
  LevelConfig,
  BossState,
  LeaderboardEntry,
  LiveJitterSnapshot,
  RunJitterRecord,
  PreRunBoosterId,
  CustomHudLayout,
} from './types/game';
import { InputState } from './game/physics';

function createBaseStats(
  maxHp: number,
  magnetUpgradeLevel: number = 1,
  withHeadstart: boolean = false,
  streakScoreMultiplier: number = 1.0,
  armedBoosters: PreRunBoosterId[] = []
): PlayerStats {
  const magnetDur = 8 + Math.max(0, magnetUpgradeLevel - 1) * 2.5;
  const hasShield = withHeadstart || armedBoosters.includes('shield');
  const hasMagnet = withHeadstart || armedBoosters.includes('magnet');
  const hasMultiplier = withHeadstart || armedBoosters.includes('multiplier');
  return {
    maxHealth: maxHp,
    currentHealth: maxHp,
    maxEnergy: 100,
    currentEnergy: 100,
    coins: 0,
    crystals: 0,
    score: 0,
    distance: 0,
    speed: 14.5,
    difficultyTier: 0,
    isInvulnerable: true,
    isDashing: false,
    isSliding: false,
    isAttacking: false,
    canDoubleJump: true,
    grounded: true,
    comboCount: 0,
    comboMultiplier: 1.0,
    comboTimer: 0,
    comboMaxTime: 3.2,
    maxCombo: 0,
    obstaclesCleared: 0,
    slidesCount: 0,
    hasShield,
    magnetTimer: hasMagnet ? Math.max(12, magnetDur) : 0,
    magnetMaxTime: Math.max(hasMagnet ? 12 : 0, magnetDur),
    scoreMultiplierTimer: hasMultiplier ? 12 : 0,
    scoreMultiplierMaxTime: hasMultiplier ? 12 : 10,
    scoreMultiplierValue: hasMultiplier ? 2 : 1,
    streakScoreMultiplier,
    feverTimer: 0,
    feverMaxTime: 6.0,
    avgReactionMs: 420,
    atmosphereLabel: '',
    weatherType: 'clear',
    dynamicWeather: 'Clear Sky',
    lightningFlash: false,
    tutorialStep: 1,
    tutorialTotalSteps: 5,
    tutorialHint: '',
    tutorialCompleted: false,
    bossesDefeated: 0,
  };
}

function createEmptyInput(): InputState {
  return {
    moveX: 0,
    moveZ: 0,
    pendingLaneDelta: 0,
    jump: false,
    jumpPressed: false,
    slide: false,
    slidePressed: false,
    dash: false,
    dashPressed: false,
    attack: false,
    attackPressed: false,
  };
}

export default function App() {
  // Load persistent storage safely
  const [saveData, setSaveData] = useState<GameSaveData>(() => loadGameSave());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());

  // Finite State Machine
  const [gameState, setGameState] = useState<GameState>('menu');
  const [gameMode, setGameMode] = useState<GameMode>('adventure');
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [fps, setFps] = useState<number>(60);
  const [liveJitter, setLiveJitter] = useState<LiveJitterSnapshot | null>(null);
  const liveJitterRef = useRef<LiveJitterSnapshot | null>(null);
  const [bossState, setBossState] = useState<BossState | null>(null);

  const handleJitterUpdate = useCallback((snapshot: LiveJitterSnapshot) => {
    liveJitterRef.current = snapshot;
    setLiveJitter(snapshot);
  }, []);

  // Remember where Settings / HUD Editor were opened from
  const settingsReturnStateRef = useRef<'menu' | 'paused'>('menu');
  const hudEditorReturnStateRef = useRef<'settings' | 'paused'>('settings');
  const [armedBoosters, setArmedBoosters] = useState<PreRunBoosterId[]>([]);

  // Authoritative run session counter (forces 100% clean level & physics reset on every run)
  const [runSessionId, setRunSessionId] = useState<number>(1);
  const [reviveToken, setReviveToken] = useState<number>(0);
  const [cycleAtmosphereToken, setCycleAtmosphereToken] = useState<number>(0);
  const [reviveUsedForRun, setReviveUsedForRun] = useState<boolean>(false);
  const [doubleCoinsClaimed, setDoubleCoinsClaimed] = useState<boolean>(false);
  const [rewardModalType, setRewardModalType] = useState<RewardedBonusType | null>(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboardEntries(loadGameSave())
  );
  const [playerCallsign, setPlayerCallsign] = useState<string>(() => loadPlayerCallsign());
  const [runRecordNotice, setRunRecordNotice] = useState<{
    isNewHighScore: boolean;
    isNewBestDistance: boolean;
  }>({ isNewHighScore: false, isNewBestDistance: false });
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const countdownTimerRef = useRef<number | null>(null);

  // Tracks what has already been banked in the current run so reviving never double-credits
  const runBankedRef = useRef({
    coins: 0,
    crystals: 0,
    distance: 0,
    obstaclesCleared: 0,
    slidesCount: 0,
    jumpsCount: 0,
    dashesCount: 0,
    countedRun: false,
  });

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  // Current active Level Configuration
  const currentLevelConfig = useMemo<LevelConfig>(() => {
    if (gameMode === 'tutorial') {
      return TUTORIAL_LEVEL;
    }
    if (gameMode === 'boss_rush') {
      return BOSS_RUSH_LEVEL;
    }
    if (gameMode === 'endless') {
      return {
        id: ENDLESS_LEVEL_ID,
        name: 'Endless Sky Void',
        subtitle: 'Infinite Procedural Run',
        description:
          'Accelerate across infinite floating sky islands with dynamic 500m speed escalations and endless crystal runs.',
        trackLength: 999999,
        crystalTarget: 100,
        parTime: 999,
        theme: 'broken_island',
        skyColors: {
          top: '#1e1b4b',
          bottom: '#6366f1',
          fog: '#c7d2fe',
          sun: '#fde047',
        },
        features: ['Infinite Track', '500m Speed Scaling', 'Endless Crystals'],
      };
    }
    return getLevelConfig(currentLevelId);
  }, [currentLevelId, gameMode]);

  // Daily Challenges & Login Streak derived state
  const syncedDailyState = useMemo(
    () => syncDailyStateWithToday(saveData.dailyChallenges),
    [saveData.dailyChallenges]
  );
  const dailyClaimableCount = useMemo(
    () => getClaimableDailyCount(syncedDailyState),
    [syncedDailyState]
  );
  const streakScoreMultiplier = useMemo(
    () => getStreakScoreMultiplier(syncedDailyState.loginStreak),
    [syncedDailyState.loginStreak]
  );
  const adaptiveDensityFactor = useMemo(
    () => computeAdaptiveDifficultyFactor(saveData.recentPerformance),
    [saveData.recentPerformance]
  );
  const selectedAuraColor = useMemo(() => {
    if (!syncedDailyState.selectedAuraId) return undefined;
    return VANITY_AURAS.find((a) => a.id === syncedDailyState.selectedAuraId)?.color;
  }, [syncedDailyState.selectedAuraId]);

  const freeSpinAvailable = saveData.lastFreeSpinDateKey !== syncedDailyState.currentDateKey;
  const spinAvailableCount = (freeSpinAvailable ? 1 : 0) + (saveData.bonusSpinsAvailable || 0);

  // Selected Pro Max Hero & Particle Trail
  const selectedHero = useMemo<HeroCharacterConfig>(() => {
    return HERO_CHARACTERS.find((h) => h.id === saveData.selectedHeroId) || HERO_CHARACTERS[0];
  }, [saveData.selectedHeroId]);

  const selectedTrail = useMemo<TrailCosmetic>(() => {
    return TRAIL_COSMETICS.find((t) => t.id === saveData.selectedTrailId) || TRAIL_COSMETICS[0];
  }, [saveData.selectedTrailId]);

  // Player Stats derived with Upgrades + Hero Perks
  const magnetUpgradeLevel = saveData.upgrades.upgrade_magnet || 1;
  const maxHp = 100 + ((saveData.upgrades.upgrade_health || 1) - 1) * 25;
  const magnetRadius = 6.5 + (magnetUpgradeLevel - 1) * 1.5;
  const energyRegenRate =
    18 * (1 + ((saveData.upgrades.upgrade_energy || 1) - 1) * 0.25) * selectedHero.dashRegenBonus;

  const [runInitialStats, setRunInitialStats] = useState<PlayerStats>(() =>
    createBaseStats(maxHp, magnetUpgradeLevel, false, streakScoreMultiplier)
  );
  const [playerStats, setPlayerStats] = useState<PlayerStats>(() =>
    createBaseStats(maxHp, magnetUpgradeLevel, false, streakScoreMultiplier)
  );

  // Selected hero cosmetics
  const selectedArmor = useMemo<ArmorCosmetic>(() => {
    return (
      ARMOR_COSMETICS.find((a) => a.id === saveData.selectedArmorId) || ARMOR_COSMETICS[0]
    );
  }, [saveData.selectedArmorId]);

  const selectedSword = useMemo<SwordCosmetic>(() => {
    return (
      SWORD_COSMETICS.find((s) => s.id === saveData.selectedSwordId) || SWORD_COSMETICS[0]
    );
  }, [saveData.selectedSwordId]);

  // Unified Input State ref
  const inputStateRef = useRef<InputState>(createEmptyInput());

  // Audio & Haptic Vibration settings sync (including 8D Spatial Audio & Equalizer)
  useEffect(() => {
    soundManager.setMute(settings.isMuted);
    soundManager.setBgmVolume(settings.bgmVolume);
    soundManager.setSfxVolume(settings.sfxVolume);
    soundManager.setSpatial8DAudio(settings.spatial8dAudio !== false);
    soundManager.setEqualizerSettings(settings.audioEqualizer);
    vibrationManager.setEnabled(settings.vibrationEnabled);
    vibrationManager.setIntensity(settings.hapticIntensity || 'medium');
  }, [settings]);

  // Background Music & AdMob Banner Visibility Control (strictly hidden during active gameplay)
  useEffect(() => {
    if (gameState === 'running' || gameState === 'menu' || gameState === 'countdown') {
      soundManager.startMusic();
    } else {
      soundManager.stopMusic();
    }
    const hideBanner =
      gameState === 'running' || gameState === 'countdown' || gameState === 'hud_editor';
    admobManager.setBannerVisible(!hideBanner);
  }, [gameState]);

  // Cleanup countdown timer on unmount
  useEffect(() => {
    return () => clearCountdown();
  }, [clearCountdown]);

  // Elapsed Timer during run
  useEffect(() => {
    let interval: number | undefined;
    if (gameState === 'running') {
      interval = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [gameState]);

  // Clean, Authoritative Start / Restart Handler
  const startNewRun = useCallback(
    (mode: GameMode = 'adventure', levelId?: number, withHeadstart: boolean = false) => {
      clearCountdown();
      vibrationManager.cancel();

      if (levelId !== undefined) {
        setCurrentLevelId(levelId);
      }
      setGameMode(mode);
      setElapsedSeconds(0);
      setBossState(null);
      setReviveUsedForRun(false);
      setDoubleCoinsClaimed(false);
      setRewardModalType(null);
      setRunRecordNotice({ isNewHighScore: false, isNewBestDistance: false });
      runBankedRef.current = {
        coins: 0,
        crystals: 0,
        distance: 0,
        obstaclesCleared: 0,
        slidesCount: 0,
        jumpsCount: 0,
        dashesCount: 0,
        countedRun: false,
      };

      // Deduct coin cost for any armed pre-run boosters (tutorial never consumes paid boosters)
      let effectiveBoosters: PreRunBoosterId[] = [];
      if (mode !== 'tutorial' && !withHeadstart && armedBoosters.length > 0) {
        const boosterCost = PRE_RUN_BOOSTERS.filter((b) => armedBoosters.includes(b.id)).reduce(
          (sum, b) => sum + b.costCoins,
          0
        );
        if (boosterCost > 0 && saveData.coins >= boosterCost) {
          effectiveBoosters = [...armedBoosters];
          setSaveData((prev) => {
            const next: GameSaveData = {
              ...prev,
              coins: Math.max(0, prev.coins - boosterCost),
            };
            saveGameSave(next);
            return next;
          });
        }
        setArmedBoosters([]);
      }

      const currentMaxHp = 100 + ((saveData.upgrades.upgrade_health || 1) - 1) * 25;
      const currentMagnetLvl = saveData.upgrades.upgrade_magnet || 1;
      const freshStats = createBaseStats(
        currentMaxHp,
        currentMagnetLvl,
        withHeadstart,
        streakScoreMultiplier,
        effectiveBoosters
      );
      setRunInitialStats(freshStats);
      setPlayerStats(freshStats);

      inputStateRef.current = createEmptyInput();
      setRunSessionId((prev) => prev + 1);

      setCountdownValue(3);
      setGameState('countdown');
      soundManager.playCountdownBeep(false);

      countdownTimerRef.current = window.setTimeout(() => {
        setCountdownValue(2);
        soundManager.playCountdownBeep(false);

        countdownTimerRef.current = window.setTimeout(() => {
          setCountdownValue(1);
          soundManager.playCountdownBeep(false);

          countdownTimerRef.current = window.setTimeout(() => {
            setCountdownValue(0); // "GO!"
            soundManager.playCountdownBeep(true);
            setGameState('running');
            setPlayerStats((prev) => ({ ...prev, isInvulnerable: false }));
            countdownTimerRef.current = null;
          }, 550);
        }, 550);
      }, 550);
    },
    [armedBoosters, clearCountdown, saveData.coins, saveData.upgrades, streakScoreMultiplier]
  );

  const handleToggleBooster = useCallback(
    (boosterId: PreRunBoosterId) => {
      setArmedBoosters((prev) => {
        if (prev.includes(boosterId)) {
          return prev.filter((id) => id !== boosterId);
        }
        const nextList = [...prev, boosterId];
        const totalCost = PRE_RUN_BOOSTERS.filter((b) => nextList.includes(b.id)).reduce(
          (sum, b) => sum + b.costCoins,
          0
        );
        if (totalCost > saveData.coins) return prev;
        return nextList;
      });
      soundManager.playLaneShift();
      vibrationManager.vibrateCoinPickup();
    },
    [saveData.coins]
  );

  const handleNativeFallbackAction = useCallback(
    (action?: NativeAdPayload['fallbackAction']) => {
      if (action === 'lucky_spin') {
        setGameState('lucky_spin');
      } else if (action === 'shop') {
        setGameState('shop');
      } else if (action === 'free_crystals') {
        setRewardModalType('free_crystals');
      } else {
        setRewardModalType('free_coins');
      }
    },
    []
  );

  const handlePause = useCallback(() => {
    clearCountdown();
    vibrationManager.cancel();
    inputStateRef.current = createEmptyInput();
    setGameState('paused');
  }, [clearCountdown]);

  const handleReturnHome = useCallback(() => {
    clearCountdown();
    vibrationManager.cancel();
    inputStateRef.current = createEmptyInput();
    setBossState(null);
    setGameState('menu');
  }, [clearCountdown]);

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const isFormOrButtonFocused = Boolean(
        activeEl &&
          (activeEl.tagName === 'INPUT' ||
            activeEl.tagName === 'TEXTAREA' ||
            activeEl.tagName === 'SELECT' ||
            activeEl.tagName === 'BUTTON' ||
            activeEl.tagName === 'A' ||
            activeEl.getAttribute('role') === 'button' ||
            activeEl.getAttribute('role') === 'switch')
      );

      if (
        (gameState === 'running' || gameState === 'countdown') &&
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
      ) {
        e.preventDefault();
      }

      if (e.code === 'Escape') {
        if (gameState === 'running') {
          handlePause();
        } else if (gameState === 'paused') {
          setGameState('running');
        } else if (gameState === 'hud_editor') {
          setGameState(hudEditorReturnStateRef.current);
        }
        return;
      }

      if ((e.code === 'Enter' || e.code === 'Space') && gameState === 'menu') {
        if (isFormOrButtonFocused) return;
        e.preventDefault();
        startNewRun('adventure', saveData.highestUnlockedLevel || 1);
        return;
      }

      if (gameState !== 'running') return;

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        if (!e.repeat) {
          inputStateRef.current.pendingLaneDelta -= 1;
          inputStateRef.current.moveX = -1;
        }
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        if (!e.repeat) {
          inputStateRef.current.pendingLaneDelta += 1;
          inputStateRef.current.moveX = 1;
        }
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
        inputStateRef.current.jump = true;
        if (!e.repeat) inputStateRef.current.jumpPressed = true;
      } else if (
        e.code === 'KeyS' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyC' ||
        e.code === 'ControlLeft'
      ) {
        inputStateRef.current.slide = true;
        if (!e.repeat) inputStateRef.current.slidePressed = true;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputStateRef.current.dash = true;
        if (!e.repeat) inputStateRef.current.dashPressed = true;
      } else if (e.code === 'KeyJ' || e.code === 'KeyF' || e.code === 'KeyE') {
        inputStateRef.current.attack = true;
        if (!e.repeat) inputStateRef.current.attackPressed = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        if (inputStateRef.current.moveX < 0) inputStateRef.current.moveX = 0;
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        if (inputStateRef.current.moveX > 0) inputStateRef.current.moveX = 0;
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
        inputStateRef.current.jump = false;
      } else if (
        e.code === 'KeyS' ||
        e.code === 'ArrowDown' ||
        e.code === 'KeyC' ||
        e.code === 'ControlLeft'
      ) {
        inputStateRef.current.slide = false;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        inputStateRef.current.dash = false;
      } else if (e.code === 'KeyJ' || e.code === 'KeyF' || e.code === 'KeyE') {
        inputStateRef.current.attack = false;
      }
    };

    const handleBlur = () => {
      inputStateRef.current = createEmptyInput();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [gameState, startNewRun, handlePause, saveData.highestUnlockedLevel]);

  // Save Settings updater
  const updateSettings = useCallback((updater: (prev: UserSettings) => UserSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      saveSettings(next);
      return next;
    });
  }, []);

  // Game Over Handler
  const handleGameOver = useCallback(
    (finalStats: PlayerStats) => {
      setPlayerStats(finalStats);
      soundManager.playDefeat();
      setGameState('gameover');
      admobManager.recordRunEndedAndMaybeShowInterstitial(gameMode === 'tutorial');

      const deltaCoins = Math.max(0, finalStats.coins - runBankedRef.current.coins);
      const deltaCrystals = Math.max(0, finalStats.crystals - runBankedRef.current.crystals);
      const deltaDistance = Math.max(0, finalStats.distance - runBankedRef.current.distance);
      const deltaObstacles = Math.max(
        0,
        finalStats.obstaclesCleared - runBankedRef.current.obstaclesCleared
      );
      const deltaSlides = Math.max(
        0,
        (finalStats.slidesCount || 0) - runBankedRef.current.slidesCount
      );
      const deltaJumps = Math.max(
        0,
        (finalStats.jumpsCount || 0) - runBankedRef.current.jumpsCount
      );
      const deltaDashes = Math.max(
        0,
        (finalStats.dashesCount || 0) - runBankedRef.current.dashesCount
      );
      const runIncrement = runBankedRef.current.countedRun ? 0 : 1;

      runBankedRef.current = {
        coins: finalStats.coins,
        crystals: finalStats.crystals,
        distance: finalStats.distance,
        obstaclesCleared: finalStats.obstaclesCleared,
        slidesCount: finalStats.slidesCount || 0,
        jumpsCount: finalStats.jumpsCount || 0,
        dashesCount: finalStats.dashesCount || 0,
        countedRun: true,
      };

      const deltaStats: PlayerStats = {
        ...finalStats,
        coins: deltaCoins,
        crystals: deltaCrystals,
        distance: deltaDistance,
        obstaclesCleared: deltaObstacles,
        slidesCount: deltaSlides,
        jumpsCount: deltaJumps,
        dashesCount: deltaDashes,
      };

      setSaveData((prev) => {
        const nextPerf =
          gameMode === 'tutorial'
            ? prev.recentPerformance
            : appendPerformanceSample(prev.recentPerformance, {
                comboMultiplier: finalStats.comboMultiplier,
                avgReactionMs: finalStats.avgReactionMs || 420,
                recordedAt: new Date().toISOString(),
              });

        const snap = liveJitterRef.current;
        const nextJitterHistory =
          snap && snap.totalFrames >= 10
            ? appendJitterRecord(prev.jitterHistory, {
                id: `run_${Date.now()}`,
                recordedAt: new Date().toISOString(),
                mode: gameMode,
                graphicsQuality: settings.graphicsQuality,
                totalFrames: snap.totalFrames,
                jitterFrames: snap.jitterFrames,
                jitterFrequencyPct: snap.jitterFrequencyPct,
                avgFrameMs: snap.avgFrameMs,
                maxFrameMs: snap.maxFrameMs,
                optimalFrames: snap.optimalFrames,
                fairFrames: snap.fairFrames,
                moderateJitterFrames: snap.moderateJitterFrames,
                heavyStallFrames: snap.heavyStallFrames,
                hardwareCores:
                  typeof navigator !== 'undefined' &&
                  Number.isFinite(navigator.hardwareConcurrency)
                    ? navigator.hardwareConcurrency
                    : 4,
                devicePixelRatio:
                  typeof window !== 'undefined'
                    ? Number((window.devicePixelRatio || 1).toFixed(2))
                    : 1,
              })
            : prev.jitterHistory;

        const totalStarsEarned = getTotalStarsEarned(prev.levelProgress);

        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + deltaCoins,
          crystals: prev.crystals + deltaCrystals,
          dailyChallenges: applyRunProgressToDaily(
            prev.dailyChallenges,
            deltaStats,
            finalStats,
            totalStarsEarned
          ),
          endlessHighScore:
            gameMode === 'endless'
              ? Math.max(prev.endlessHighScore, finalStats.score)
              : prev.endlessHighScore,
          endlessBestDistance:
            gameMode === 'endless'
              ? Math.max(prev.endlessBestDistance, finalStats.distance)
              : prev.endlessBestDistance,
          bossRushHighScore:
            gameMode === 'boss_rush'
              ? Math.max(prev.bossRushHighScore || 0, finalStats.score)
              : prev.bossRushHighScore || 0,
          bossRushBestCount:
            gameMode === 'boss_rush'
              ? Math.max(prev.bossRushBestCount || 0, finalStats.bossesDefeated || 0)
              : prev.bossRushBestCount || 0,
          totalRuns: prev.totalRuns + runIncrement,
          totalCrystalsCollected: prev.totalCrystalsCollected + deltaCrystals,
          recentPerformance: nextPerf,
          jitterHistory: nextJitterHistory,
        };
        saveGameSave(next);

        if (gameMode !== 'tutorial') {
          const lbRes = recordRunToLeaderboard(
            {
              mode: gameMode,
              levelId: currentLevelConfig.id,
              levelName: currentLevelConfig.name,
              score: finalStats.score,
              distance: finalStats.distance,
              crystals: finalStats.crystals,
              maxCombo: finalStats.maxCombo,
              armorId: prev.selectedArmorId,
            },
            next
          );
          setLeaderboardEntries(lbRes.entries);
          setRunRecordNotice({
            isNewHighScore: lbRes.isNewHighScore,
            isNewBestDistance: lbRes.isNewBestDistance,
          });
        }

        return next;
      });
    },
    [currentLevelConfig.id, currentLevelConfig.name, gameMode, settings.graphicsQuality]
  );

  // Goal Reached Handler (Victory / Tutorial completion)
  const handleGoalReached = useCallback(
    (finalStats: PlayerStats) => {
      setPlayerStats(finalStats);
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
      setGameState('victory');
      admobManager.recordRunEndedAndMaybeShowInterstitial(gameMode === 'tutorial');

      const deltaCoins = Math.max(0, finalStats.coins - runBankedRef.current.coins);
      const deltaCrystals = Math.max(0, finalStats.crystals - runBankedRef.current.crystals);
      const deltaDistance = Math.max(0, finalStats.distance - runBankedRef.current.distance);
      const deltaObstacles = Math.max(
        0,
        finalStats.obstaclesCleared - runBankedRef.current.obstaclesCleared
      );
      const deltaSlides = Math.max(
        0,
        (finalStats.slidesCount || 0) - runBankedRef.current.slidesCount
      );
      const deltaJumps = Math.max(
        0,
        (finalStats.jumpsCount || 0) - runBankedRef.current.jumpsCount
      );
      const deltaDashes = Math.max(
        0,
        (finalStats.dashesCount || 0) - runBankedRef.current.dashesCount
      );
      const runIncrement = runBankedRef.current.countedRun ? 0 : 1;

      runBankedRef.current = {
        coins: finalStats.coins,
        crystals: finalStats.crystals,
        distance: finalStats.distance,
        obstaclesCleared: finalStats.obstaclesCleared,
        slidesCount: finalStats.slidesCount || 0,
        jumpsCount: finalStats.jumpsCount || 0,
        dashesCount: finalStats.dashesCount || 0,
        countedRun: true,
      };

      const deltaStats: PlayerStats = {
        ...finalStats,
        coins: deltaCoins,
        crystals: deltaCrystals,
        distance: deltaDistance,
        obstaclesCleared: deltaObstacles,
        slidesCount: deltaSlides,
        jumpsCount: deltaJumps,
        dashesCount: deltaDashes,
      };

      let stars = 1;
      if (finalStats.crystals >= Math.floor(currentLevelConfig.crystalTarget * 0.6)) stars = 2;
      if (
        finalStats.crystals >= currentLevelConfig.crystalTarget &&
        elapsedSeconds <= currentLevelConfig.parTime * 1.3
      ) {
        stars = 3;
      }

      const tutorialRewardCoins = gameMode === 'tutorial' ? 50 : 0;
      const tutorialRewardCrystals = gameMode === 'tutorial' ? 5 : 0;

      setSaveData((prev) => {
        let updatedProgress = prev.levelProgress;
        let nextHighestUnlocked = prev.highestUnlockedLevel || 1;

        if (gameMode !== 'tutorial') {
          const existingIdx = prev.levelProgress.findIndex((lvl) => lvl.levelId === currentLevelId);
          const existing = existingIdx >= 0 ? prev.levelProgress[existingIdx] : undefined;
          const mergedEntry = {
            levelId: currentLevelId,
            unlocked: true,
            completed: true,
            highScore: Math.max(existing?.highScore || 0, finalStats.score),
            bestTime: Math.min(existing?.bestTime ?? 999, elapsedSeconds),
            crystalsCollected: Math.max(existing?.crystalsCollected || 0, finalStats.crystals),
            stars: Math.max(existing?.stars || 0, stars),
          };
          updatedProgress =
            existingIdx >= 0
              ? prev.levelProgress.map((lvl, idx) => (idx === existingIdx ? mergedEntry : lvl))
              : [...prev.levelProgress, mergedEntry];
          nextHighestUnlocked = Math.min(
            TOTAL_CAMPAIGN_LEVELS,
            Math.max(nextHighestUnlocked, currentLevelId + 1)
          );
        }

        const nextPerf =
          gameMode === 'tutorial'
            ? prev.recentPerformance
            : appendPerformanceSample(prev.recentPerformance, {
                comboMultiplier: finalStats.comboMultiplier,
                avgReactionMs: finalStats.avgReactionMs || 420,
                recordedAt: new Date().toISOString(),
              });

        const snap = liveJitterRef.current;
        const nextJitterHistory: RunJitterRecord[] | undefined =
          snap && snap.totalFrames >= 10
            ? appendJitterRecord(prev.jitterHistory, {
                id: `run_${Date.now()}`,
                recordedAt: new Date().toISOString(),
                mode: gameMode,
                graphicsQuality: settings.graphicsQuality,
                totalFrames: snap.totalFrames,
                jitterFrames: snap.jitterFrames,
                jitterFrequencyPct: snap.jitterFrequencyPct,
                avgFrameMs: snap.avgFrameMs,
                maxFrameMs: snap.maxFrameMs,
                optimalFrames: snap.optimalFrames,
                fairFrames: snap.fairFrames,
                moderateJitterFrames: snap.moderateJitterFrames,
                heavyStallFrames: snap.heavyStallFrames,
                hardwareCores:
                  typeof navigator !== 'undefined' &&
                  Number.isFinite(navigator.hardwareConcurrency)
                    ? navigator.hardwareConcurrency
                    : 4,
                devicePixelRatio:
                  typeof window !== 'undefined'
                    ? Number((window.devicePixelRatio || 1).toFixed(2))
                    : 1,
              })
            : prev.jitterHistory;

        const totalStarsEarned = getTotalStarsEarned(updatedProgress);

        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + deltaCoins + tutorialRewardCoins,
          crystals: prev.crystals + deltaCrystals + tutorialRewardCrystals,
          highestUnlockedLevel: nextHighestUnlocked,
          levelProgress: updatedProgress,
          dailyChallenges: applyRunProgressToDaily(
            prev.dailyChallenges,
            deltaStats,
            finalStats,
            totalStarsEarned
          ),
          totalRuns: prev.totalRuns + runIncrement,
          totalCrystalsCollected:
            prev.totalCrystalsCollected + deltaCrystals + tutorialRewardCrystals,
          recentPerformance: nextPerf,
          jitterHistory: nextJitterHistory,
          tutorialCompleted: prev.tutorialCompleted || gameMode === 'tutorial',
        };
        saveGameSave(next);

        if (gameMode !== 'tutorial') {
          const lbRes = recordRunToLeaderboard(
            {
              mode: gameMode,
              levelId: currentLevelConfig.id,
              levelName: currentLevelConfig.name,
              score: finalStats.score,
              distance: finalStats.distance,
              crystals: finalStats.crystals,
              maxCombo: finalStats.maxCombo,
              armorId: prev.selectedArmorId,
            },
            next
          );
          setLeaderboardEntries(lbRes.entries);
          setRunRecordNotice({
            isNewHighScore: lbRes.isNewHighScore,
            isNewBestDistance: lbRes.isNewBestDistance,
          });
        }

        return next;
      });
    },
    [
      currentLevelConfig.crystalTarget,
      currentLevelConfig.id,
      currentLevelConfig.name,
      currentLevelConfig.parTime,
      currentLevelId,
      elapsedSeconds,
      gameMode,
      settings.graphicsQuality,
    ]
  );

  const handleBossDefeated = useCallback(
    (finalStats: PlayerStats) => {
      handleGoalReached(finalStats);
    },
    [handleGoalReached]
  );

  const handleRewardModalComplete = useCallback(() => {
    const activeType = rewardModalType;
    setRewardModalType(null);
    if (!activeType) return;

    if (activeType === 'revive') {
      setReviveUsedForRun(true);
      inputStateRef.current = createEmptyInput();
      setReviveToken((prev) => prev + 1);
      setGameState('running');
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'double_coins') {
      if (!doubleCoinsClaimed && playerStats.coins > 0) {
        const bonusCoins = playerStats.coins;
        setDoubleCoinsClaimed(true);
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            coins: prev.coins + bonusCoins,
            adsWatched: (prev.adsWatched || 0) + 1,
          };
          saveGameSave(next);
          return next;
        });
        soundManager.playCrystal();
        vibrationManager.vibrateVictory();
      }
    } else if (activeType === 'free_coins') {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + 120,
          adsWatched: (prev.adsWatched || 0) + 1,
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playCoin();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'free_crystals') {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          crystals: prev.crystals + 15,
          totalCrystalsCollected: prev.totalCrystalsCollected + 15,
          adsWatched: (prev.adsWatched || 0) + 1,
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateCrystalPickup();
    } else if (activeType === 'headstart') {
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      startNewRun('adventure', currentLevelId === 0 ? 1 : currentLevelId, true);
    } else if (activeType === 'extra_spin') {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + 1,
          adsWatched: (prev.adsWatched || 0) + 1,
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateCrystalPickup();
    } else if (activeType === 'mystery_crate') {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + 250,
          crystals: prev.crystals + 25,
          totalCrystalsCollected: prev.totalCrystalsCollected + 25,
          bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + 1,
          adsWatched: (prev.adsWatched || 0) + 1,
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    }
  }, [currentLevelId, doubleCoinsClaimed, playerStats.coins, rewardModalType, startNewRun]);

  const handleSpinWin = useCallback(
    (reward: SpinReward, usedFreeSpin: boolean) => {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          coins: reward.type === 'coins' ? prev.coins + reward.amount : prev.coins,
          crystals: reward.type === 'crystals' ? prev.crystals + reward.amount : prev.crystals,
          totalCrystalsCollected:
            reward.type === 'crystals'
              ? prev.totalCrystalsCollected + reward.amount
              : prev.totalCrystalsCollected,
          lastFreeSpinDateKey: usedFreeSpin
            ? syncedDailyState.currentDateKey
            : prev.lastFreeSpinDateKey,
          bonusSpinsAvailable: usedFreeSpin
            ? prev.bonusSpinsAvailable || 0
            : Math.max(0, (prev.bonusSpinsAvailable || 0) - 1),
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    },
    [syncedDailyState.currentDateKey]
  );

  const handleClaimDailyBonus = useCallback(() => {
    setSaveData((prev) => {
      const synced = syncDailyStateWithToday(prev.dailyChallenges);
      if (synced.dailyBonusClaimed) return prev;
      const reward = getRewardForLoginStreak(synced.loginStreak);
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + reward.coins,
        crystals: prev.crystals + reward.crystals,
        dailyChallenges: {
          ...synced,
          dailyBonusClaimed: true,
        },
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCrystal();
    vibrationManager.vibrateVictory();
  }, []);

  const handleClaimDailyCheckpoint = useCallback(() => {
    setSaveData((prev) => {
      const result = claimDailyCheckpointInState(prev.dailyChallenges);
      if (!result) return prev;
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playVictory();
    vibrationManager.vibrateVictory();
  }, []);

  const handleClaimChallengeReward = useCallback((challengeId: string) => {
    setSaveData((prev) => {
      const result = claimMissionRewardInState(prev.dailyChallenges, challengeId);
      if (!result) return prev;
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCrystal();
    vibrationManager.vibrateCrystalPickup();
  }, []);

  const handleClaimWeeklyBounty = useCallback((bountyId: string) => {
    setSaveData((prev) => {
      const result = claimWeeklyBountyInState(prev.dailyChallenges, bountyId);
      if (!result) return prev;
      const unlockedArmors = prev.unlockedArmors.includes(result.rewardArmorId)
        ? prev.unlockedArmors
        : [...prev.unlockedArmors, result.rewardArmorId];
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        unlockedArmors,
        selectedArmorId: result.rewardArmorId,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playVictory();
    vibrationManager.vibrateVictory();
  }, []);

  const handleSelectVanityAura = useCallback((auraId: string | undefined) => {
    setSaveData((prev) => {
      const next: GameSaveData = {
        ...prev,
        dailyChallenges: selectVanityAuraInState(prev.dailyChallenges, auraId),
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playLaneShift();
    vibrationManager.vibrateCoinPickup();
  }, []);

  const handleRefreshMiniMissions = useCallback(() => {
    setSaveData((prev) => {
      const next: GameSaveData = {
        ...prev,
        dailyChallenges: rerollProceduralMiniMissions(prev.dailyChallenges),
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playLaneShift();
    vibrationManager.vibrateCoinPickup();
  }, []);

  const handleRerollDailyQuest = useCallback((challengeId: string) => {
    let didReroll = false;
    setSaveData((prev) => {
      const updated = rerollDailyQuestInState(prev.dailyChallenges, challengeId);
      if (!updated) return prev;
      didReroll = true;
      const next: GameSaveData = {
        ...prev,
        dailyChallenges: updated,
      };
      saveGameSave(next);
      return next;
    });
    if (didReroll) {
      soundManager.playLaneShift();
      vibrationManager.vibrateCoinPickup();
    }
  }, []);

  const handleClaimDailyQuestMilestone = useCallback((tier: 1 | 2) => {
    setSaveData((prev) => {
      const result = claimDailyQuestMilestoneInState(prev.dailyChallenges, tier);
      if (!result) return prev;
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + result.rewardSpins,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playVictory();
    vibrationManager.vibrateVictory();
  }, []);

  const handleClaimAchievementTier = useCallback((achievementId: string, tierNumber: number) => {
    setSaveData((prev) => {
      const result = claimAchievementTierInState(prev.dailyChallenges, achievementId, tierNumber);
      if (!result) return prev;

      const unlockedHeroes =
        result.rewardHeroId && !prev.unlockedHeroes.includes(result.rewardHeroId)
          ? [...prev.unlockedHeroes, result.rewardHeroId]
          : prev.unlockedHeroes;
      const unlockedTrails =
        result.rewardTrailId && !prev.unlockedTrails.includes(result.rewardTrailId)
          ? [...prev.unlockedTrails, result.rewardTrailId]
          : prev.unlockedTrails;

      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + result.rewardSpins,
        unlockedHeroes,
        selectedHeroId: result.rewardHeroId || prev.selectedHeroId,
        unlockedTrails,
        selectedTrailId: result.rewardTrailId || prev.selectedTrailId,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playVictory();
    vibrationManager.vibrateVictory();
  }, []);

  const handleClaimPassiveCoins = useCallback(() => {
    setSaveData((prev) => {
      const nowMs = Date.now();
      const info = getPassiveCoinBonusInfo(
        prev.lastPassiveClaimAt,
        prev.dailyChallenges.loginStreak,
        prev.highestUnlockedLevel || 1,
        nowMs
      );
      if (info.pendingCoins <= 0) return prev;
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + info.pendingCoins,
        lastPassiveClaimAt: nowMs,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCoin();
    vibrationManager.vibrateCoinPickup();
  }, []);

  const handleClaimStreakMilestone = useCallback((milestoneDays: number) => {
    setSaveData((prev) => {
      const result = claimStreakMilestoneInState(prev.dailyChallenges, milestoneDays);
      if (!result) return prev;
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + result.rewardSpins,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playVictory();
    vibrationManager.vibrateVictory();
  }, []);

  const handleNextLevel = () => {
    if (gameMode === 'tutorial') {
      startNewRun('adventure', 1);
      return;
    }
    if (currentLevelId < TOTAL_CAMPAIGN_LEVELS) {
      setCurrentLevelId((prev) => prev + 1);
      startNewRun('adventure', currentLevelId + 1);
    } else {
      setGameState('level_select');
    }
  };

  // Shop purchase handlers
  const handleEquipHero = (hero: HeroCharacterConfig) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedHeroId: hero.id };
      saveGameSave(next);
      return next;
    });
    soundManager.playLaneShift();
    vibrationManager.vibrateCoinPickup();
  };

  const handleBuyHero = (hero: HeroCharacterConfig, payWith: 'coins' | 'crystals') => {
    if (payWith === 'coins' && saveData.coins < hero.costCoins) return;
    if (payWith === 'crystals' && saveData.crystals < hero.costCrystals) return;
    setSaveData((prev) => {
      const unlockedHeroes = prev.unlockedHeroes.includes(hero.id)
        ? prev.unlockedHeroes
        : [...prev.unlockedHeroes, hero.id];
      const next: GameSaveData = {
        ...prev,
        coins: payWith === 'coins' ? prev.coins - hero.costCoins : prev.coins,
        crystals: payWith === 'crystals' ? prev.crystals - hero.costCrystals : prev.crystals,
        unlockedHeroes,
        selectedHeroId: hero.id,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playVictory();
    vibrationManager.vibrateVictory();
  };

  const handleEquipTrail = (trail: TrailCosmetic) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedTrailId: trail.id };
      saveGameSave(next);
      return next;
    });
    soundManager.playLaneShift();
    vibrationManager.vibrateCoinPickup();
  };

  const handleBuyTrail = (trail: TrailCosmetic, payWith: 'coins' | 'crystals') => {
    if (payWith === 'coins' && saveData.coins < trail.costCoins) return;
    if (payWith === 'crystals' && saveData.crystals < trail.costCrystals) return;
    setSaveData((prev) => {
      const unlockedTrails = prev.unlockedTrails.includes(trail.id)
        ? prev.unlockedTrails
        : [...prev.unlockedTrails, trail.id];
      const next: GameSaveData = {
        ...prev,
        coins: payWith === 'coins' ? prev.coins - trail.costCoins : prev.coins,
        crystals: payWith === 'crystals' ? prev.crystals - trail.costCrystals : prev.crystals,
        unlockedTrails,
        selectedTrailId: trail.id,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCrystal();
    vibrationManager.vibrateCrystalPickup();
  };

  const handleEquipArmor = (armor: ArmorCosmetic) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedArmorId: armor.id };
      saveGameSave(next);
      return next;
    });
  };

  const handleBuyArmor = (armor: ArmorCosmetic) => {
    if (armor.weeklyExclusive || saveData.crystals < armor.cost) return;
    setSaveData((prev) => {
      const next = {
        ...prev,
        crystals: prev.crystals - armor.cost,
        unlockedArmors: [...prev.unlockedArmors, armor.id],
        selectedArmorId: armor.id,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCrystal();
    vibrationManager.vibrateCrystalPickup();
  };

  const handleEquipSword = (sword: SwordCosmetic) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedSwordId: sword.id };
      saveGameSave(next);
      return next;
    });
  };

  const handleBuySword = (sword: SwordCosmetic) => {
    if (saveData.crystals < sword.cost) return;
    setSaveData((prev) => {
      const next = {
        ...prev,
        crystals: prev.crystals - sword.cost,
        unlockedSwords: [...prev.unlockedSwords, sword.id],
        selectedSwordId: sword.id,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCrystal();
    vibrationManager.vibrateCrystalPickup();
  };

  const handleUpgradeSkill = (upgradeId: string, cost: number) => {
    if (saveData.coins < cost) return;
    setSaveData((prev) => {
      const currentLvl = prev.upgrades[upgradeId] || 1;
      const next = {
        ...prev,
        coins: prev.coins - cost,
        upgrades: {
          ...prev.upgrades,
          [upgradeId]: currentLvl + 1,
        },
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playCoin();
    vibrationManager.vibrateCoinPickup();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 text-slate-100 select-none">
      {/* 3D WebGL Canvas Layer */}
      <GameCanvas
        gameState={gameState}
        runSessionId={runSessionId}
        reviveToken={reviveToken}
        levelConfig={currentLevelConfig}
        initialStats={runInitialStats}
        settings={settings}
        selectedHero={selectedHero}
        selectedTrail={selectedTrail}
        selectedArmor={selectedArmor}
        selectedSword={selectedSword}
        selectedAuraColor={selectedAuraColor}
        adaptiveDensityFactor={adaptiveDensityFactor}
        magnetRadius={magnetRadius}
        energyRegenRate={energyRegenRate}
        inputState={inputStateRef.current}
        onGoalReached={handleGoalReached}
        onGameOver={handleGameOver}
        onBossDefeated={handleBossDefeated}
        onUpdateStats={setPlayerStats}
        onBossUpdate={setBossState}
        onFpsUpdate={setFps}
        onJitterUpdate={handleJitterUpdate}
        cycleAtmosphereToken={cycleAtmosphereToken}
      />

      {/* Main HUD overlay + Live Daily Missions Progress during gameplay */}
      {(gameState === 'running' || gameState === 'countdown') && (
        <>
          <GameHUD
            gameState={gameState}
            countdownValue={countdownValue}
            playerStats={playerStats}
            levelConfig={currentLevelConfig}
            bossState={bossState}
            fps={fps}
            showFPS={settings.showFPS}
            spatial8dAudio={settings.spatial8dAudio !== false}
            selectedHeroName={selectedHero.name}
            isMuted={settings.isMuted}
            onToggleMute={() =>
              updateSettings((prev) => ({ ...prev, isMuted: !prev.isMuted }))
            }
            onPause={handlePause}
            onCycleAtmosphere={() => setCycleAtmosphereToken((t) => t + 1)}
          />
          {gameState === 'running' && gameMode !== 'tutorial' && (
            <DailyMissionsHUD
              dailyState={syncedDailyState}
              playerStats={playerStats}
              position={settings.hudMinimapPosition || 'top-right'}
              hudButtonsPosition={settings.hudButtonsPosition || 'right'}
              trackLength={currentLevelConfig.trackLength}
              isEndless={gameMode === 'endless'}
              isBossRush={gameMode === 'boss_rush'}
              bossActive={Boolean(bossState?.active)}
            />
          )}
          {gameState === 'running' && (
            <TouchControls
              inputState={inputStateRef}
              playerStats={playerStats}
              sensitivity={settings.joystickSensitivity}
              hudButtonsPosition={settings.hudButtonsPosition || 'right'}
              hudButtonsElevation={settings.hudButtonsElevation || 'standard'}
              customHudLayout={settings.customHudLayout}
            />
          )}
        </>
      )}

      {/* Main Menu */}
      {gameState === 'menu' && (
        <MainMenu
          onStartGame={startNewRun}
          onStartWithHeadstart={() => setRewardModalType('headstart')}
          onWatchFreeCoinsAd={() => setRewardModalType('free_coins')}
          onWatchFreeCrystalsAd={() => setRewardModalType('free_crystals')}
          onWatchMysteryCrateAd={() => setRewardModalType('mystery_crate')}
          onNavigate={(state) => {
            if (state === 'settings') {
              settingsReturnStateRef.current = 'menu';
            }
            setGameState(state);
          }}
          coins={saveData.coins}
          crystals={saveData.crystals}
          dailyClaimableCount={dailyClaimableCount}
          dailyStreak={syncedDailyState.loginStreak}
          dailyBonusClaimed={syncedDailyState.dailyBonusClaimed}
          spinAvailableCount={spinAvailableCount}
          highestUnlockedLevel={saveData.highestUnlockedLevel || 1}
          selectedHeroName={selectedHero.name}
          selectedTrailName={selectedTrail.name}
          spatial8dAudio={settings.spatial8dAudio !== false}
          dailyState={syncedDailyState}
          lastPassiveClaimAt={saveData.lastPassiveClaimAt}
          onClaimDailyBonus={handleClaimDailyBonus}
          onClaimChallengeReward={handleClaimChallengeReward}
          onClaimWeeklyBounty={handleClaimWeeklyBounty}
          onClaimPassiveCoins={handleClaimPassiveCoins}
          onClaimStreakMilestone={handleClaimStreakMilestone}
          armedBoosters={armedBoosters}
          onToggleBooster={handleToggleBooster}
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Lucky Sky Wheel Modal */}
      {gameState === 'lucky_spin' && (
        <LuckySpinModal
          freeSpinAvailable={freeSpinAvailable}
          bonusSpinsAvailable={saveData.bonusSpinsAvailable || 0}
          onSpinWin={handleSpinWin}
          onWatchAdForSpin={() => setRewardModalType('extra_spin')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Daily Challenges, Achievements, Login Calendar & Weekly Bounties Modal */}
      {gameState === 'daily_challenges' && (
        <DailyChallengesModal
          dailyState={syncedDailyState}
          unlockedArmors={saveData.unlockedArmors}
          onClaimDailyBonus={handleClaimDailyBonus}
          onClaimDailyCheckpoint={handleClaimDailyCheckpoint}
          onClaimChallengeReward={handleClaimChallengeReward}
          onClaimDailyQuestMilestone={handleClaimDailyQuestMilestone}
          onClaimAchievementTier={handleClaimAchievementTier}
          onClaimWeeklyBounty={handleClaimWeeklyBounty}
          onClaimStreakMilestone={handleClaimStreakMilestone}
          onSelectVanityAura={handleSelectVanityAura}
          onRefreshMiniMissions={handleRefreshMiniMissions}
          onRerollDailyQuest={handleRerollDailyQuest}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Level Select Modal */}
      {gameState === 'level_select' && (
        <LevelSelectModal
          progressList={saveData.levelProgress}
          highestUnlockedLevel={saveData.highestUnlockedLevel || 1}
          onSelectLevel={(lvlId) => startNewRun('adventure', lvlId)}
          onSelectEndless={() => startNewRun('endless')}
          onSelectBossRush={() => startNewRun('boss_rush', BOSS_RUSH_LEVEL_ID)}
          onBack={() => setGameState('menu')}
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Armory & Upgrades Shop Modal */}
      {gameState === 'shop' && (
        <HeroShopModal
          coins={saveData.coins}
          crystals={saveData.crystals}
          selectedHeroId={saveData.selectedHeroId}
          selectedTrailId={saveData.selectedTrailId}
          selectedArmorId={saveData.selectedArmorId}
          selectedSwordId={saveData.selectedSwordId}
          unlockedHeroes={saveData.unlockedHeroes}
          unlockedTrails={saveData.unlockedTrails}
          unlockedArmors={saveData.unlockedArmors}
          unlockedSwords={saveData.unlockedSwords}
          upgrades={saveData.upgrades}
          onEquipHero={handleEquipHero}
          onBuyHero={handleBuyHero}
          onEquipTrail={handleEquipTrail}
          onBuyTrail={handleBuyTrail}
          onEquipArmor={handleEquipArmor}
          onEquipSword={handleEquipSword}
          onBuyArmor={handleBuyArmor}
          onBuySword={handleBuySword}
          onUpgradeSkill={handleUpgradeSkill}
          onWatchFreeCoinsAd={() => setRewardModalType('free_coins')}
          onWatchFreeCrystalsAd={() => setRewardModalType('free_crystals')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Milestones Plan Modal */}
      {gameState === 'milestones' && (
        <MilestonesModal onBack={() => setGameState('menu')} />
      )}

      {/* Player Analytics & Retention Modal */}
      {gameState === 'analytics' && (
        <AnalyticsModal
          onBack={() => setGameState('menu')}
          totalRuns={saveData.totalRuns}
          totalCrystals={saveData.totalCrystalsCollected}
          currentFps={fps}
          jitterHistory={saveData.jitterHistory || []}
          liveJitter={liveJitter}
          graphicsQuality={settings.graphicsQuality}
          onApplyRecommendedQuality={(quality) =>
            updateSettings((prev) => ({ ...prev, graphicsQuality: quality }))
          }
        />
      )}

      {/* Settings Modal */}
      {gameState === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={updateSettings}
          onOpenHudEditor={() => {
            hudEditorReturnStateRef.current = 'settings';
            setGameState('hud_editor');
          }}
          onBack={() => setGameState(settingsReturnStateRef.current)}
        />
      )}

      {/* Interactive Custom Touch HUD Editor */}
      {gameState === 'hud_editor' && (
        <HudLayoutEditorModal
          initialLayout={settings.customHudLayout}
          onSave={(layout: CustomHudLayout) => {
            updateSettings((prev) => ({ ...prev, customHudLayout: layout }));
            setGameState(hudEditorReturnStateRef.current);
          }}
          onCancel={() => setGameState(hudEditorReturnStateRef.current)}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && (
        <PauseModal
          levelConfig={currentLevelConfig}
          isMuted={settings.isMuted}
          onToggleMute={() =>
            updateSettings((prev) => ({ ...prev, isMuted: !prev.isMuted }))
          }
          onResume={() => setGameState('running')}
          onRestart={() => startNewRun(gameMode, currentLevelId)}
          onHome={handleReturnHome}
          onSettings={() => {
            settingsReturnStateRef.current = 'paused';
            setGameState('settings');
          }}
          onOpenHudEditor={() => {
            hudEditorReturnStateRef.current = 'paused';
            setGameState('hud_editor');
          }}
        />
      )}

      {/* Leaderboard Modal */}
      {gameState === 'leaderboard' && (
        <LeaderboardModal
          entries={leaderboardEntries}
          saveData={saveData}
          playerName={playerCallsign}
          onUpdatePlayerName={(name) => {
            const clean = savePlayerCallsign(name);
            setPlayerCallsign(clean);
          }}
          onClearLeaderboard={() => {
            setLeaderboardEntries(clearLeaderboardEntries());
          }}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'gameover' && (
        <GameOverModal
          stats={playerStats}
          levelConfig={currentLevelConfig}
          canRevive={!reviveUsedForRun}
          canDoubleCoins={playerStats.coins > 0 && !doubleCoinsClaimed}
          doubleCoinsClaimed={doubleCoinsClaimed}
          isNewHighScore={runRecordNotice.isNewHighScore}
          isNewBestDistance={runRecordNotice.isNewBestDistance}
          onReviveWithBonus={() => setRewardModalType('revive')}
          onDoubleCoins={() => setRewardModalType('double_coins')}
          onRetry={() => startNewRun(gameMode, currentLevelId)}
          onHome={handleReturnHome}
          onShop={() => setGameState('shop')}
          onLeaderboard={() => setGameState('leaderboard')}
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Victory Modal */}
      {gameState === 'victory' && (
        <VictoryModal
          stats={playerStats}
          levelConfig={currentLevelConfig}
          elapsedSeconds={elapsedSeconds}
          canDoubleCoins={playerStats.coins > 0 && !doubleCoinsClaimed}
          doubleCoinsClaimed={doubleCoinsClaimed}
          isNewHighScore={runRecordNotice.isNewHighScore}
          isNewBestDistance={runRecordNotice.isNewBestDistance}
          onDoubleCoins={() => setRewardModalType('double_coins')}
          onNextLevel={handleNextLevel}
          onReplay={() => startNewRun(gameMode, currentLevelId)}
          onLevelSelect={() => setGameState('level_select')}
          onLeaderboard={() => setGameState('leaderboard')}
          onHome={handleReturnHome}
          hasNextLevel={
            (currentLevelId < TOTAL_CAMPAIGN_LEVELS && gameMode === 'adventure') ||
            gameMode === 'tutorial'
          }
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Rewarded Sponsor Ad Boost Modal */}
      {rewardModalType && (
        <RewardedBonusModal
          rewardType={rewardModalType}
          coinsToDouble={playerStats.coins}
          onComplete={handleRewardModalComplete}
          onCancel={() => setRewardModalType(null)}
        />
      )}
    </div>
  );
}
