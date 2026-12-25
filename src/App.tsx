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
import { VictoryModal, RunMasteryGainSummary } from './components/VictoryModal';
import { MilestonesModal } from './components/MilestonesModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { DailyChallengesModal } from './components/DailyChallengesModal';
import { RewardedBonusModal, RewardedBonusType } from './components/RewardedBonusModal';
import { LuckySpinModal, SpinReward } from './components/LuckySpinModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { onAuthStateChanged, User } from 'firebase/auth';
import { HudLayoutEditorModal } from './components/HudLayoutEditorModal';
import { SkillAcademyModal } from './components/SkillAcademyModal';
import { CloudSyncModal } from './components/CloudSyncModal';
import { DailyRaidBossModal } from './components/DailyRaidBossModal';
import { BattlePassModal } from './components/BattlePassModal';
import { BossJackpotWheelModal, JackpotPrize } from './components/BossJackpotWheelModal';
import {
  BATTLE_PASS_TIERS,
  BattlePassReward,
  BattlePassState,
  MYTHIC_PASS_COST_CRYSTALS,
  XP_PER_TIER,
  calculateRunPassXp,
  getBattlePassProgress,
  loadBattlePassState,
  saveBattlePassState,
} from './game/battlePass';
import {
  CompanionDroneConfig,
  COMPANION_DRONES,
  DroneInventoryState,
  getDroneById,
  loadDroneState,
  saveDroneState,
} from './game/drones';
import {
  CustomNeonColors,
  loadCustomNeonColors,
  saveCustomNeonColors,
} from './game/neonStudio';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { TreasureMapModal } from './components/TreasureMapModal';
import {
  DailyTreasureMapState,
  applyRunToTreasureMap,
  getUnclaimedTreasureCount,
  loadDailyTreasureMap,
  revealNextTreasureNode,
  saveDailyTreasureMap,
} from './game/treasureMap';
import { GuildClansModal } from './components/GuildClansModal';
import { ScratchCardModal } from './components/ScratchCardModal';
import {
  GuildClanState,
  applyRunToGuildClan,
  getUnclaimedClanMissionsCount,
  loadGuildClanState,
  saveGuildClanState,
  switchGuildClan,
} from './game/guildClans';
import {
  DailyScratchCardState,
  calculateScratchLoot,
  generateScratchCardTiles,
  hasScratchCardReady,
  loadDailyScratchState,
  saveDailyScratchState,
} from './game/scratchCard';
import { RelicForgeModal } from './components/RelicForgeModal';
import { WorldThemeModal } from './components/WorldThemeModal';
import { PetHatcheryModal } from './components/PetHatcheryModal';
import { UltimateDeckModal } from './components/UltimateDeckModal';
import { AdRewardLadderModal } from './components/AdRewardLadderModal';
import { GhostDuelModal } from './components/GhostDuelModal';
import { VipCalendarModal } from './components/VipCalendarModal';
import {
  DuelRivalProfile,
  GhostDuelState,
  applyGhostDuelOutcome,
  loadGhostDuelState,
  saveGhostDuelState,
} from './game/ghostDuel';
import {
  VipCalendarState,
  VipDayReward,
  getTodayKey,
  isVipDailyClaimReady,
  loadVipCalendarState,
  saveVipCalendarState,
} from './game/vipCalendar';
import {
  SKY_PET_DEFINITIONS,
  SkyPetState,
  computeSkyPetModifiers,
  getSkyPetById,
  hatchSkyPetEgg,
  loadSkyPetState,
  saveSkyPetState,
} from './game/skyPets';
import {
  DailyAdRewardsState,
  getNextAdLadderStep,
  getUnclaimedAdActionsCount,
  loadDailyAdRewardsState,
  saveDailyAdRewardsState,
} from './game/adRewards';
import {
  UltimateDeckState,
  getUltimateById,
  loadUltimateDeckState,
  saveUltimateDeckState,
} from './game/ultimates';
import {
  RelicForgeState,
  RelicId,
  RELIC_DEFINITIONS,
  computeRelicBuildModifiers,
  getCraftOrUpgradeCost,
  loadRelicForgeState,
  saveRelicForgeState,
} from './game/relics';
import {
  getWorldThemePreset,
  loadSelectedWorldTheme,
  saveSelectedWorldTheme,
} from './game/worldThemes';
import { AdMobBannerBar } from './components/AdMobBannerBar';
import { InterstitialAdModal } from './components/InterstitialAdModal';
import { auth, testConnection } from './firebase';
import {
  CloudSaveSnapshot,
  CloudSyncMeta,
  fetchCloudSave,
  loadCloudSyncMeta,
  mergeSavesSmart,
  saveCloudSyncMeta,
  signInWithGoogleForCloud,
  signOutFromCloud,
  uploadCloudSave,
} from './game/cloudSync';
import { soundManager } from './game/audio';
import { vibrationManager } from './game/vibration';
import { admobManager, NativeAdPayload } from './game/admob';
import {
  LocalRaidState,
  RAID_REWARD_MILESTONES,
  RaidGuildId,
  calculateRaidDamage,
  getDailyRaidLevelConfig,
  getTodayRaidBoss,
  getUnclaimedRaidMilestonesCount,
  loadLocalRaidState,
  saveLocalRaidState,
  syncRaidContributionToCloud,
} from './game/dailyRaid';
import {
  clearLeaderboardEntries,
  DailyLeaderboardPayoutRecord,
  evaluateAndSettleDailyLeaderboardPayout,
  getLatestDailyLeaderboardPayout,
  getLocalDateKey,
  loadLeaderboardEntries,
  loadPlayerCallsign,
  recordRunToLeaderboard,
  savePlayerCallsign,
} from './game/leaderboard';
import {
  applyRunProgressToDaily,
  claimAchievementTierInState,
  claimDailyCheckpointInState,
  claimDailyInstantSupplyInState,
  claimDailyQuestMilestoneInState,
  claimDailyQuestStreakRewardInState,
  claimMissionRewardInState,
  claimStreakMilestoneInState,
  claimWeeklyBountyInState,
  getClaimableDailyCount,
  getPassiveCoinBonusInfo,
  getRewardForLoginStreak,
  getStreakScoreMultiplier,
  getTimeUntilNextDailyReset,
  refreshDailyQuestsViaAdInState,
  rerollDailyQuestInState,
  rerollDailyQuestWithCurrency,
  rerollProceduralMiniMissions,
  selectVanityAuraInState,
  syncDailyStateWithToday,
} from './game/dailyChallenges';
import {
  BOSS_RUSH_LEVEL_ID,
  BOSS_RUSH_LEVEL,
  ELITE_BOSS_LEVEL_ID,
  ELITE_BOSS_LEVEL,
  DAILY_RAID_LEVEL_ID,
  ENDLESS_LEVEL_ID,
  TOTAL_CAMPAIGN_LEVELS,
  TUTORIAL_LEVEL,
  HERO_CHARACTERS,
  TRAIL_COSMETICS,
  ARMOR_COSMETICS,
  SWORD_COSMETICS,
  VANITY_AURAS,
  getDifficultyTuning,
  getLevelConfig,
} from './game/levels';
import {
  appendJitterRecord,
  appendPerformanceSample,
  computeAdaptiveDifficultyFactor,
  calculateRunMasteryXp,
  getHeroMasterySnapshot,
  getTotalStarsEarned,
  loadGameSave,
  saveGameSave,
  loadSettings,
  saveSettings,
  GameSaveData,
  PRE_RUN_BOOSTERS,
  DEFAULT_REMINDER_SETTINGS,
} from './game/storage';
import {
  GameState,
  GameMode,
  DifficultyMode,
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
  WorldThemeId,
} from './types/game';
import { InputState } from './game/physics';

