/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GameState =
  | 'menu'
  | 'ready'
  | 'countdown'
  | 'running'
  | 'paused'
  | 'victory'
  | 'gameover'
  | 'restarting'
  | 'level_select'
  | 'shop'
  | 'daily_challenges'
  | 'settings'
  | 'hud_editor'
  | 'milestones'
  | 'analytics'
  | 'lucky_spin'
  | 'leaderboard'
  | 'skill_academy'
  | 'cloud_sync'
  | 'daily_raid'
  | 'battle_pass'
  | 'profile'
  | 'treasure_map'
  | 'guild_clans'
  | 'scratch_card'
  | 'relic_forge'
  | 'world_theme'
  | 'pet_hatchery'
  | 'ultimate_deck'
  | 'ad_ladder'
  | 'vip_calendar'
  | 'ghost_duel';

export type WorldThemeId =
  | 'default'
  | 'cyber_city'
  | 'crystal_glacier'
  | 'solar_mirage'
  | 'neon_void';

export type PreRunBoosterId = 'shield' | 'magnet' | 'multiplier';

export type GameMode = 'adventure' | 'endless' | 'boss_rush' | 'time_trial' | 'tutorial';

export type DifficultyMode = 'easy' | 'medium' | 'hard' | 'extreme';

export type GraphicQuality = 'low' | 'medium' | 'high';

export type HapticIntensity = 'low' | 'medium' | 'high';

export type ScreenShakeIntensity = 'off' | 'low' | 'medium' | 'high' | 'cinematic';

export type ParticleLodLevel = 'auto' | 'low' | 'medium' | 'high';

export interface NotificationReminderSettings {
  enabled: boolean;
  reminderHour: number; // 0-23 local hour to trigger reminder
  leadHoursBeforeReset: number; // e.g. 2, 4, 6 hours before midnight reset
  lastNotifiedDateKey?: string;
}

export type HudButtonsPosition = 'right' | 'left' | 'split';

export type HudButtonsElevation = 'standard' | 'raised';

export type HudMinimapPosition = 'top-right' | 'top-left' | 'bottom-left' | 'hidden';

export interface TouchButtonTransform {
  xPct: number; // 8 to 92 (% of viewport width)
  yPct: number; // 18 to 92 (% of viewport height)
  scale: number; // 0.75 to 1.45
  opacity?: number; // 0.35 to 1.0
}

export interface CustomHudLayout {
  enabled: boolean;
  opacity: number; // 0.35 to 1.0 (default fallback opacity)
  jump: TouchButtonTransform;
  dash: TouchButtonTransform;
  slash: TouchButtonTransform;
}

export type BossElement = 'aether' | 'inferno' | 'tempest' | 'void' | 'omega' | 'celestial';

export type GameplayWeatherKind =
  | 'Clear Sky'
  | 'Aurora Borealis'
  | 'Thunderstorm'
  | 'Golden Hour'
  | 'Meteor Shower'
  | 'Neon Nebula'
  | 'Solar Storm';

export interface SkillAcademyStats {
  bestReactionMs: number | null;
  reactionSessionsCompleted: number;
  decoderBestStreak: number;
  decoderCorrectTotal: number;
  rhythmBestScore: number;
  drillsCompleted: number;
}

export interface SplitTimeSnapshot {
  checkpointIndex: number; // 1 (25%), 2 (50%), 3 (75%), 4 (Finish)
  checkpointLabel: string;
  elapsedSec: number;
  deltaSec: number | null; // negative = ahead of PB, positive = behind PB
  isPersonalBest: boolean;
  id: number;
}

export type AudioEqualizerPreset =
  | 'balanced'
  | 'bass_boost'
  | 'crystal_highs'
  | 'crystal_treble'
  | 'immersive_8d'
  | 'arcade_punch'
  | 'custom';

export interface AudioEqualizerSettings {
  preset: AudioEqualizerPreset;
  bassDb: number; // -12 to +12 dB (110 Hz)
  lowMidDb: number; // -12 to +12 dB (500 Hz)
  highMidDb: number; // -12 to +12 dB (2500 Hz)
  trebleDb: number; // -12 to +12 dB (7500 Hz)
  reverbDepth: number; // 0 to 1
}