function createBaseStats(
  maxHp: number,
  magnetUpgradeLevel: number = 1,
  withHeadstart: boolean = false,
  streakScoreMultiplier: number = 1.0,
  armedBoosters: PreRunBoosterId[] = [],
  overdriveMode: boolean = false,
  difficulty: DifficultyMode = 'medium',
  useMultiplierToken: boolean = false,
  masteryStartShield: boolean = false
): PlayerStats {
  const magnetDur = 8 + Math.max(0, magnetUpgradeLevel - 1) * 2.5;
  const hasShield = withHeadstart || masteryStartShield || armedBoosters.includes('shield');
  const hasMagnet = withHeadstart || armedBoosters.includes('magnet');
  const hasMultiplier = withHeadstart || armedBoosters.includes('multiplier') || useMultiplierToken;
  const multValue = useMultiplierToken ? 3 : hasMultiplier ? 2 : 1;
  const multDur = useMultiplierToken ? 15 : hasMultiplier ? 12 : 0;
  const diffTuning = getDifficultyTuning(difficulty);
  return {
    maxHealth: maxHp,
    currentHealth: maxHp,
    maxEnergy: 100,
    currentEnergy: 100,
    coins: 0,
    crystals: 0,
    score: 0,
    distance: 0,
    speed: (overdriveMode ? 17.0 : 14.5) * diffTuning.speedMult,
    difficultyTier: 0,
    difficulty,
    crystalScoreMultiplier: diffTuning.crystalScoreMult,
    isInvulnerable: true,
    isDashing: false,
    isSliding: false,
    isAttacking: false,
    isGrinding: false,
    isGliding: false,
    glideFuel: 100,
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
    scoreMultiplierTimer: multDur,
    scoreMultiplierMaxTime: Math.max(10, multDur),
    scoreMultiplierValue: multValue,
    streakScoreMultiplier,
    overdriveMode,
    worldAlert: overdriveMode
      ? {
          title: '⚡ OVERDRIVE LAUNCH · +35% BONUS REWARDS',
          tone: 'rose',
          id: Date.now(),
        }
      : useMultiplierToken
      ? {
          title: '⚡ 3X MULTIPLIER TOKEN ACTIVE (15S)!',
          tone: 'amber',
          id: Date.now(),
        }
      : null,
    feverTimer: 0,
    feverMaxTime: 6.0,
    avgReactionMs: 420,
    atmosphereLabel: '',
    weatherType: 'clear',
    dynamicWeather: 'Clear Sky',
    lightningFlash: false,
    tutorialStep: 1,
    tutorialTotalSteps: 6,
    tutorialHint: '',
    tutorialCompleted: false,
    bossesDefeated: 0,
    weakPointsBroken: 0,
    parriesLanded: 0,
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
  const [raidState, setRaidState] = useState<LocalRaidState>(() => loadLocalRaidState());
  const todayRaidBoss = useMemo(() => getTodayRaidBoss(), []);
  const raidUnclaimedCount = useMemo(
    () => getUnclaimedRaidMilestonesCount(raidState),
    [raidState]
  );
  const [battlePassState, setBattlePassState] = useState<BattlePassState>(() =>
    loadBattlePassState()
  );
  const battlePassProgress = useMemo(
    () => getBattlePassProgress(battlePassState),
    [battlePassState]
  );
  const [showJackpotWheel, setShowJackpotWheel] = useState<boolean>(false);
  const [jackpotBossTitle, setJackpotBossTitle] = useState<string>('Sky Titan Defeated!');
  const [pendingJackpotPrize, setPendingJackpotPrize] = useState<JackpotPrize | null>(null);
  const [jackpotDoubled, setJackpotDoubled] = useState<boolean>(false);
  const [droneState, setDroneState] = useState<DroneInventoryState>(() => loadDroneState());
  const selectedDrone = useMemo(
    () => getDroneById(droneState.selectedDroneId),
    [droneState.selectedDroneId]
  );
  const [customNeonColors, setCustomNeonColors] = useState<CustomNeonColors>(() =>
    loadCustomNeonColors()
  );
  const [treasureMapState, setTreasureMapState] = useState<DailyTreasureMapState>(() =>
    loadDailyTreasureMap()
  );
  const treasureUnclaimedCount = useMemo(
    () => getUnclaimedTreasureCount(treasureMapState),
    [treasureMapState]
  );
  const [guildClanState, setGuildClanState] = useState<GuildClanState>(() =>
    loadGuildClanState(raidState.guildId)
  );
  const clanUnclaimedCount = useMemo(
    () => getUnclaimedClanMissionsCount(guildClanState),
    [guildClanState]
  );
  const [scratchState, setScratchState] = useState<DailyScratchCardState>(() =>
    loadDailyScratchState()
  );
  const scratchCardReady = useMemo(() => hasScratchCardReady(scratchState), [scratchState]);
  const [relicState, setRelicState] = useState<RelicForgeState>(() => loadRelicForgeState());
  const relicMods = useMemo(() => computeRelicBuildModifiers(relicState), [relicState]);
  const equippedRelicCount = useMemo(
    () => relicState.equippedSlotIds.filter(Boolean).length,
    [relicState.equippedSlotIds]
  );
  const [worldThemeId, setWorldThemeId] = useState<WorldThemeId>(() => loadSelectedWorldTheme());
  const worldThemePreset = useMemo(() => getWorldThemePreset(worldThemeId), [worldThemeId]);
  const [skyPetState, setSkyPetState] = useState<SkyPetState>(() => loadSkyPetState());
  const skyPetMods = useMemo(() => computeSkyPetModifiers(skyPetState), [skyPetState]);
  const selectedSkyPet = useMemo(
    () => getSkyPetById(skyPetState.equippedPetId),
    [skyPetState.equippedPetId]
  );
  const selectedSkyPetLevel = selectedSkyPet ? skyPetState.ownedLevels[selectedSkyPet.id] || 0 : 0;
  const skyPetOwnedCount = useMemo(
    () => Object.keys(skyPetState.ownedLevels).length,
    [skyPetState.ownedLevels]
  );
  const [ultimateState, setUltimateState] = useState<UltimateDeckState>(() =>
    loadUltimateDeckState()
  );
  const equippedUltimateDef = useMemo(
    () => getUltimateById(ultimateState.equippedId),
    [ultimateState.equippedId]
  );
  const ultimateCfg = useMemo(
    () => ({
      id: ultimateState.equippedId,
      tier: ultimateState.tiers[ultimateState.equippedId] || 1,
    }),
    [ultimateState.equippedId, ultimateState.tiers]
  );
  const [adRewardsState, setAdRewardsState] = useState<DailyAdRewardsState>(() =>
    loadDailyAdRewardsState()
  );
  const unclaimedAdCount = useMemo(
    () => getUnclaimedAdActionsCount(adRewardsState),
    [adRewardsState]
  );
  const [duelState, setDuelState] = useState<GhostDuelState>(() => loadGhostDuelState());
  const [activeDuelRival, setActiveDuelRival] = useState<DuelRivalProfile | null>(null);
  const [vipState, setVipState] = useState<VipCalendarState>(() => loadVipCalendarState());
  const vipClaimReady = useMemo(() => isVipDailyClaimReady(vipState), [vipState]);
  const handleSpendSharedCurrency = useCallback(
    (coinsCost: number, crystalsCost: number): boolean => {
      if (saveData.coins < coinsCost || saveData.crystals < crystalsCost) return false;
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          coins: Math.max(0, prev.coins - coinsCost),
          crystals: Math.max(0, prev.crystals - crystalsCost),
        };
        saveGameSave(next);
        return next;
      });
      return true;
    },
    [saveData.coins, saveData.crystals]
  );

  const handleJitterUpdate = useCallback((snapshot: LiveJitterSnapshot) => {
    liveJitterRef.current = snapshot;
    setLiveJitter(snapshot);
  }, []);

  // Remember where Settings / HUD Editor / Cloud Sync were opened from
  const settingsReturnStateRef = useRef<'menu' | 'paused'>('menu');
  const hudEditorReturnStateRef = useRef<'settings' | 'paused'>('settings');
  const cloudReturnStateRef = useRef<'menu' | 'settings'>('menu');
  const [armedBoosters, setArmedBoosters] = useState<PreRunBoosterId[]>([]);
  const [overdriveEnabled, setOverdriveEnabled] = useState<boolean>(false);
  const [useMultiplierToken, setUseMultiplierToken] = useState<boolean>(false);
  const [spinDoubleBoostArmed, setSpinDoubleBoostArmed] = useState<boolean>(false);
  const [latestDailyPayout, setLatestDailyPayout] = useState<DailyLeaderboardPayoutRecord | null>(
    () => getLatestDailyLeaderboardPayout()
  );

  // Cross-device Firebase Cloud Save state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudSnapshot, setCloudSnapshot] = useState<CloudSaveSnapshot | null>(null);
  const [cloudMeta, setCloudMeta] = useState<CloudSyncMeta>(() => loadCloudSyncMeta());
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    'idle'
  );
  const [cloudStatusMessage, setCloudStatusMessage] = useState<string>('');
  const saveDataRef = useRef<GameSaveData>(saveData);
  const lastSyncedSignatureRef = useRef<string>('');
  useEffect(() => {
    saveDataRef.current = saveData;
  }, [saveData]);

  // Authoritative run session counter (forces 100% clean level & physics reset on every run)
  const [runSessionId, setRunSessionId] = useState<number>(1);
  const [reviveToken, setReviveToken] = useState<number>(0);
  const [cycleAtmosphereToken, setCycleAtmosphereToken] = useState<number>(0);
  const [reviveUsedForRun, setReviveUsedForRun] = useState<boolean>(false);
  const [doubleCoinsClaimed, setDoubleCoinsClaimed] = useState<boolean>(false);
  const [rewardModalType, setRewardModalType] = useState<RewardedBonusType | null>(null);
  const [interstitialReason, setInterstitialReason] = useState<string | null>(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboardEntries(loadGameSave())
  );
  const [playerCallsign, setPlayerCallsign] = useState<string>(() => loadPlayerCallsign());
  const [runRecordNotice, setRunRecordNotice] = useState<{
    isNewHighScore: boolean;
    isNewBestDistance: boolean;
  }>({ isNewHighScore: false, isNewBestDistance: false });
  const [runMasteryGain, setRunMasteryGain] = useState<RunMasteryGainSummary | null>(null);
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const countdownTimerRef = useRef<number | null>(null);
  const autoTutorialLaunchedRef = useRef<boolean>(false);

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
    if (currentLevelId === ELITE_BOSS_LEVEL_ID) {
      return ELITE_BOSS_LEVEL;
    }
    if (currentLevelId === DAILY_RAID_LEVEL_ID) {
      return getDailyRaidLevelConfig();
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
    () =>
      computeAdaptiveDifficultyFactor(saveData.recentPerformance) *
      (overdriveEnabled ? 1.28 : 1.0),
    [overdriveEnabled, saveData.recentPerformance]
  );
  const selectedAuraColor = useMemo(() => {
    if (!syncedDailyState.selectedAuraId) return undefined;
    return VANITY_AURAS.find((a) => a.id === syncedDailyState.selectedAuraId)?.color;
  }, [syncedDailyState.selectedAuraId]);

  const freeSpinAvailable = saveData.lastFreeSpinDateKey !== syncedDailyState.currentDateKey;
  const spinAvailableCount = (freeSpinAvailable ? 1 : 0) + (saveData.bonusSpinsAvailable || 0);
  const currentBestSplits = useMemo(() => {
    if (gameMode !== 'adventure') return undefined;
    return saveData.levelProgress.find((lvl) => lvl.levelId === currentLevelId)?.bestSplitTimes;
  }, [currentLevelId, gameMode, saveData.levelProgress]);
  const [reminderToast, setReminderToast] = useState<{ title: string; body: string } | null>(null);

  // Selected Pro Max Hero & Particle Trail + Mastery Perks
  const selectedHero = useMemo<HeroCharacterConfig>(() => {
    return HERO_CHARACTERS.find((h) => h.id === saveData.selectedHeroId) || HERO_CHARACTERS[0];
  }, [saveData.selectedHeroId]);

  const activeHeroMastery = useMemo(
    () => getHeroMasterySnapshot(saveData.selectedHeroId, saveData.heroMasteryXp),
    [saveData.selectedHeroId, saveData.heroMasteryXp]
  );

  const selectedTrail = useMemo<TrailCosmetic>(() => {
    return TRAIL_COSMETICS.find((t) => t.id === saveData.selectedTrailId) || TRAIL_COSMETICS[0];
  }, [saveData.selectedTrailId]);

  // Player Stats derived with Upgrades + Hero Perks + Mastery Tiers + Passive Relics
  const magnetUpgradeLevel = saveData.upgrades.upgrade_magnet || 1;
  const maxHp =
    100 +
    ((saveData.upgrades.upgrade_health || 1) - 1) * 25 +
    activeHeroMastery.modifiers.maxHpBonus +
    relicMods.maxHpBonus;
  const magnetRadius = 6.5 + (magnetUpgradeLevel - 1) * 1.5;
  const energyRegenRate =
    18 *
    (1 + ((saveData.upgrades.upgrade_energy || 1) - 1) * 0.25) *
    selectedHero.dashRegenBonus *
    activeHeroMastery.modifiers.dashRegenBonusMult;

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
    soundManager.setCoinSfxEnabled(settings.coinSfxEnabled !== false);
    soundManager.setJumpSfxEnabled(settings.jumpSfxEnabled !== false);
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
    admobManager.setGameplayActive(gameState === 'running' || gameState === 'countdown');
    admobManager.setBannerVisible(!hideBanner);
    if (!hideBanner) {
      admobManager.preloadBannerAndNative(gameState);
    }
  }, [gameState]);

  // Preload all AdMob formats on mount and listen for non-blocking interstitial fallback triggers
  useEffect(() => {
    admobManager.refreshAllAds();
    return admobManager.subscribe((evt) => {
      if (evt.type === 'web_interstitial') {
        setInterstitialReason(evt.reason || 'transition');
      }
    });
  }, []);

  // Cleanup countdown timer on unmount
  useEffect(() => {
    return () => clearCountdown();
  }, [clearCountdown]);

  const computeSaveSignature = useCallback((s: GameSaveData): string => {
    return JSON.stringify({
      c: s.coins,
      g: s.crystals,
      l: s.highestUnlockedLevel,
      r: s.totalRuns,
      p: s.levelProgress.length,
      stars: getTotalStarsEarned(s.levelProgress),
      d: s.dailyChallenges.dailyBonusClaimed,
      q: s.dailyChallenges.challenges.map((x) => `${x.id}:${x.progress}:${x.claimed ? 1 : 0}`),
      h: s.unlockedHeroes.length,
      t: s.unlockedTrails.length,
      a: s.unlockedArmors.length,
      sw: s.unlockedSwords.length,
      u: s.upgrades,
      eh: s.endlessHighScore,
      ed: s.endlessBestDistance,
      bh: s.bossRushHighScore || 0,
      mt: s.multiplierTokens ?? 0,
      tut: Boolean(s.tutorialCompleted),
      hm: s.heroMasteryXp || {},
    });
  }, []);

  // Validate Firestore connection on startup & listen for Google Auth state
  useEffect(() => {
    testConnection();
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudSnapshot(null);
        setCloudSyncStatus('idle');
        setCloudStatusMessage('');
        lastSyncedSignatureRef.current = '';
        return;
      }

      setCloudSyncStatus('syncing');
      setCloudStatusMessage('Checking cloud backup...');
      try {
        const remote = await fetchCloudSave(user.uid);
        if (cancelled) return;
        setCloudSnapshot(remote);

        const local = saveDataRef.current;
        const meta = loadCloudSyncMeta();

        if (!remote) {
          if (meta.autoSyncEnabled) {
            const uploaded = await uploadCloudSave(user, local);
            if (cancelled) return;
            setCloudSnapshot(uploaded);
            lastSyncedSignatureRef.current = computeSaveSignature(local);
            const nextMeta: CloudSyncMeta = {
              ...meta,
              lastSyncedAtMs: uploaded.updatedAtMs,
              lastSyncedDevice: uploaded.deviceName,
            };
            saveCloudSyncMeta(nextMeta);
            setCloudMeta(nextMeta);
            setCloudSyncStatus('synced');
            setCloudStatusMessage('Initial cloud backup created for your account.');
          } else {
            setCloudSyncStatus('idle');
            setCloudStatusMessage('Connected. Tap Upload or Smart Merge to back up.');
          }
          return;
        }

        const localSig = computeSaveSignature(local);
        const remoteSig = computeSaveSignature(remote.saveData);
        const isFreshLocal = local.totalRuns === 0 && (local.highestUnlockedLevel || 1) === 1;

        if (localSig === remoteSig) {
          lastSyncedSignatureRef.current = remoteSig;
          setCloudSyncStatus('synced');
          setCloudStatusMessage(`Cloud save is up to date (${remote.deviceName}).`);
        } else if (isFreshLocal || meta.autoSyncEnabled) {
          const merged = mergeSavesSmart(local, remote.saveData);
          saveGameSave(merged);
          setSaveData(merged);
          setLeaderboardEntries(loadLeaderboardEntries(merged));
          const mergedSig = computeSaveSignature(merged);
          if (mergedSig !== remoteSig) {
            const uploaded = await uploadCloudSave(user, merged);
            if (cancelled) return;
            setCloudSnapshot(uploaded);
            lastSyncedSignatureRef.current = mergedSig;
            const nextMeta: CloudSyncMeta = {
              ...meta,
              lastSyncedAtMs: uploaded.updatedAtMs,
              lastSyncedDevice: uploaded.deviceName,
            };
            saveCloudSyncMeta(nextMeta);
            setCloudMeta(nextMeta);
          } else {
            lastSyncedSignatureRef.current = remoteSig;
          }
          setCloudSyncStatus('synced');
          setCloudStatusMessage('Progress synchronized across devices!');
        } else {
          setCloudSyncStatus('idle');
          setCloudStatusMessage('Cloud backup found. Review or sync below.');
        }
      } catch (err) {
        if (cancelled) return;
        setCloudSyncStatus('error');
        setCloudStatusMessage(
          err instanceof Error ? 'Cloud sync encountered a connection or permission issue.' : 'Cloud sync failed.'
        );
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [computeSaveSignature]);

  // Debounced automatic cloud backup after runs/purchases/claims (never during gameplay ticks)
  useEffect(() => {
    if (!authReady || !cloudUser || !cloudMeta.autoSyncEnabled || gameState === 'running') return;
    const sig = computeSaveSignature(saveData);
    if (sig === lastSyncedSignatureRef.current) return;

    const timer = window.setTimeout(async () => {
      try {
        setCloudSyncStatus('syncing');
        const uploaded = await uploadCloudSave(cloudUser, saveData);
        lastSyncedSignatureRef.current = computeSaveSignature(saveData);
        setCloudSnapshot(uploaded);
        const nextMeta: CloudSyncMeta = {
          ...cloudMeta,
          lastSyncedAtMs: uploaded.updatedAtMs,
          lastSyncedDevice: uploaded.deviceName,
        };
        saveCloudSyncMeta(nextMeta);
        setCloudMeta(nextMeta);
        setCloudSyncStatus('synced');
        setCloudStatusMessage(`Auto-synced (${uploaded.deviceName})`);
      } catch {
        setCloudSyncStatus('error');
        setCloudStatusMessage('Auto-backup failed. Check connection and retry.');
      }
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [authReady, cloudMeta, cloudUser, computeSaveSignature, gameState, saveData]);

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
      } else if (mode === 'tutorial') {
        setCurrentLevelId(0);
      }
      setGameMode(mode);
      setElapsedSeconds(0);
      setBossState(null);
      setReviveUsedForRun(false);
      setDoubleCoinsClaimed(false);
      setRewardModalType(null);
      setRunMasteryGain(null);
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

      // Deduct Multiplier Token if armed for non-tutorial run
      let effectiveMultiplierToken = false;
      if (mode !== 'tutorial' && useMultiplierToken && (saveData.multiplierTokens || 0) > 0) {
        effectiveMultiplierToken = true;
        setUseMultiplierToken(false);
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            multiplierTokens: Math.max(0, (prev.multiplierTokens || 0) - 1),
          };
          saveGameSave(next);
          return next;
        });
      }

      const masteryMods = activeHeroMastery.modifiers;
      const currentMaxHp =
        100 +
        ((saveData.upgrades.upgrade_health || 1) - 1) * 25 +
        (mode === 'tutorial' ? 0 : masteryMods.maxHpBonus + relicMods.maxHpBonus);
      const currentMagnetLvl = saveData.upgrades.upgrade_magnet || 1;
      const effectiveOverdrive = overdriveEnabled && mode !== 'tutorial';
      const activeDifficulty = settings.difficulty || 'medium';
      const consumeStarterBoostAd = mode !== 'tutorial' && adRewardsState.starterBoostAdActive;
      if (consumeStarterBoostAd) {
        effectiveBoosters = Array.from(new Set([...effectiveBoosters, 'shield', 'magnet'])) as PreRunBoosterId[];
        setAdRewardsState((prev) => {
          const next = { ...prev, starterBoostAdActive: false };
          saveDailyAdRewardsState(next);
          return next;
        });
      }

      const freshStats = createBaseStats(
        currentMaxHp,
        currentMagnetLvl,
        withHeadstart,
        streakScoreMultiplier,
        effectiveBoosters,
        effectiveOverdrive,
        activeDifficulty,
        effectiveMultiplierToken,
        mode !== 'tutorial' &&
          (masteryMods.startShield || consumeStarterBoostAd || relicMods.startShield)
      );
      setRunInitialStats(freshStats);
      setPlayerStats(freshStats);

      inputStateRef.current = createEmptyInput();
      setRunSessionId((prev) => prev + 1);

      const countdownStepMs = mode === 'tutorial' ? 320 : 550;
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
          }, countdownStepMs);
        }, countdownStepMs);
      }, countdownStepMs);
    },
    [
      activeHeroMastery.modifiers,
      adRewardsState.starterBoostAdActive,
      armedBoosters,
      clearCountdown,
      overdriveEnabled,
      saveData.coins,
      saveData.multiplierTokens,
      saveData.upgrades,
      settings.difficulty,
      streakScoreMultiplier,
      useMultiplierToken,
    ]
  );

  // Automatic 30-second playable tutorial on first launch
  useEffect(() => {
    if (autoTutorialLaunchedRef.current) return;
    autoTutorialLaunchedRef.current = true;
    if (!saveDataRef.current.tutorialCompleted && (saveDataRef.current.totalRuns || 0) === 0) {
      startNewRun('tutorial', 0);
    }
  }, [startNewRun]);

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

  const handleToggleOverdrive = useCallback(() => {
    setOverdriveEnabled((prev) => !prev);
    soundManager.playLaneShift();
    vibrationManager.vibrateCoinPickup();
  }, []);

  const handleToggleUseMultiplierToken = useCallback(() => {
    setUseMultiplierToken((prev) => {
      if (!prev && (saveDataRef.current.multiplierTokens || 0) <= 0) return false;
      return !prev;
    });
    soundManager.playLaneShift();
    vibrationManager.vibrateCoinPickup();
  }, []);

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
    admobManager.triggerMenuTransitionInterstitial();
    setGameState('menu');
  }, [clearCountdown]);

  const handleSkipTutorial = useCallback(() => {
    clearCountdown();
    vibrationManager.cancel();
    inputStateRef.current = createEmptyInput();
    setBossState(null);
    setSaveData((prev) => {
      const next: GameSaveData = {
        ...prev,
        tutorialCompleted: true,
      };
      saveGameSave(next);
      return next;
    });
    soundManager.playUiClick('back');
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
      } else if (e.code === 'KeyQ' || e.code === 'KeyR') {
        if (!e.repeat) inputStateRef.current.ultimatePressed = true;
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

  const fireStreakReminderAlert = useCallback(
    (isTest: boolean = false) => {
      const countdown = getTimeUntilNextDailyReset();
      const incompleteQuests = syncedDailyState.challenges.filter(
        (c) => c.progress < c.target
      ).length;
      const title = isTest
        ? 'Rift Runner 3D · Streak Alert Active'
        : 'Rift Runner 3D · Daily Streak Resetting Soon!';
      const body = isTest
        ? `Reminders enabled (${countdown.formattedHm} until midnight reset). Protect your ${syncedDailyState.loginStreak}-day streak!`
        : !syncedDailyState.dailyBonusClaimed
        ? `Only ${countdown.formattedHm} left before reset — claim today's Day ${syncedDailyState.loginStreak} login bonus!`
        : `Only ${countdown.formattedHm} left — finish ${incompleteQuests} daily quest(s) to extend your quest streak!`;

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title, { body });
        } catch {
          // Ignore unsupported platform Notification constructor (e.g. Android WebView)
        }
      }
      setReminderToast({ title, body });
    },
    [syncedDailyState]
  );

  useEffect(() => {
    if (!reminderToast) return;
    const timer = window.setTimeout(() => setReminderToast(null), 5500);
    return () => window.clearTimeout(timer);
  }, [reminderToast]);

  useEffect(() => {
    const rem = settings.reminders;
    if (!rem?.enabled) return;

    const evaluateReminderSchedule = () => {
      const now = new Date();
      const todayKey = syncedDailyState.currentDateKey;
      if (rem.lastNotifiedDateKey === todayKey) return;

      const allQuestsDone = syncedDailyState.challenges.every((c) => c.progress >= c.target);
      const hasUnfinishedDaily = !syncedDailyState.dailyBonusClaimed || !allQuestsDone;
      if (!hasUnfinishedDaily) return;

      const countdown = getTimeUntilNextDailyReset(now);
      const pastPreferredHour = now.getHours() >= (rem.reminderHour ?? 20);
      const withinLeadWindow =
        countdown.totalSeconds <= (rem.leadHoursBeforeReset ?? 4) * 3600;

      if (pastPreferredHour || withinLeadWindow) {
        fireStreakReminderAlert(false);
        updateSettings((prev) => ({
          ...prev,
          reminders: {
            ...(prev.reminders || DEFAULT_REMINDER_SETTINGS),
            lastNotifiedDateKey: todayKey,
          },
        }));
      }
    };

    const initialTimer = window.setTimeout(evaluateReminderSchedule, 2500);
    const interval = window.setInterval(evaluateReminderSchedule, 60000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [fireStreakReminderAlert, settings.reminders, syncedDailyState, updateSettings]);

  // Daily Leaderboard Midnight Reset Payout Settlement (distributes Top-10 bonus coins & crystals once per past date)
  useEffect(() => {
    const settleDailyPayouts = () => {
      const payout = evaluateAndSettleDailyLeaderboardPayout(leaderboardEntries, getLocalDateKey());
      if (!payout) return;
      setLatestDailyPayout(payout);
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + payout.rewardCoins,
          crystals: prev.crystals + payout.rewardCrystals,
          totalCrystalsCollected: prev.totalCrystalsCollected + payout.rewardCrystals,
        };
        saveGameSave(next);
        return next;
      });
      setReminderToast({
        title: `Daily Leaderboard Payout · #${payout.rank} (${payout.dateKey})`,
        body: `Earned +${payout.rewardCoins} Sky Coins & +${payout.rewardCrystals} Rift Crystals upon daily reset!`,
      });
      soundManager.playVictory();
    };

    settleDailyPayouts();
    const interval = window.setInterval(settleDailyPayouts, 60000);
    return () => window.clearInterval(interval);
  }, [leaderboardEntries]);

  // Game Over Handler
  const handleGameOver = useCallback(
    (finalStats: PlayerStats) => {
      setPlayerStats(finalStats);
      soundManager.playDefeat();
      setGameState('gameover');
      admobManager.recordRunEndedAndMaybeShowInterstitial(gameMode === 'tutorial');

      if (activeDuelRival) {
        const wonDuel = (finalStats.ghostDeltaMeters || 0) >= 0;
        const outcome = applyGhostDuelOutcome(
          duelState,
          activeDuelRival.id,
          wonDuel,
          finalStats.ghostDeltaMeters || 0
        );
        setDuelState(outcome.nextState);
        saveGhostDuelState(outcome.nextState);
        setActiveDuelRival(null);
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            coins: prev.coins + outcome.coinsEarned,
            crystals: prev.crystals + outcome.crystalsEarned,
            totalCrystalsCollected: prev.totalCrystalsCollected + outcome.crystalsEarned,
          };
          saveGameSave(next);
          return next;
        });
        setReminderToast({
          title: wonDuel
            ? `Ghost Duel Victory vs ${activeDuelRival.name}!`
            : `Ghost Duel Finished vs ${activeDuelRival.name}`,
          body: `+${outcome.coinsEarned}c${
            outcome.crystalsEarned > 0 ? ` · +${outcome.crystalsEarned}g` : ''
          } · Rating ${outcome.ratingDelta >= 0 ? `+${outcome.ratingDelta}` : outcome.ratingDelta}`,
        });
      }

      if (currentLevelId === DAILY_RAID_LEVEL_ID) {
        const dmg = calculateRaidDamage(
          finalStats.score,
          finalStats.distance,
          finalStats.crystals,
          finalStats.bossesDefeated || 0,
          finalStats.maxCombo || 0,
          false
        );
        setRaidState((prev) => {
          const next: LocalRaidState = {
            ...prev,
            todayDamage: prev.todayDamage + dmg,
            todayRuns: prev.todayRuns + 1,
            lifetimeDamage: prev.lifetimeDamage + dmg,
          };
          saveLocalRaidState(next);
          void syncRaidContributionToCloud(
            next,
            cloudUser?.displayName || selectedHero.name,
            saveDataRef.current.selectedHeroId
          );
          return next;
        });
      }

      if (gameMode !== 'tutorial') {
        const earnedPassXp =
          calculateRunPassXp(
            finalStats.distance,
            finalStats.crystals,
            finalStats.bossesDefeated || 0,
            false,
            currentLevelId === DAILY_RAID_LEVEL_ID
          );
        setBattlePassState((prev) => {
          const next: BattlePassState = { ...prev, xp: prev.xp + earnedPassXp };
          saveBattlePassState(next);
          return next;
        });
        setTreasureMapState((prev) => {
          const next = applyRunToTreasureMap(
            prev,
            finalStats.distance,
            finalStats.coins,
            finalStats.maxCombo || 0,
            finalStats.obstaclesCleared
          );
          saveDailyTreasureMap(next);
          return next;
        });
        setGuildClanState((prev) => {
          const next = applyRunToGuildClan(
            prev,
            finalStats.distance,
            finalStats.coins,
            finalStats.crystals,
            (finalStats.obstaclesCleared || 0) + (finalStats.bossesDefeated || 0) * 5
          );
          saveGuildClanState(next);
          return next;
        });
      }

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

      const activeHeroId = saveDataRef.current.selectedHeroId || 'hero_kael';
      const prevXpMap = saveDataRef.current.heroMasteryXp || {};
      const prevHeroSnap = getHeroMasterySnapshot(activeHeroId, prevXpMap);
      const masteryXpGained = calculateRunMasteryXp(deltaStats, false);
      const nextHeroSnap = getHeroMasterySnapshot(activeHeroId, {
        ...prevXpMap,
        [activeHeroId]: prevHeroSnap.xp + masteryXpGained,
      });
      const unlockedMasteryTier =
        nextHeroSnap.level > prevHeroSnap.level
          ? nextHeroSnap.tiers.find((t) => t.level === nextHeroSnap.level)
          : undefined;
      setRunMasteryGain({
        heroName: selectedHero.name,
        xpGained: masteryXpGained,
        prevLevel: prevHeroSnap.level,
        newLevel: nextHeroSnap.level,
        progressPct: nextHeroSnap.progressPct,
        isMaxLevel: nextHeroSnap.isMaxLevel,
        unlockedPerkTitle: unlockedMasteryTier?.title,
      });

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
          heroMasteryXp: {
            ...(prev.heroMasteryXp || {}),
            [prev.selectedHeroId || 'hero_kael']:
              ((prev.heroMasteryXp || {})[prev.selectedHeroId || 'hero_kael'] || 0) +
              masteryXpGained,
          },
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
              difficulty: finalStats.difficulty || settings.difficulty || 'medium',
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
      activeDuelRival,
      currentLevelConfig.id,
      currentLevelConfig.name,
      duelState,
      gameMode,
      selectedHero.name,
      settings.difficulty,
      settings.graphicsQuality,
      cloudUser,
    ]
  );

  // Goal Reached Handler (Victory / Tutorial completion)
  const handleGoalReached = useCallback(
    (finalStats: PlayerStats) => {
      setPlayerStats(finalStats);
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
      setGameState('victory');
      admobManager.recordRunEndedAndMaybeShowInterstitial(gameMode === 'tutorial');

      if (activeDuelRival) {
        const outcome = applyGhostDuelOutcome(
          duelState,
          activeDuelRival.id,
          true,
          Math.max(10, Math.round(finalStats.ghostDeltaMeters || 10))
        );
        setDuelState(outcome.nextState);
        saveGhostDuelState(outcome.nextState);
        setActiveDuelRival(null);
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            coins: prev.coins + outcome.coinsEarned,
            crystals: prev.crystals + outcome.crystalsEarned,
            totalCrystalsCollected: prev.totalCrystalsCollected + outcome.crystalsEarned,
          };
          saveGameSave(next);
          return next;
        });
        setReminderToast({
          title: `Ghost Duel Victory vs ${activeDuelRival.name}!`,
          body: `+${outcome.coinsEarned}c · +${outcome.crystalsEarned}g · Rating +${outcome.ratingDelta}`,
        });
      }

      if (currentLevelId === DAILY_RAID_LEVEL_ID) {
        const dmg = calculateRaidDamage(
          finalStats.score,
          finalStats.distance,
          finalStats.crystals,
          Math.max(1, finalStats.bossesDefeated || 0),
          finalStats.maxCombo || 0,
          true
        );
        setRaidState((prev) => {
          const next: LocalRaidState = {
            ...prev,
            todayDamage: prev.todayDamage + dmg,
            todayRuns: prev.todayRuns + 1,
            todayDefeats: prev.todayDefeats + 1,
            lifetimeDamage: prev.lifetimeDamage + dmg,
            lifetimeDefeats: prev.lifetimeDefeats + 1,
          };
          saveLocalRaidState(next);
          void syncRaidContributionToCloud(
            next,
            cloudUser?.displayName || selectedHero.name,
            saveDataRef.current.selectedHeroId
          );
          return next;
        });
      }

      if (gameMode !== 'tutorial') {
        const isBossVictory =
          (finalStats.bossesDefeated || 0) > 0 ||
          currentLevelId === ELITE_BOSS_LEVEL_ID ||
          currentLevelId === DAILY_RAID_LEVEL_ID ||
          gameMode === 'boss_rush';
        const earnedPassXp =
          calculateRunPassXp(
            finalStats.distance,
            finalStats.crystals,
            finalStats.bossesDefeated || 0,
            true,
            currentLevelId === DAILY_RAID_LEVEL_ID
          );
        setBattlePassState((prev) => {
          const next: BattlePassState = { ...prev, xp: prev.xp + earnedPassXp };
          saveBattlePassState(next);
          return next;
        });
        setTreasureMapState((prev) => {
          const next = applyRunToTreasureMap(
            prev,
            finalStats.distance,
            finalStats.coins,
            finalStats.maxCombo || 0,
            finalStats.obstaclesCleared
          );
          saveDailyTreasureMap(next);
          return next;
        });
        setGuildClanState((prev) => {
          const next = applyRunToGuildClan(
            prev,
            finalStats.distance,
            finalStats.coins,
            finalStats.crystals,
            (finalStats.obstaclesCleared || 0) + Math.max(1, finalStats.bossesDefeated || 0) * 5
          );
          saveGuildClanState(next);
          return next;
        });
        if (isBossVictory) {
          setJackpotBossTitle(
            currentLevelId === DAILY_RAID_LEVEL_ID
              ? `${todayRaidBoss.title} Defeated!`
              : currentLevelId === ELITE_BOSS_LEVEL_ID
              ? 'Elite Sky Boss Conquered!'
              : gameMode === 'boss_rush'
              ? 'Boss Rush Champion!'
              : `${currentLevelConfig.name} Boss Clear!`
          );
          setPendingJackpotPrize(null);
          setJackpotDoubled(false);
          setShowJackpotWheel(true);
        }
      }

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
      const overdriveCrystalBonus =
        finalStats.overdriveMode && gameMode !== 'tutorial' ? 1 : 0;

      const activeHeroId = saveDataRef.current.selectedHeroId || 'hero_kael';
      const prevXpMap = saveDataRef.current.heroMasteryXp || {};
      const prevHeroSnap = getHeroMasterySnapshot(activeHeroId, prevXpMap);
      const rawMasteryXp = calculateRunMasteryXp(deltaStats, true);
      const masteryXpGained = gameMode === 'tutorial' ? Math.max(60, rawMasteryXp) : rawMasteryXp;
      const nextHeroSnap = getHeroMasterySnapshot(activeHeroId, {
        ...prevXpMap,
        [activeHeroId]: prevHeroSnap.xp + masteryXpGained,
      });
      const unlockedMasteryTier =
        nextHeroSnap.level > prevHeroSnap.level
          ? nextHeroSnap.tiers.find((t) => t.level === nextHeroSnap.level)
          : undefined;
      setRunMasteryGain({
        heroName: selectedHero.name,
        xpGained: masteryXpGained,
        prevLevel: prevHeroSnap.level,
        newLevel: nextHeroSnap.level,
        progressPct: nextHeroSnap.progressPct,
        isMaxLevel: nextHeroSnap.isMaxLevel,
        unlockedPerkTitle: unlockedMasteryTier?.title,
      });

      setSaveData((prev) => {
        let updatedProgress = prev.levelProgress;
        let nextHighestUnlocked = prev.highestUnlockedLevel || 1;

        if (gameMode !== 'tutorial' && currentLevelId >= 1) {
          const existingIdx = prev.levelProgress.findIndex((lvl) => lvl.levelId === currentLevelId);
          const existing = existingIdx >= 0 ? prev.levelProgress[existingIdx] : undefined;
          const incomingSplits = finalStats.checkpointSplits;
          const prevSplits = existing?.bestSplitTimes;
          const mergedSplits =
            incomingSplits && incomingSplits.length > 0
              ? !prevSplits || prevSplits.length === 0
                ? [...incomingSplits]
                : incomingSplits.map((val, idx) =>
                    prevSplits[idx] !== undefined ? Math.min(prevSplits[idx], val) : val
                  )
              : prevSplits;
          const mergedEntry = {
            levelId: currentLevelId,
            unlocked: true,
            completed: true,
            highScore: Math.max(existing?.highScore || 0, finalStats.score),
            bestTime: Math.min(existing?.bestTime ?? 999, elapsedSeconds),
            bestSplitTimes: mergedSplits,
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
          crystals:
            prev.crystals +
            deltaCrystals +
            tutorialRewardCrystals +
            overdriveCrystalBonus,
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
            prev.totalCrystalsCollected +
            deltaCrystals +
            tutorialRewardCrystals +
            overdriveCrystalBonus,
          recentPerformance: nextPerf,
          jitterHistory: nextJitterHistory,
          tutorialCompleted: prev.tutorialCompleted || gameMode === 'tutorial',
          heroMasteryXp: {
            ...(prev.heroMasteryXp || {}),
            [prev.selectedHeroId || 'hero_kael']:
              ((prev.heroMasteryXp || {})[prev.selectedHeroId || 'hero_kael'] || 0) +
              masteryXpGained,
          },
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
              difficulty: finalStats.difficulty || settings.difficulty || 'medium',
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
      activeDuelRival,
      currentLevelConfig.crystalTarget,
      currentLevelConfig.id,
      currentLevelConfig.name,
      currentLevelConfig.parTime,
      currentLevelId,
      duelState,
      elapsedSeconds,
      gameMode,
      selectedHero.name,
      settings.difficulty,
      settings.graphicsQuality,
      cloudUser,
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
    admobManager.recordRewardedCompleted();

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
          coins: prev.coins + 150,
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
          crystals: prev.crystals + 20,
          totalCrystalsCollected: prev.totalCrystalsCollected + 20,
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
    } else if (activeType === 'refresh_daily_quests') {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          dailyChallenges: refreshDailyQuestsViaAdInState(prev.dailyChallenges),
          adsWatched: (prev.adsWatched || 0) + 1,
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateCrystalPickup();
    } else if (activeType === 'spin_double_boost') {
      setSpinDoubleBoostArmed(true);
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'multiplier_token_bundle') {
      setSaveData((prev) => {
        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + 250,
          crystals: prev.crystals + 10,
          totalCrystalsCollected: prev.totalCrystalsCollected + 10,
          multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + 2),
          adsWatched: (prev.adsWatched || 0) + 1,
        };
        saveGameSave(next);
        return next;
      });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'triple_mega_bonus') {
      if (!doubleCoinsClaimed) {
        const bonusCoins = Math.max(0, playerStats.coins * 2);
        setDoubleCoinsClaimed(true);
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            coins: prev.coins + bonusCoins,
            crystals: prev.crystals + 15,
            totalCrystalsCollected: prev.totalCrystalsCollected + 15,
            multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + 1),
            adsWatched: (prev.adsWatched || 0) + 1,
          };
          saveGameSave(next);
          return next;
        });
        soundManager.playVictory();
        vibrationManager.vibrateVictory();
      }
    } else if (activeType === 'battle_pass_xp') {
      setBattlePassState((prev) => {
        const next: BattlePassState = { ...prev, xp: prev.xp + XP_PER_TIER };
        saveBattlePassState(next);
        return next;
      });
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'jackpot_double_up') {
      if (pendingJackpotPrize && !jackpotDoubled) {
        setJackpotDoubled(true);
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            coins: prev.coins + pendingJackpotPrize.coins,
            crystals: prev.crystals + pendingJackpotPrize.crystals,
            totalCrystalsCollected: prev.totalCrystalsCollected + pendingJackpotPrize.crystals,
            multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + pendingJackpotPrize.tokens),
            bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + pendingJackpotPrize.spins,
            adsWatched: (prev.adsWatched || 0) + 1,
          };
          saveGameSave(next);
          return next;
        });
        if (pendingJackpotPrize.passXp > 0) {
          setBattlePassState((prev) => {
            const next: BattlePassState = { ...prev, xp: prev.xp + pendingJackpotPrize.passXp };
            saveBattlePassState(next);
            return next;
          });
        }
        soundManager.playVictory();
        vibrationManager.vibrateVictory();
      }
    } else if (activeType === 'treasure_hint') {
      setTreasureMapState((prev) => {
        const next = revealNextTreasureNode(prev);
        saveDailyTreasureMap(next);
        return next;
      });
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'scratch_card_bonus') {
      setScratchState((prev) => {
        const next: DailyScratchCardState = prev.claimed
          ? {
              ...prev,
              claimed: false,
              tiles: generateScratchCardTiles(),
            }
          : {
              ...prev,
              bonusCardsAvailable: (prev.bonusCardsAvailable || 0) + 1,
            };
        saveDailyScratchState(next);
        return next;
      });
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'ad_ladder_step') {
      const nextStep = getNextAdLadderStep(adRewardsState);
      if (nextStep) {
        setAdRewardsState((prev) => {
          const next: DailyAdRewardsState = {
            ...prev,
            stepsClaimed: Math.min(5, prev.stepsClaimed + 1),
            lifetimeStepsClaimed: prev.lifetimeStepsClaimed + 1,
          };
          saveDailyAdRewardsState(next);
          return next;
        });
        setSaveData((prev) => {
          const next: GameSaveData = {
            ...prev,
            coins: prev.coins + nextStep.coins,
            crystals: prev.crystals + nextStep.crystals,
            totalCrystalsCollected: prev.totalCrystalsCollected + nextStep.crystals,
            bonusSpinsAvailable:
              (prev.bonusSpinsAvailable || 0) + (nextStep.grantsSpinAndScratch ? 1 : 0),
            adsWatched: (prev.adsWatched || 0) + 1,
          };
          saveGameSave(next);
          return next;
        });
        if (nextStep.grantsFreeEgg) {
          const result = hatchSkyPetEgg(skyPetState, 'azure');
          setSkyPetState(result.nextState);
          saveSkyPetState(result.nextState);
        }
        if (nextStep.grantsSpinAndScratch) {
          setScratchState((prev) => {
            const next: DailyScratchCardState = prev.claimed
              ? { ...prev, claimed: false, tiles: generateScratchCardTiles() }
              : { ...prev, bonusCardsAvailable: (prev.bonusCardsAvailable || 0) + 1 };
            saveDailyScratchState(next);
            return next;
          });
        }
        soundManager.playVictory();
        vibrationManager.vibrateVictory();
      }
    } else if (activeType === 'free_pet_egg') {
      if (!adRewardsState.freeEggClaimedToday) {
        const result = hatchSkyPetEgg(skyPetState, 'azure');
        setSkyPetState(result.nextState);
        saveSkyPetState(result.nextState);
        setAdRewardsState((prev) => {
          const next = { ...prev, freeEggClaimedToday: true };
          saveDailyAdRewardsState(next);
          return next;
        });
        setSaveData((prev) => {
          const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
          saveGameSave(next);
          return next;
        });
        soundManager.playPetHatch(result.pet.rarity);
        vibrationManager.vibrateVictory();
      }
    } else if (activeType === 'starter_boost_ad') {
      setAdRewardsState((prev) => {
        const next = { ...prev, starterBoostAdActive: true };
        saveDailyAdRewardsState(next);
        return next;
      });
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playCrystal();
      vibrationManager.vibrateVictory();
    } else if (activeType === 'ad_skip_bundle') {
      setVipState((prev) => {
        const next: VipCalendarState = {
          ...prev,
          adSkipTickets: prev.adSkipTickets + 2,
        };
        saveVipCalendarState(next);
        return next;
      });
      setSaveData((prev) => {
        const next = { ...prev, adsWatched: (prev.adsWatched || 0) + 1 };
        saveGameSave(next);
        return next;
      });
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    }
  }, [
    adRewardsState,
    currentLevelId,
    doubleCoinsClaimed,
    jackpotDoubled,
    pendingJackpotPrize,
    playerStats.coins,
    rewardModalType,
    skyPetState,
    startNewRun,
  ]);

  const handleUseAdSkipTicket = useCallback(() => {
    if (vipState.adSkipTickets <= 0) return;
    setVipState((prev) => {
      const next: VipCalendarState = {
        ...prev,
        adSkipTickets: Math.max(0, prev.adSkipTickets - 1),
      };
      saveVipCalendarState(next);
      return next;
    });
    handleRewardModalComplete();
  }, [handleRewardModalComplete, vipState.adSkipTickets]);

  const handleSpinWin = useCallback(
    (reward: SpinReward, usedFreeSpin: boolean) => {
      setSpinDoubleBoostArmed(false);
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
      const prevInv = prev.boosterInventory || { shield: 0, magnet: 0, multiplier: 0 };
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        boosterInventory: result.rewardBoosterId
          ? {
              ...prevInv,
              [result.rewardBoosterId]: (prevInv[result.rewardBoosterId] || 0) + 1,
            }
          : prevInv,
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

  const handleRerollDailyQuestWithCurrency = useCallback(
    (challengeId: string, currency: 'coins' | 'crystals') => {
      let didReroll = false;
      setSaveData((prev) => {
        const result = rerollDailyQuestWithCurrency(prev.dailyChallenges, challengeId, currency);
        if (!result) return prev;
        if (prev.coins < result.costCoins || prev.crystals < result.costCrystals) return prev;
        didReroll = true;
        const next: GameSaveData = {
          ...prev,
          coins: prev.coins - result.costCoins,
          crystals: prev.crystals - result.costCrystals,
          dailyChallenges: result.nextState,
        };
        saveGameSave(next);
        return next;
      });
      if (didReroll) {
        soundManager.playLaneShift();
        vibrationManager.vibrateCoinPickup();
      }
    },
    []
  );

  const handleClaimInstantSupply = useCallback((kind: 'crystals' | 'booster') => {
    let didClaim = false;
    setSaveData((prev) => {
      const result = claimDailyInstantSupplyInState(prev.dailyChallenges, kind);
      if (!result) return prev;
      didClaim = true;
      const prevInv = prev.boosterInventory || { shield: 0, magnet: 0, multiplier: 0 };
      const next: GameSaveData = {
        ...prev,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        boosterInventory: result.rewardBoosterId
          ? {
              ...prevInv,
              [result.rewardBoosterId]: (prevInv[result.rewardBoosterId] || 0) + 1,
            }
          : prevInv,
        dailyChallenges: result.nextState,
      };
      saveGameSave(next);
      return next;
    });
    if (didClaim) {
      soundManager.playCrystal();
      vibrationManager.vibrateCrystalPickup();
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

  const handleClaimQuestStreakTier = useCallback((daysTier: 3 | 7) => {
    setSaveData((prev) => {
      const result = claimDailyQuestStreakRewardInState(prev.dailyChallenges, daysTier);
      if (!result) return prev;
      const prevInv = prev.boosterInventory || { shield: 0, magnet: 0, multiplier: 0 };
      const next: GameSaveData = {
        ...prev,
        coins: prev.coins + result.rewardCoins,
        crystals: prev.crystals + result.rewardCrystals,
        totalCrystalsCollected: prev.totalCrystalsCollected + result.rewardCrystals,
        bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + result.rewardSpins,
        boosterInventory: {
          ...prevInv,
          [result.rewardBoosterId]: (prevInv[result.rewardBoosterId] || 0) + 1,
        },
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

  const handleRecordAcademyResult = useCallback(
    (update: {
      rewardCoins: number;
      rewardCrystals: number;
      bestReactionMs?: number | null;
      reactionCompleted?: boolean;
      decoderStreak?: number;
      decoderCorrectDelta?: number;
      rhythmScore?: number;
    }) => {
      setSaveData((prev) => {
        const cur = prev.academyStats || {
          bestReactionMs: null,
          reactionSessionsCompleted: 0,
          decoderBestStreak: 0,
          decoderCorrectTotal: 0,
          rhythmBestScore: 0,
          drillsCompleted: 0,
        };
        const nextBestMs =
          typeof update.bestReactionMs === 'number' && update.bestReactionMs > 0
            ? cur.bestReactionMs === null
              ? update.bestReactionMs
              : Math.min(cur.bestReactionMs, update.bestReactionMs)
            : cur.bestReactionMs;

        const next: GameSaveData = {
          ...prev,
          coins: prev.coins + update.rewardCoins,
          crystals: prev.crystals + update.rewardCrystals,
          totalCrystalsCollected: prev.totalCrystalsCollected + update.rewardCrystals,
          academyStats: {
            bestReactionMs: nextBestMs,
            reactionSessionsCompleted:
              cur.reactionSessionsCompleted + (update.reactionCompleted ? 1 : 0),
            decoderBestStreak: Math.max(cur.decoderBestStreak, update.decoderStreak || 0),
            decoderCorrectTotal:
              cur.decoderCorrectTotal + (update.decoderCorrectDelta || 0),
            rhythmBestScore: Math.max(cur.rhythmBestScore, update.rhythmScore || 0),
            drillsCompleted: cur.drillsCompleted + 1,
          },
        };
        saveGameSave(next);
        return next;
      });
    },
    []
  );

  const handleToggleMute = useCallback(() => {
    updateSettings((prev) => ({ ...prev, isMuted: !prev.isMuted }));
  }, [updateSettings]);

  const handleCycleAtmosphere = useCallback(() => {
    setCycleAtmosphereToken((t) => t + 1);
  }, []);

  const handleMainMenuNavigate = useCallback((state: GameState) => {
    if (state === 'settings') {
      settingsReturnStateRef.current = 'menu';
    }
    if (state === 'cloud_sync') {
      cloudReturnStateRef.current = 'menu';
    }
    if (state === 'level_select') {
      admobManager.triggerMenuTransitionInterstitial();
    }
    setGameState(state);
  }, []);

  const handleCloudSignIn = useCallback(async () => {
    try {
      setCloudSyncStatus('syncing');
      setCloudStatusMessage('Opening Google Sign-In...');
      await signInWithGoogleForCloud();
    } catch (err) {
      setCloudSyncStatus('error');
      const msg = err instanceof Error ? err.message : '';
      setCloudStatusMessage(
        msg.includes('popup')
          ? 'Popup blocked or closed. Please allow popups and try again.'
          : 'Google Sign-In did not complete. Please try again.'
      );
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    try {
      await signOutFromCloud();
      setCloudSnapshot(null);
      setCloudSyncStatus('idle');
      setCloudStatusMessage('Signed out of Cloud Sync.');
    } catch {
      setCloudSyncStatus('error');
      setCloudStatusMessage('Failed to sign out cleanly.');
    }
  }, []);

  const handleToggleAutoSync = useCallback(() => {
    setCloudMeta((prev) => {
      const next: CloudSyncMeta = {
        ...prev,
        autoSyncEnabled: !prev.autoSyncEnabled,
      };
      saveCloudSyncMeta(next);
      return next;
    });
  }, []);

  const handleRefreshCloud = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    setCloudStatusMessage('Fetching cloud backup...');
    try {
      const snap = await fetchCloudSave(cloudUser.uid);
      setCloudSnapshot(snap);
      setCloudSyncStatus(snap ? 'synced' : 'idle');
      setCloudStatusMessage(
        snap ? `Cloud backup loaded (${snap.deviceName}).` : 'No cloud backup exists yet.'
      );
    } catch {
      setCloudSyncStatus('error');
      setCloudStatusMessage('Could not reach Cloud Sync right now.');
    }
  }, [cloudUser]);

  const handleSmartMergeSync = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    setCloudStatusMessage('Merging local & cloud progress...');
    try {
      const remote = await fetchCloudSave(cloudUser.uid);
      const merged = remote ? mergeSavesSmart(saveDataRef.current, remote.saveData) : saveDataRef.current;
      saveGameSave(merged);
      setSaveData(merged);
      setLeaderboardEntries(loadLeaderboardEntries(merged));
      const uploaded = await uploadCloudSave(cloudUser, merged);
      lastSyncedSignatureRef.current = computeSaveSignature(merged);
      setCloudSnapshot(uploaded);
      const nextMeta: CloudSyncMeta = {
        ...cloudMeta,
        lastSyncedAtMs: uploaded.updatedAtMs,
        lastSyncedDevice: uploaded.deviceName,
      };
      saveCloudSyncMeta(nextMeta);
      setCloudMeta(nextMeta);
      setCloudSyncStatus('synced');
      setCloudStatusMessage('Smart Merge complete! Best progress synced to cloud & device.');
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    } catch {
      setCloudSyncStatus('error');
      setCloudStatusMessage('Smart Merge failed. Please check network and retry.');
    }
  }, [cloudMeta, cloudUser, computeSaveSignature]);

  const handleUploadLocalToCloud = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    setCloudStatusMessage('Uploading local save to cloud...');
    try {
      const uploaded = await uploadCloudSave(cloudUser, saveDataRef.current);
      lastSyncedSignatureRef.current = computeSaveSignature(saveDataRef.current);
      setCloudSnapshot(uploaded);
      const nextMeta: CloudSyncMeta = {
        ...cloudMeta,
        lastSyncedAtMs: uploaded.updatedAtMs,
        lastSyncedDevice: uploaded.deviceName,
      };
      saveCloudSyncMeta(nextMeta);
      setCloudMeta(nextMeta);
      setCloudSyncStatus('synced');
      setCloudStatusMessage('Local save uploaded to cloud successfully!');
      soundManager.playCrystal();
      vibrationManager.vibrateVictory();
    } catch {
      setCloudSyncStatus('error');
      setCloudStatusMessage('Upload failed. Please retry.');
    }
  }, [cloudMeta, cloudUser, computeSaveSignature]);

  const handleRestoreCloudToLocal = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    setCloudStatusMessage('Restoring cloud save to this device...');
    try {
      const remote = await fetchCloudSave(cloudUser.uid);
      if (!remote) {
        setCloudSyncStatus('idle');
        setCloudStatusMessage('No cloud backup available to restore.');
        return;
      }
      saveGameSave(remote.saveData);
      setSaveData(remote.saveData);
      setLeaderboardEntries(loadLeaderboardEntries(remote.saveData));
      lastSyncedSignatureRef.current = computeSaveSignature(remote.saveData);
      setCloudSnapshot(remote);
      const nextMeta: CloudSyncMeta = {
        ...cloudMeta,
        lastSyncedAtMs: remote.updatedAtMs,
        lastSyncedDevice: remote.deviceName,
      };
      saveCloudSyncMeta(nextMeta);
      setCloudMeta(nextMeta);
      setCloudSyncStatus('synced');
      setCloudStatusMessage(`Restored progress from ${remote.deviceName}!`);
      soundManager.playVictory();
      vibrationManager.vibrateVictory();
    } catch {
      setCloudSyncStatus('error');
      setCloudStatusMessage('Restore failed. Please check connection and retry.');
    }
  }, [cloudMeta, cloudUser, computeSaveSignature]);

  const handleStartHeadstartModal = useCallback(() => setRewardModalType('headstart'), []);
  const handleWatchFreeCoinsModal = useCallback(() => setRewardModalType('free_coins'), []);
  const handleWatchFreeCrystalsModal = useCallback(() => setRewardModalType('free_crystals'), []);
  const handleWatchMysteryCrateModal = useCallback(() => setRewardModalType('mystery_crate'), []);
  const handleRewardModalCancel = useCallback(() => setRewardModalType(null), []);
  const handleBannerOpenRewarded = useCallback((rewardType: 'free_coins' | 'free_crystals') => {
    setRewardModalType(rewardType);
  }, []);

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
        bestSplits={currentBestSplits}
        heroMasteryMods={activeHeroMastery.modifiers}
        selectedDrone={selectedDrone}
        customNeonColors={customNeonColors}
        relicMods={relicMods}
        worldThemeId={worldThemeId}
        selectedSkyPet={selectedSkyPet}
        skyPetLevel={selectedSkyPetLevel}
        skyPetMods={skyPetMods}
        ultimateCfg={ultimateCfg}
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
            onToggleMute={handleToggleMute}
            onPause={handlePause}
            onCycleAtmosphere={handleCycleAtmosphere}
            onSkipTutorial={gameMode === 'tutorial' ? handleSkipTutorial : undefined}
            onTriggerUltimate={() => {
              inputStateRef.current.ultimatePressed = true;
            }}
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
              invertTouchControls={Boolean(settings.invertTouchControls)}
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
          onStartWithHeadstart={handleStartHeadstartModal}
          onWatchFreeCoinsAd={handleWatchFreeCoinsModal}
          onWatchFreeCrystalsAd={handleWatchFreeCrystalsModal}
          onWatchMysteryCrateAd={handleWatchMysteryCrateModal}
          onNavigate={handleMainMenuNavigate}
          coins={saveData.coins}
          crystals={saveData.crystals}
          dailyClaimableCount={dailyClaimableCount}
          dailyStreak={syncedDailyState.loginStreak}
          dailyBonusClaimed={syncedDailyState.dailyBonusClaimed}
          spinAvailableCount={spinAvailableCount}
          highestUnlockedLevel={saveData.highestUnlockedLevel || 1}
          selectedHeroName={selectedHero.name}
          selectedTrailName={selectedTrail.name}
          heroMastery={activeHeroMastery}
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
          cloudConnected={Boolean(cloudUser)}
          cloudSyncStatus={cloudSyncStatus}
          overdriveEnabled={overdriveEnabled}
          onToggleOverdrive={handleToggleOverdrive}
          difficulty={settings.difficulty || 'medium'}
          onChangeDifficulty={(difficulty) =>
            updateSettings((prev) => ({ ...prev, difficulty }))
          }
          multiplierTokens={saveData.multiplierTokens || 0}
          raidUnclaimedCount={raidUnclaimedCount}
          dailyRaidTitle={todayRaidBoss.title}
          battlePassUnclaimedCount={battlePassProgress.unclaimedTotal}
          battlePassTier={battlePassProgress.currentTier}
          treasureUnclaimedCount={treasureUnclaimedCount}
          clanUnclaimedCount={clanUnclaimedCount}
          scratchCardReady={scratchCardReady}
          equippedRelicCount={equippedRelicCount}
          worldThemeLabel={worldThemePreset.name}
          skyPetOwnedCount={skyPetOwnedCount}
          equippedUltimateName={equippedUltimateDef.name}
          unclaimedAdCount={unclaimedAdCount}
          starterBoostAdActive={adRewardsState.starterBoostAdActive}
          duelStreak={duelState.winStreak}
          vipClaimReady={vipClaimReady}
          adSkipTickets={vipState.adSkipTickets}
          useMultiplierToken={useMultiplierToken}
          onToggleUseMultiplierToken={handleToggleUseMultiplierToken}
          onWatchMultiplierTokenAd={() => setRewardModalType('multiplier_token_bundle')}
        />
      )}

      {/* Lucky Sky Wheel Modal */}
      {gameState === 'lucky_spin' && (
        <LuckySpinModal
          freeSpinAvailable={freeSpinAvailable}
          bonusSpinsAvailable={saveData.bonusSpinsAvailable || 0}
          doubleBoostArmed={spinDoubleBoostArmed}
          onSpinWin={handleSpinWin}
          onWatchAdForSpin={() => setRewardModalType('extra_spin')}
          onWatchAdForDoubleBoost={() => setRewardModalType('spin_double_boost')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Rotating Daily Raid Boss & Guild Contribution Leaderboard Modal */}
      {gameState === 'daily_raid' && (
        <DailyRaidBossModal
          raidState={raidState}
          playerName={cloudUser?.displayName || selectedHero.name.split('·')[0].trim()}
          selectedHeroId={saveData.selectedHeroId}
          cloudConnected={Boolean(cloudUser)}
          onSelectGuild={(guildId: RaidGuildId) => {
            setRaidState((prev) => {
              const next: LocalRaidState = { ...prev, guildId };
              saveLocalRaidState(next);
              void syncRaidContributionToCloud(
                next,
                cloudUser?.displayName || selectedHero.name,
                saveData.selectedHeroId
              );
              return next;
            });
          }}
          onClaimMilestone={(milestoneId: string) => {
            const ms = RAID_REWARD_MILESTONES.find((m) => m.id === milestoneId);
            if (!ms) return;
            setRaidState((prev) => {
              if (
                prev.todayDamage < ms.damageRequired ||
                prev.claimedMilestoneIds.includes(milestoneId)
              ) {
                return prev;
              }
              const nextRelics =
                ms.grantsMythicRelic && !prev.unlockedRelics.includes(todayRaidBoss.mythicRelicId)
                  ? [...prev.unlockedRelics, todayRaidBoss.mythicRelicId]
                  : prev.unlockedRelics;
              const next: LocalRaidState = {
                ...prev,
                claimedMilestoneIds: [...prev.claimedMilestoneIds, milestoneId],
                unlockedRelics: nextRelics,
              };
              saveLocalRaidState(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + ms.coins,
                crystals: prev.crystals + ms.crystals,
                bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + ms.spins,
                multiplierTokens: (prev.multiplierTokens || 0) + ms.tokens,
              };
              saveGameSave(next);
              return next;
            });
            soundManager.playVictory();
          }}
          onLaunchRaid={() => startNewRun('adventure', DAILY_RAID_LEVEL_ID)}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Seasonal Battle Pass Modal (Season 1: Astral Zenith) */}
      {gameState === 'battle_pass' && (
        <BattlePassModal
          state={battlePassState}
          crystals={saveData.crystals}
          onUnlockMythic={() => {
            if (battlePassState.mythicUnlocked || saveData.crystals < MYTHIC_PASS_COST_CRYSTALS) {
              return;
            }
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                crystals: Math.max(0, prev.crystals - MYTHIC_PASS_COST_CRYSTALS),
              };
              saveGameSave(next);
              return next;
            });
            setBattlePassState((prev) => {
              const next: BattlePassState = { ...prev, mythicUnlocked: true };
              saveBattlePassState(next);
              return next;
            });
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onClaimTier={(tier: number, track: 'free' | 'mythic') => {
            const tierDef = BATTLE_PASS_TIERS.find((t) => t.tier === tier);
            if (!tierDef || tier > battlePassProgress.currentTier) return;
            if (track === 'mythic' && !battlePassState.mythicUnlocked) return;
            const claimedArr =
              track === 'free' ? battlePassState.claimedFreeTiers : battlePassState.claimedMythicTiers;
            if (claimedArr.includes(tier)) return;
            const reward: BattlePassReward =
              track === 'free' ? tierDef.freeReward : tierDef.mythicReward;
            setBattlePassState((prev) => {
              const next: BattlePassState = {
                ...prev,
                claimedFreeTiers:
                  track === 'free' ? [...prev.claimedFreeTiers, tier] : prev.claimedFreeTiers,
                claimedMythicTiers:
                  track === 'mythic' ? [...prev.claimedMythicTiers, tier] : prev.claimedMythicTiers,
                unlockedBadges:
                  reward.kind === 'badge' && !prev.unlockedBadges.includes(reward.label)
                    ? [...prev.unlockedBadges, reward.label]
                    : prev.unlockedBadges,
              };
              saveBattlePassState(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: reward.kind === 'coins' ? prev.coins + reward.amount : prev.coins,
                crystals:
                  reward.kind === 'crystals' || reward.kind === 'badge'
                    ? prev.crystals + reward.amount
                    : prev.crystals,
                totalCrystalsCollected:
                  reward.kind === 'crystals' || reward.kind === 'badge'
                    ? prev.totalCrystalsCollected + reward.amount
                    : prev.totalCrystalsCollected,
                bonusSpinsAvailable:
                  reward.kind === 'spins'
                    ? (prev.bonusSpinsAvailable || 0) + reward.amount
                    : prev.bonusSpinsAvailable,
                multiplierTokens:
                  reward.kind === 'tokens'
                    ? Math.min(999, (prev.multiplierTokens || 0) + reward.amount)
                    : prev.multiplierTokens,
              };
              saveGameSave(next);
              return next;
            });
            soundManager.playCrystal();
          }}
          onClaimAll={() => {
            let addCoins = 0;
            let addCrystals = 0;
            let addSpins = 0;
            let addTokens = 0;
            const newFree: number[] = [...battlePassState.claimedFreeTiers];
            const newMythic: number[] = [...battlePassState.claimedMythicTiers];
            const newBadges: string[] = [...battlePassState.unlockedBadges];
            const apply = (reward: BattlePassReward) => {
              if (reward.kind === 'coins') addCoins += reward.amount;
              else if (reward.kind === 'crystals') addCrystals += reward.amount;
              else if (reward.kind === 'spins') addSpins += reward.amount;
              else if (reward.kind === 'tokens') addTokens += reward.amount;
              else if (reward.kind === 'badge') {
                addCrystals += reward.amount;
                if (!newBadges.includes(reward.label)) newBadges.push(reward.label);
              }
            };
            for (const t of BATTLE_PASS_TIERS) {
              if (t.tier > battlePassProgress.currentTier) continue;
              if (!newFree.includes(t.tier)) {
                newFree.push(t.tier);
                apply(t.freeReward);
              }
              if (battlePassState.mythicUnlocked && !newMythic.includes(t.tier)) {
                newMythic.push(t.tier);
                apply(t.mythicReward);
              }
            }
            if (addCoins === 0 && addCrystals === 0 && addSpins === 0 && addTokens === 0) return;
            setBattlePassState((prev) => {
              const next: BattlePassState = {
                ...prev,
                claimedFreeTiers: newFree,
                claimedMythicTiers: newMythic,
                unlockedBadges: newBadges,
              };
              saveBattlePassState(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + addCoins,
                crystals: prev.crystals + addCrystals,
                totalCrystalsCollected: prev.totalCrystalsCollected + addCrystals,
                bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + addSpins,
                multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + addTokens),
              };
              saveGameSave(next);
              return next;
            });
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onWatchXpBoostAd={() => setRewardModalType('battle_pass_xp')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Boss Victory Jackpot Wheel Modal */}
      {showJackpotWheel && (
        <BossJackpotWheelModal
          bossTitle={jackpotBossTitle}
          doubled={jackpotDoubled}
          onPrizeWon={(prize: JackpotPrize) => {
            setPendingJackpotPrize(prize);
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + prize.coins,
                crystals: prev.crystals + prize.crystals,
                totalCrystalsCollected: prev.totalCrystalsCollected + prize.crystals,
                multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + prize.tokens),
                bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + prize.spins,
              };
              saveGameSave(next);
              return next;
            });
            if (prize.passXp > 0) {
              setBattlePassState((prev) => {
                const next: BattlePassState = { ...prev, xp: prev.xp + prize.passXp };
                saveBattlePassState(next);
                return next;
              });
            }
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onWatchAdDoubleUp={(prize: JackpotPrize) => {
            setPendingJackpotPrize(prize);
            setRewardModalType('jackpot_double_up');
          }}
          onClose={() => {
            setShowJackpotWheel(false);
            setPendingJackpotPrize(null);
            setJackpotDoubled(false);
          }}
        />
      )}

      {/* Player Profile Badge Wall & Trophy Showcase */}
      {gameState === 'profile' && (
        <PlayerProfileModal
          callsign={playerCallsign || selectedHero.name.split('·')[0].trim()}
          heroName={selectedHero.name}
          droneName={selectedSkyPet ? selectedSkyPet.name : 'None Equipped'}
          highestUnlockedLevel={saveData.highestUnlockedLevel || 1}
          totalRuns={saveData.totalRuns || 0}
          totalDistance={Math.max(
            saveData.endlessBestDistance || 0,
            syncedDailyState.dailyCheckpoint?.bestSingleRunDistance || 0
          )}
          highScore={Math.max(
            saveData.endlessHighScore || 0,
            saveData.bossRushHighScore || 0,
            ...saveData.levelProgress.map((lp) => lp.highScore || 0)
          )}
          bossesDefeated={Math.max(
            raidState.lifetimeDefeats || 0,
            saveData.bossRushBestCount || 0
          )}
          loginStreak={syncedDailyState.loginStreak}
          crystals={saveData.crystals}
          battlePassTier={battlePassProgress.currentTier}
          mythicPassUnlocked={battlePassState.mythicUnlocked}
          unlockedPassBadges={battlePassState.unlockedBadges}
          unlockedRaidRelics={raidState.unlockedRelics}
          unlockedDroneCount={skyPetOwnedCount}
          totalDroneCount={SKY_PET_DEFINITIONS.length}
          onOpenBattlePass={() => setGameState('battle_pass')}
          onOpenArmory={() => setGameState('shop')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Daily Secret Sky Treasure Map */}
      {gameState === 'treasure_map' && (
        <TreasureMapModal
          state={treasureMapState}
          onClaimNode={(nodeId: string) => {
            const targetNode = treasureMapState.nodes.find((n) => n.id === nodeId);
            if (!targetNode || targetNode.claimed || targetNode.progress < targetNode.target) {
              return;
            }
            setTreasureMapState((prev) => {
              const next: DailyTreasureMapState = {
                ...prev,
                nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, claimed: true } : n)),
              };
              saveDailyTreasureMap(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + targetNode.rewardCoins,
                crystals: prev.crystals + targetNode.rewardCrystals,
                totalCrystalsCollected: prev.totalCrystalsCollected + targetNode.rewardCrystals,
                bonusSpinsAvailable:
                  (prev.bonusSpinsAvailable || 0) + (targetNode.rewardSpins || 0),
                multiplierTokens: Math.min(
                  999,
                  (prev.multiplierTokens || 0) + (targetNode.rewardTokens || 0)
                ),
              };
              saveGameSave(next);
              return next;
            });
            if (targetNode.rewardPassXp > 0) {
              setBattlePassState((prev) => {
                const next: BattlePassState = { ...prev, xp: prev.xp + targetNode.rewardPassXp };
                saveBattlePassState(next);
                return next;
              });
            }
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onWatchHintAd={() => setRewardModalType('treasure_hint')}
          onPlayNow={() => startNewRun('adventure', saveData.highestUnlockedLevel || 1)}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Guild Clans & Weekly Co-Op Missions */}
      {gameState === 'guild_clans' && (
        <GuildClansModal
          clanState={guildClanState}
          playerName={playerCallsign || selectedHero.name.split('·')[0].trim()}
          onSwitchClan={(guildId: RaidGuildId) => {
            setGuildClanState((prev) => {
              const next = switchGuildClan(prev, guildId);
              saveGuildClanState(next);
              return next;
            });
            setRaidState((prev) => {
              const next: LocalRaidState = { ...prev, guildId };
              saveLocalRaidState(next);
              return next;
            });
            soundManager.playUiClick();
          }}
          onClaimMission={(missionId: string) => {
            const target = guildClanState.missions.find((m) => m.id === missionId);
            if (
              !target ||
              target.claimed ||
              target.playerContribution + target.clanmateBaseContribution < target.target
            ) {
              return;
            }
            setGuildClanState((prev) => {
              const next: GuildClanState = {
                ...prev,
                missions: prev.missions.map((m) =>
                  m.id === missionId ? { ...m, claimed: true } : m
                ),
              };
              saveGuildClanState(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + target.rewardCoins,
                crystals: prev.crystals + target.rewardCrystals,
                totalCrystalsCollected: prev.totalCrystalsCollected + target.rewardCrystals,
                multiplierTokens: Math.min(
                  999,
                  (prev.multiplierTokens || 0) + (target.rewardTokens || 0)
                ),
              };
              saveGameSave(next);
              return next;
            });
            if (target.rewardPassXp > 0) {
              setBattlePassState((prev) => {
                const next: BattlePassState = { ...prev, xp: prev.xp + target.rewardPassXp };
                saveBattlePassState(next);
                return next;
              });
            }
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onPlayNow={() => startNewRun('adventure', saveData.highestUnlockedLevel || 1)}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Daily Lucky Scratch Card */}
      {gameState === 'scratch_card' && (
        <ScratchCardModal
          state={scratchState}
          onScratchTile={(tileIdx: number) => {
            setScratchState((prev) => {
              const next: DailyScratchCardState = {
                ...prev,
                tiles: prev.tiles.map((t) =>
                  t.index === tileIdx ? { ...t, revealed: true } : t
                ),
              };
              saveDailyScratchState(next);
              return next;
            });
            soundManager.playCoin();
            vibrationManager.vibrateCoinPickup();
          }}
          onScratchAll={() => {
            setScratchState((prev) => {
              const next: DailyScratchCardState = {
                ...prev,
                tiles: prev.tiles.map((t) => ({ ...t, revealed: true })),
              };
              saveDailyScratchState(next);
              return next;
            });
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          }}
          onClaimCard={() => {
            if (scratchState.claimed || !scratchState.tiles.every((t) => t.revealed)) return;
            const loot = calculateScratchLoot(scratchState.tiles);
            setScratchState((prev) => {
              const next: DailyScratchCardState = {
                ...prev,
                claimed: true,
                freeCardUsedToday: true,
                cardsCompletedToday: prev.cardsCompletedToday + 1,
              };
              saveDailyScratchState(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + loot.coins,
                crystals: prev.crystals + loot.crystals,
                totalCrystalsCollected: prev.totalCrystalsCollected + loot.crystals,
                multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + loot.tokens),
              };
              saveGameSave(next);
              return next;
            });
            if (loot.passXp > 0) {
              setBattlePassState((prev) => {
                const next: BattlePassState = { ...prev, xp: prev.xp + loot.passXp };
                saveBattlePassState(next);
                return next;
              });
            }
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onStartBonusCard={() => {
            if (scratchState.bonusCardsAvailable <= 0) return;
            setScratchState((prev) => {
              const next: DailyScratchCardState = {
                ...prev,
                bonusCardsAvailable: Math.max(0, prev.bonusCardsAvailable - 1),
                claimed: false,
                tiles: generateScratchCardTiles(),
              };
              saveDailyScratchState(next);
              return next;
            });
            soundManager.playCrystal();
          }}
          onWatchAdForCard={() => setRewardModalType('scratch_card_bonus')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Passive Relic Forge Modal */}
      {gameState === 'relic_forge' && (
        <RelicForgeModal
          relicState={relicState}
          coins={saveData.coins}
          crystals={saveData.crystals}
          onCraftOrUpgrade={(relicId: RelicId) => {
            const def = RELIC_DEFINITIONS.find((r) => r.id === relicId);
            if (!def) return;
            const currentTier = relicState.relicTiers[relicId] || 0;
            const step = getCraftOrUpgradeCost(def, currentTier);
            if (!step) return;
            if (saveData.coins < step.coins || saveData.crystals < step.crystals) return;

            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: Math.max(0, prev.coins - step.coins),
                crystals: Math.max(0, prev.crystals - step.crystals),
              };
              saveGameSave(next);
              return next;
            });
            setRelicState((prev) => {
              const nextSlots: [RelicId | null, RelicId | null] = [...prev.equippedSlotIds] as [
                RelicId | null,
                RelicId | null
              ];
              if (!nextSlots.includes(relicId)) {
                if (nextSlots[0] === null) nextSlots[0] = relicId;
                else if (nextSlots[1] === null) nextSlots[1] = relicId;
              }
              const next: RelicForgeState = {
                relicTiers: {
                  ...prev.relicTiers,
                  [relicId]: step.nextTier,
                },
                equippedSlotIds: nextSlots,
              };
              saveRelicForgeState(next);
              return next;
            });
            soundManager.playCrystal();
            vibrationManager.vibrateCrystalPickup();
          }}
          onEquipToSlot={(slotIndex: 0 | 1, relicId: RelicId) => {
            if ((relicState.relicTiers[relicId] || 0) < 1) return;
            setRelicState((prev) => {
              const nextSlots: [RelicId | null, RelicId | null] = [...prev.equippedSlotIds] as [
                RelicId | null,
                RelicId | null
              ];
              const otherSlot: 0 | 1 = slotIndex === 0 ? 1 : 0;
              if (nextSlots[otherSlot] === relicId) {
                nextSlots[otherSlot] = nextSlots[slotIndex];
              }
              nextSlots[slotIndex] = relicId;
              const next: RelicForgeState = { ...prev, equippedSlotIds: nextSlots };
              saveRelicForgeState(next);
              return next;
            });
            soundManager.playLaneShift();
          }}
          onUnequipSlot={(slotIndex: 0 | 1) => {
            setRelicState((prev) => {
              const nextSlots: [RelicId | null, RelicId | null] = [...prev.equippedSlotIds] as [
                RelicId | null,
                RelicId | null
              ];
              nextSlots[slotIndex] = null;
              const next: RelicForgeState = { ...prev, equippedSlotIds: nextSlots };
              saveRelicForgeState(next);
              return next;
            });
          }}
          onClose={() => setGameState('menu')}
        />
      )}

      {/* Selectable 3D World Themes Modal */}
      {gameState === 'world_theme' && (
        <WorldThemeModal
          selectedThemeId={worldThemeId}
          onSelectTheme={(nextTheme) => {
            setWorldThemeId(nextTheme);
            saveSelectedWorldTheme(nextTheme);
            soundManager.playCrystal();
          }}
          onClose={() => setGameState('menu')}
        />
      )}

      {/* Flying Sky Pet Hatchery Modal */}
      {gameState === 'pet_hatchery' && (
        <PetHatcheryModal
          coins={saveData.coins}
          crystals={saveData.crystals}
          petState={skyPetState}
          onUpdatePetState={(next) => {
            setSkyPetState(next);
            saveSkyPetState(next);
          }}
          onSpendCurrency={handleSpendSharedCurrency}
          onWatchFreeEggAd={() => setRewardModalType('free_pet_egg')}
          freeEggAdReady={!adRewardsState.freeEggClaimedToday}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Daily 5-Step Ad Reward Chest Ladder Modal */}
      {gameState === 'ad_ladder' && (
        <AdRewardLadderModal
          adRewardsState={adRewardsState}
          coins={saveData.coins}
          crystals={saveData.crystals}
          onWatchNextLadderStep={() => setRewardModalType('ad_ladder_step')}
          onWatchStarterBoostAd={() => setRewardModalType('starter_boost_ad')}
          onWatchFreeEggAd={() => setRewardModalType('free_pet_egg')}
          onWatchMysteryCrateAd={handleWatchMysteryCrateModal}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Live Multiplayer Ghost Duel Arena Modal */}
      {gameState === 'ghost_duel' && (
        <GhostDuelModal
          duelState={duelState}
          coins={saveData.coins}
          crystals={saveData.crystals}
          onStartDuel={(rival: DuelRivalProfile) => {
            setActiveDuelRival(rival);
            startNewRun('adventure', rival.targetLevelId);
          }}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Monthly VIP Reward Calendar Modal */}
      {gameState === 'vip_calendar' && (
        <VipCalendarModal
          vipState={vipState}
          coins={saveData.coins}
          crystals={saveData.crystals}
          onClaimDay={(reward: VipDayReward) => {
            const today = getTodayKey();
            setVipState((prev) => {
              if (prev.claimedDays.includes(reward.day) || prev.lastClaimDateKey === today) {
                return prev;
              }
              const next: VipCalendarState = {
                ...prev,
                claimedDays: [...prev.claimedDays, reward.day],
                lastClaimDateKey: today,
                adSkipTickets: prev.adSkipTickets + reward.adSkips,
              };
              saveVipCalendarState(next);
              return next;
            });
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: prev.coins + reward.coins,
                crystals: prev.crystals + reward.crystals,
                totalCrystalsCollected: prev.totalCrystalsCollected + reward.crystals,
                bonusSpinsAvailable: (prev.bonusSpinsAvailable || 0) + (reward.spins || 0),
                multiplierTokens: Math.min(999, (prev.multiplierTokens || 0) + (reward.tokens || 0)),
              };
              saveGameSave(next);
              return next;
            });
            if (reward.scratchCards && reward.scratchCards > 0) {
              setScratchState((prev) => {
                const next: DailyScratchCardState = prev.claimed
                  ? { ...prev, claimed: false, tiles: generateScratchCardTiles() }
                  : {
                      ...prev,
                      bonusCardsAvailable: (prev.bonusCardsAvailable || 0) + reward.scratchCards!,
                    };
                saveDailyScratchState(next);
                return next;
              });
            }
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          onWatchAdForSkipTicket={() => setRewardModalType('ad_skip_bundle')}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Active Ultimate Ability Deck Modal */}
      {gameState === 'ultimate_deck' && (
        <UltimateDeckModal
          coins={saveData.coins}
          crystals={saveData.crystals}
          ultimateState={ultimateState}
          onUpdateUltimateState={(next) => {
            setUltimateState(next);
            saveUltimateDeckState(next);
          }}
          onSpendCurrency={handleSpendSharedCurrency}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Daily Challenges, Achievements, Login Calendar & Weekly Bounties Modal */}
      {gameState === 'daily_challenges' && (
        <DailyChallengesModal
          dailyState={syncedDailyState}
          unlockedArmors={saveData.unlockedArmors}
          coins={saveData.coins}
          crystals={saveData.crystals}
          onClaimDailyBonus={handleClaimDailyBonus}
          onClaimDailyCheckpoint={handleClaimDailyCheckpoint}
          onClaimChallengeReward={handleClaimChallengeReward}
          onClaimDailyQuestMilestone={handleClaimDailyQuestMilestone}
          onClaimQuestStreakTier={handleClaimQuestStreakTier}
          onClaimAchievementTier={handleClaimAchievementTier}
          onClaimWeeklyBounty={handleClaimWeeklyBounty}
          onClaimStreakMilestone={handleClaimStreakMilestone}
          onSelectVanityAura={handleSelectVanityAura}
          onRefreshMiniMissions={handleRefreshMiniMissions}
          onRerollDailyQuest={handleRerollDailyQuest}
          onRerollDailyQuestWithCurrency={handleRerollDailyQuestWithCurrency}
          onWatchRefreshQuestsAd={() => setRewardModalType('refresh_daily_quests')}
          onClaimInstantSupply={handleClaimInstantSupply}
          onBack={() => setGameState('menu')}
        />
      )}

      {/* Level Select Modal */}
      {gameState === 'level_select' && (
        <LevelSelectModal
          progressList={saveData.levelProgress}
          highestUnlockedLevel={saveData.highestUnlockedLevel || 1}
          difficulty={settings.difficulty || 'medium'}
          onChangeDifficulty={(difficulty) =>
            updateSettings((prev) => ({ ...prev, difficulty }))
          }
          onSelectLevel={(lvlId) => startNewRun('adventure', lvlId)}
          onSelectEndless={() => startNewRun('endless')}
          onSelectBossRush={() => startNewRun('boss_rush', BOSS_RUSH_LEVEL_ID)}
          onSelectEliteBoss={() => startNewRun('adventure', ELITE_BOSS_LEVEL_ID)}
          onBack={() => setGameState('menu')}
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Armory & Upgrades Shop Modal */}
      {gameState === 'shop' && (
        <HeroShopModal
          coins={saveData.coins}
          crystals={saveData.crystals}
          multiplierTokens={saveData.multiplierTokens || 0}
          loginStreak={syncedDailyState.loginStreak}
          selectedHeroId={saveData.selectedHeroId}
          selectedTrailId={saveData.selectedTrailId}
          selectedArmorId={saveData.selectedArmorId}
          selectedSwordId={saveData.selectedSwordId}
          selectedAuraId={syncedDailyState.selectedAuraId}
          unlockedHeroes={saveData.unlockedHeroes}
          unlockedTrails={saveData.unlockedTrails}
          unlockedArmors={saveData.unlockedArmors}
          unlockedSwords={saveData.unlockedSwords}
          upgrades={saveData.upgrades}
          heroMasteryXp={saveData.heroMasteryXp}
          onEquipHero={handleEquipHero}
          onBuyHero={handleBuyHero}
          onEquipTrail={handleEquipTrail}
          onBuyTrail={handleBuyTrail}
          onEquipArmor={handleEquipArmor}
          onEquipSword={handleEquipSword}
          onBuyArmor={handleBuyArmor}
          onBuySword={handleBuySword}
          onSelectAura={handleSelectVanityAura}
          onUpgradeSkill={handleUpgradeSkill}
          onWatchFreeCoinsAd={() => setRewardModalType('free_coins')}
          onWatchFreeCrystalsAd={() => setRewardModalType('free_crystals')}
          onWatchMultiplierTokenAd={() => setRewardModalType('multiplier_token_bundle')}
          onNativeFallbackAction={handleNativeFallbackAction}
          onBack={() => setGameState('menu')}
          selectedDroneId={droneState.selectedDroneId}
          unlockedDroneIds={droneState.unlockedDroneIds}
          onEquipDrone={(drone: CompanionDroneConfig) => {
            setDroneState((prev) => {
              const next: DroneInventoryState = { ...prev, selectedDroneId: drone.id };
              saveDroneState(next);
              return next;
            });
            soundManager.playUiClick('tap');
          }}
          onBuyDrone={(drone: CompanionDroneConfig, payWith: 'coins' | 'crystals') => {
            if (payWith === 'coins' && saveData.coins < drone.costCoins) return;
            if (payWith === 'crystals' && saveData.crystals < drone.costCrystals) return;
            setSaveData((prev) => {
              const next: GameSaveData = {
                ...prev,
                coins: payWith === 'coins' ? prev.coins - drone.costCoins : prev.coins,
                crystals:
                  payWith === 'crystals' ? prev.crystals - drone.costCrystals : prev.crystals,
              };
              saveGameSave(next);
              return next;
            });
            setDroneState((prev) => {
              const next: DroneInventoryState = {
                selectedDroneId: drone.id,
                unlockedDroneIds: Array.from(new Set([...prev.unlockedDroneIds, drone.id])),
              };
              saveDroneState(next);
              return next;
            });
            soundManager.playVictory();
            vibrationManager.vibrateVictory();
          }}
          customNeonColors={customNeonColors}
          onChangeCustomNeonColors={(nextColors: CustomNeonColors) => {
            setCustomNeonColors(nextColors);
            saveCustomNeonColors(nextColors);
          }}
        />
      )}

      {/* Skill Academy Interactive Training Hub */}
      {gameState === 'skill_academy' && (
        <SkillAcademyModal
          stats={
            saveData.academyStats || {
              bestReactionMs: null,
              reactionSessionsCompleted: 0,
              decoderBestStreak: 0,
              decoderCorrectTotal: 0,
              rhythmBestScore: 0,
              drillsCompleted: 0,
            }
          }
          coins={saveData.coins}
          crystals={saveData.crystals}
          onRecordDrillResult={handleRecordAcademyResult}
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
          onOpenCloudSync={() => {
            cloudReturnStateRef.current = 'settings';
            setGameState('cloud_sync');
          }}
          cloudUserEmail={cloudUser?.email || null}
          cloudSyncStatus={cloudSyncStatus}
          onTriggerTestReminder={() => fireStreakReminderAlert(true)}
          onBack={() => setGameState(settingsReturnStateRef.current)}
        />
      )}

      {/* Cross-Device Cloud Save Sync Modal */}
      {gameState === 'cloud_sync' && (
        <CloudSyncModal
          user={cloudUser}
          authReady={authReady}
          localSave={saveData}
          cloudSnapshot={cloudSnapshot}
          autoSyncEnabled={cloudMeta.autoSyncEnabled}
          syncStatus={cloudSyncStatus}
          statusMessage={cloudStatusMessage}
          lastSyncedAtMs={cloudMeta.lastSyncedAtMs}
          onSignIn={handleCloudSignIn}
          onSignOut={handleCloudSignOut}
          onToggleAutoSync={handleToggleAutoSync}
          onRefreshCloud={handleRefreshCloud}
          onSmartMergeSync={handleSmartMergeSync}
          onUploadLocalToCloud={handleUploadLocalToCloud}
          onRestoreCloudToLocal={handleRestoreCloudToLocal}
          onBack={() => setGameState(cloudReturnStateRef.current)}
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
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Leaderboard Modal */}
      {gameState === 'leaderboard' && (
        <LeaderboardModal
          entries={leaderboardEntries}
          saveData={saveData}
          playerName={playerCallsign}
          latestDailyPayout={latestDailyPayout}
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
          onTripleMegaBonus={() => setRewardModalType('triple_mega_bonus')}
          onRetry={() => startNewRun(gameMode, currentLevelId)}
          onHome={handleReturnHome}
          onShop={() => setGameState('shop')}
          onLeaderboard={() => setGameState('leaderboard')}
          masteryGain={runMasteryGain}
          onWatchFreeCrystals={handleWatchFreeCrystalsModal}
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
          onTripleMegaBonus={() => setRewardModalType('triple_mega_bonus')}
          onNextLevel={handleNextLevel}
          onReplay={() => startNewRun(gameMode, currentLevelId)}
          onLevelSelect={() => setGameState('level_select')}
          onLeaderboard={() => setGameState('leaderboard')}
          onHome={handleReturnHome}
          hasNextLevel={
            (currentLevelId < TOTAL_CAMPAIGN_LEVELS && gameMode === 'adventure') ||
            gameMode === 'tutorial'
          }
          masteryGain={runMasteryGain}
          onWatchFreeCrystals={handleWatchFreeCrystalsModal}
          onNativeFallbackAction={handleNativeFallbackAction}
        />
      )}

      {/* Rewarded Sponsor Ad Boost Modal */}
      {rewardModalType && (
        <RewardedBonusModal
          rewardType={rewardModalType}
          coinsToDouble={playerStats.coins}
          adSkipTickets={vipState.adSkipTickets}
          onUseAdSkipTicket={handleUseAdSkipTicket}
          onComplete={handleRewardModalComplete}
          onCancel={handleRewardModalCancel}
        />
      )}

      {/* Non-Blocking Interstitial Transition Ad Modal */}
      {interstitialReason && !rewardModalType && gameState !== 'running' && gameState !== 'countdown' && (
        <InterstitialAdModal
          reason={interstitialReason}
          onClose={() => setInterstitialReason(null)}
          onActionClick={() => {
            setInterstitialReason(null);
            setGameState(interstitialReason === 'menu_transition' ? 'lucky_spin' : 'shop');
          }}
        />
      )}

      {/* Non-Blocking Local Streak & Quest Reminder Banner */}
      {reminderToast && gameState !== 'running' && (
        <div
          role="status"
          className="fixed top-3 right-3 z-50 max-w-xs rounded-2xl border border-amber-400/75 bg-slate-950/95 px-4 py-3 shadow-2xl shadow-amber-950/50 pointer-events-auto animate-quest-spring"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-game font-black text-xs uppercase tracking-wider text-amber-300">
                {reminderToast.title}
              </div>
              <p className="text-[11px] font-cyber text-slate-200 mt-0.5 leading-snug">
                {reminderToast.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReminderToast(null)}
              className="text-[10px] font-cyber font-bold text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700"
            >
              OK
            </button>
          </div>
        </div>
      )}
      {/* Persistent AdMob Banner Bar on Menus & Modals */}
      {gameState !== 'running' && gameState !== 'countdown' && gameState !== 'hud_editor' && (
        <AdMobBannerBar onOpenRewarded={handleBannerOpenRewarded} />
      )}
    </div>
  );
}