export interface PlayerStats {
  maxHealth: number;
  currentHealth: number;
  maxEnergy: number;
  currentEnergy: number;
  coins: number;
  crystals: number;
  score: number;
  distance: number;
  speed: number;
  isInvulnerable: boolean;
  isDashing: boolean;
  isSliding: boolean;
  isAttacking: boolean;
  isGrinding?: boolean;
  isZiplining?: boolean;
  isWallRunning?: boolean;
  isGliding?: boolean;
  isGrappling?: boolean;
  isGravityFlipped?: boolean;
  isHoverBiking?: boolean;
  lastSupplyDropReward?: {
    label: string;
    tone: 'amber' | 'cyan' | 'emerald' | 'fuchsia';
    id: number;
  };
  glideFuel?: number;
  speedGateChain?: number;
  ghostActive?: boolean;
  ghostName?: string;
  ghostDeltaMeters?: number;
  canDoubleJump: boolean;
  grounded: boolean;
  comboCount: number;
  comboMultiplier: number;
  comboTimer: number;
  comboMaxTime: number;
  maxCombo: number;
  obstaclesCleared: number;
  slidesCount: number;
  jumpsCount?: number;
  dashesCount?: number;
  difficultyTier: number;
  hasShield: boolean;
  magnetTimer: number;
  magnetMaxTime: number;
  scoreMultiplierTimer: number;
  scoreMultiplierMaxTime: number;
  scoreMultiplierValue: number; // 2x - 5x Rift Orb multiplier
  streakScoreMultiplier: number; // Permanent 3+ day streak score bonus (e.g. 1.05..1.25)
  feverTimer: number;
  feverMaxTime: number;
  avgReactionMs: number;
  difficulty?: DifficultyMode;
  crystalScoreMultiplier?: number;
  atmosphereLabel?: string;
  skyPhaseLabel?: 'Sunset' | 'Twilight' | 'Starlight' | 'Aurora Night';
  activeWeatherHazard?: {
    kind: 'lightning' | 'wind';
    label: string;
    dir?: -1 | 1;
  } | null;
  weatherType?: string;
  dynamicWeather?: GameplayWeatherKind;
  lightningFlash?: boolean;
  tutorialStep?: number;
  tutorialTotalSteps?: number;
  tutorialHint?: string;
  tutorialCompleted?: boolean;
  bossesDefeated?: number;
  weakPointsBroken?: number;
  parriesLanded?: number;
  lastComboMilestone?: {
    count: 10 | 15 | 25 | 50;
    id: number;
  };
  lastNearMiss?: {
    bonus: number;
    id: number;
  };
  crystalFlashAt?: number;
  dashFlashAt?: number;
  lastSplitTime?: SplitTimeSnapshot;
  checkpointSplits?: number[];
  overdriveMode?: boolean;
  bonusRealmState?: {
    active: boolean;
    label: string;
    kind: 'golden_nebula' | 'crystal_aurora' | 'hyper_prism';
    timeLeft: number;
    maxTime: number;
  } | null;
  pursuitBossState?: {
    active: boolean;
    title: string;
    timeLeft: number;
    maxTime: number;
    hits: number;
    maxHits: number;
    incomingLane: -1 | 0 | 1;
  } | null;
  worldThemeLabel?: string;
  skyPetLabel?: string;
  ultimateState?: {
    id: string;
    label: string;
    accentHex: string;
    charge: number;
    isReady: boolean;
    isActive: boolean;
    timeLeft: number;
    maxDuration: number;
  } | null;
  musicLayerLabel?: 'Cruise' | 'Momentum' | 'Overdrive' | 'Boss Combat' | 'Sky Realm';
  worldAlert?: {
    title: string;
    tone: 'cyan' | 'amber' | 'rose';
    id: number;
  } | null;
  jetpackRingCombo?: {
    count: number;
    bonus: number;
    id: number;
  } | null;
}

export type HeroArchetype = 'vanguard' | 'assassin' | 'seraph' | 'ronin';

export interface HeroCharacterConfig {
  id: string;
  name: string;
  title: string;
  description: string;
  archetype: HeroArchetype;
  primaryColor: string;
  accentColor: string;
  emissiveColor: string;
  bladeColor: string;
  perkLabel: string;
  dashRegenBonus: number;
  damageBonus: number;
  jumpBoost: number;
  costCoins: number;
  costCrystals: number;
  unlocked: boolean;
  unlockHint?: string;
  masteryTiers?: HeroMasteryTier[];
}

export interface HeroMasteryTier {
  level: number;
  xpRequired: number;
  title: string;
  perkSummary: string;
  badge: string;
}

export interface HeroMasteryModifiers {
  level: number;
  maxHpBonus: number;
  startShield: boolean;
  dashRegenBonusMult: number;
  damageMult: number;
  weakPointCritMult: number;
  parryWindowBonus: number;
  glideFuelMult: number;
  magnetBonusRadius: number;
  coinMult: number;
  crystalMult: number;
  grindEnergyRegenPerSec: number;
  damageTakenMult: number;
  dashSmashRefund: number;
  bossPhaseHeal: number;
}

export interface HeroMasterySnapshot {
  heroId: string;
  level: number;
  xp: number;
  currentTierXp: number;
  nextLevelXp: number | null;
  progressPct: number;
  isMaxLevel: boolean;
  tiers: HeroMasteryTier[];
  modifiers: HeroMasteryModifiers;
}

export type TrailStyleKind = 'stream' | 'flame' | 'prism' | 'volt' | 'aurora' | 'rainbow';

export interface TrailCosmetic {
  id: string;
  name: string;
  description: string;
  style: TrailStyleKind;
  colors: number[];
  hexPreview: string[];
  ringColor: number;
  costCoins: number;
  costCrystals: number;
  unlocked: boolean;
  achievementExclusive?: boolean;
  unlockHint?: string;
}

export type HeroAnimationState =
  | 'idle'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'double_jump'
  | 'fall'
  | 'slide'
  | 'dash'
  | 'grind'
  | 'glide'
  | 'attack'
  | 'hit'
  | 'victory';

export interface ArmorCosmetic {
  id: string;
  name: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  emissiveColor: string;
  cost: number;
  unlocked: boolean;
  weeklyExclusive?: boolean;
  unlockHint?: string;
}

export interface SwordCosmetic {
  id: string;
  name: string;
  description: string;
  bladeColor: string;
  glowColor: string;
  trailColor: string;
  damageMultiplier: number;
  cost: number;
  unlocked: boolean;
}

export interface UpgradeItem {
  id: string;
  name: string;
  description: string;
  level: number;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
}

export interface VanityAuraOption {
  id: string;
  name: string;
  color: string;
  requiredStreak: number;
  badgeName: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  trackLength: number;
  crystalTarget: number;
  parTime: number; // in seconds
  theme:
    | 'sky_bridge'
    | 'ancient_temple'
    | 'broken_island'
    | 'crystal_cave'
    | 'guardian_arena'
    | 'neon_citadel'
    | 'volcanic_forge'
    | 'omega_zenith';
  skyColors: {
    top: string;
    bottom: string;
    fog: string;
    sun: string;
  };
  features: string[];
}

export interface LevelProgress {
  levelId: number;
  unlocked: boolean;
  completed: boolean;
  highScore: number;
  bestTime: number;
  crystalsCollected: number;
  stars: number; // 0-3
  bestSplitTimes?: number[]; // Elapsed seconds at 25%, 50%, 75%, 100%
}

export interface UserSettings {
  difficulty?: DifficultyMode;
  graphicsQuality: GraphicQuality;
  particleLod?: ParticleLodLevel;
  bgmVolume: number; // 0 to 1
  sfxVolume: number; // 0 to 1
  isMuted: boolean;
  coinSfxEnabled?: boolean;
  jumpSfxEnabled?: boolean;
  spatial8dAudio: boolean;
  vibrationEnabled: boolean;
  hapticIntensity: HapticIntensity;
  screenShakeIntensity: ScreenShakeIntensity;
  joystickSensitivity: number; // 0.5 to 2.0
  invertTouchControls?: boolean;
  cameraFOV: number;
  showFPS: boolean;
  hudButtonsPosition?: HudButtonsPosition;
  hudButtonsElevation?: HudButtonsElevation;
  hudMinimapPosition?: HudMinimapPosition;
  customHudLayout?: CustomHudLayout;
  audioEqualizer?: AudioEqualizerSettings;
  reminders?: NotificationReminderSettings;
}

export interface BossState {
  active: boolean;
  name: string;
  maxHealth: number;
  currentHealth: number;
  phase: number;
  maxPhases: number;
  element: BossElement;
  bossNumber: number;
  attackPatternLabel?: string;
  attackTimer: number;
  isStunned: boolean;
  stunTimer: number;
  isElite?: boolean;
  counterOrbsActive?: number;
  counteredHits?: number;
  shieldActive?: boolean;
  shieldHealth?: number;
  shieldMaxHealth?: number;
  weakPointLane?: -1 | 0 | 1;
  weakPointActive?: boolean;
  weakPointHealth?: number;
  weakPointMaxHealth?: number;
  weakPointsDestroyed?: number;
  lastCombatCallout?: {
    label: string;
    tone: 'emerald' | 'amber' | 'cyan' | 'rose';
    id: number;
  } | null;
}

export type DailyChallengeMetric =
  | 'coins'
  | 'crystals'
  | 'distance'
  | 'max_combo'
  | 'obstacles_cleared'
  | 'slides'
  | 'jumps'
  | 'dashes';

export interface DailyChallenge {
  id: string;
  title: string;
  description: string;
  metric: DailyChallengeMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardCrystals: number;
  rewardBoosterId?: PreRunBoosterId;
  claimed: boolean;
  singleRun?: boolean;
  isMiniMission?: boolean;
}

export interface WeeklyBounty {
  id: string;
  title: string;
  description: string;
  metric: DailyChallengeMetric;
  target: number;
  progress: number;
  rewardArmorId: string;
  rewardArmorName: string;
  rewardCoins: number;
  rewardCrystals: number;
  claimed: boolean;
  seasonName?: string;
  seasonBadge?: string;
  isSeasonal?: boolean;
}

export interface DailyMissionHistoryEntry {
  id: string;
  dateKey: string;
  title: string;
  description: string;
  metric: DailyChallengeMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardCrystals: number;
  claimed: boolean;
  completedAt?: string;
  claimedAt?: string;
  source: 'daily' | 'mini' | 'weekly';
}

export interface DailyCheckpointState {
  dateKey: string;
  targetDistance: number;
  bestSingleRunDistance: number;
  windowStartHour: number;
  windowEndHour: number;
  rewardCoins: number;
  rewardCrystals: number;
  unlocked: boolean;
  claimed: boolean;
  claimedAt?: string;
}

export type AchievementMetric =
  | 'distance'
  | 'coins'
  | 'crystals'
  | 'obstacles_cleared'
  | 'max_combo'
  | 'acrobatics'
  | 'stars_earned';

export interface AchievementTier {
  tier: 1 | 2 | 3 | 4;
  rankLabel: 'Bronze' | 'Silver' | 'Gold' | 'Mythic';
  target: number;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins?: number;
  rewardTrailId?: string;
  rewardTrailName?: string;
  rewardHeroId?: string;
  rewardHeroName?: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  tiers: AchievementTier[];
}

export interface AchievementProgress {
  id: string;
  progress: number;
  claimedTiers: number[];
}

export interface DailyQuestMilestoneState {
  dateKey: string;
  tier1Claimed: boolean; // 2/4 daily quests completed
  tier2Claimed: boolean; // 4/4 daily quests completed (Epic Chest)
}

export interface LoginStreakMilestone {
  days: number;
  title: string;
  badge: string;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins?: number;
  passiveBonusPct: number;
}

export interface DailyChallengesState {
  currentDateKey: string;
  loginStreak: number;
  lastLoginDateKey: string;
  dailyBonusClaimed: boolean;
  loginDates?: string[];
  challenges: DailyChallenge[];
  miniMissions?: DailyChallenge[];
  miniMissionRerolls?: number;
  weeklyKey?: string;
  weeklyBounties?: WeeklyBounty[];
  missionHistory?: DailyMissionHistoryEntry[];
  unlockedBadges?: string[];
  unlockedAuras?: string[];
  selectedAuraId?: string;
  dailyCheckpoint?: DailyCheckpointState;
  dailyQuestMilestones?: DailyQuestMilestoneState;
  dailyQuestStreak?: number;
  lastAllDailyCompletedDateKey?: string;
  claimedDailyQuestStreakTiers?: number[];
  weeklyCompletionStreak?: number;
  lastCompletedWeeklyKey?: string;
  achievements?: AchievementProgress[];
  claimedStreakMilestones?: number[];
  dailyQuestRerollDateKey?: string;
  dailyQuestRerollUsed?: boolean;
  dailyQuestCurrencyRerollDateKey?: string;
  dailyQuestCurrencyRerollUsed?: boolean;
  dailyInstantCrystalsDateKey?: string;
  dailyInstantCrystalsClaimed?: boolean;
  dailyInstantBoosterDateKey?: string;
  dailyInstantBoosterClaimed?: boolean;
}

export interface LiveJitterSnapshot {
  totalFrames: number;
  jitterFrames: number; // frames > 30ms
  jitterFrequencyPct: number;
  avgFrameMs: number;
  maxFrameMs: number;
  optimalFrames: number; // <= 16.7ms
  fairFrames: number; // 16.8 - 30ms
  moderateJitterFrames: number; // 30.1 - 50ms
  heavyStallFrames: number; // > 50ms
}

export interface RunJitterRecord {
  id: string;
  recordedAt: string;
  mode: GameMode;
  graphicsQuality: GraphicQuality;
  totalFrames: number;
  jitterFrames: number;
  jitterFrequencyPct: number;
  avgFrameMs: number;
  maxFrameMs: number;
  optimalFrames: number;
  fairFrames: number;
  moderateJitterFrames: number;
  heavyStallFrames: number;
  hardwareCores: number;
  devicePixelRatio: number;
}

export interface RunPerformanceSample {
  comboMultiplier: number;
  avgReactionMs: number;
  recordedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  mode: GameMode;
  levelId: number;
  levelName: string;
  score: number;
  distance: number;
  crystals: number;
  maxCombo: number;
  armorId: string;
  recordedAt: string;
  recordedDateKey?: string;
  difficulty?: DifficultyMode;
}
