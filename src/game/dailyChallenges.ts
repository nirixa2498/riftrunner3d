/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AchievementDefinition,
  AchievementProgress,
  DailyChallenge,
  DailyChallengesState,
  DailyCheckpointState,
  DailyMissionHistoryEntry,
  DailyQuestMilestoneState,
  PlayerStats,
  WeeklyBounty,
} from '../types/game';
import { VANITY_AURAS } from './levels';

export const ACHIEVEMENT_DEFINITIONS: AchievementDefinition[] = [
  {
    id: 'ach_distance',
    title: 'Rift Distance Voyager',
    description: 'Cover cumulative sky distance across all campaign and endless runs.',
    metric: 'distance',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 1500, rewardCoins: 150, rewardCrystals: 15 },
      { tier: 2, rankLabel: 'Silver', target: 5000, rewardCoins: 300, rewardCrystals: 30, rewardSpins: 1 },
      {
        tier: 3,
        rankLabel: 'Gold',
        target: 15000,
        rewardCoins: 600,
        rewardCrystals: 60,
        rewardSpins: 1,
        rewardTrailId: 'trail_rainbow',
        rewardTrailName: 'Omega 8D Spectrum Trail',
      },
      { tier: 4, rankLabel: 'Mythic', target: 40000, rewardCoins: 1200, rewardCrystals: 125, rewardSpins: 2 },
    ],
  },
  {
    id: 'ach_obstacles',
    title: 'Gauntlet Destroyer',
    description: 'Shatter or cleanly clear obstacles with slashes, dashes, and dodges.',
    metric: 'obstacles_cleared',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 25, rewardCoins: 120, rewardCrystals: 12 },
      { tier: 2, rankLabel: 'Silver', target: 100, rewardCoins: 260, rewardCrystals: 28, rewardSpins: 1 },
      { tier: 3, rankLabel: 'Gold', target: 300, rewardCoins: 520, rewardCrystals: 55, rewardSpins: 1 },
      { tier: 4, rankLabel: 'Mythic', target: 750, rewardCoins: 1000, rewardCrystals: 110, rewardSpins: 2 },
    ],
  },
  {
    id: 'ach_combo',
    title: 'Combo Grandmaster',
    description: 'Reach blistering unbroken combo chains inside a single run.',
    metric: 'max_combo',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 15, rewardCoins: 140, rewardCrystals: 15 },
      { tier: 2, rankLabel: 'Silver', target: 30, rewardCoins: 320, rewardCrystals: 35, rewardSpins: 1 },
      {
        tier: 3,
        rankLabel: 'Gold',
        target: 50,
        rewardCoins: 650,
        rewardCrystals: 70,
        rewardSpins: 1,
        rewardHeroId: 'hero_titan',
        rewardHeroName: 'Titan-09 · Nova Ronin',
      },
      { tier: 4, rankLabel: 'Mythic', target: 80, rewardCoins: 1400, rewardCrystals: 150, rewardSpins: 3 },
    ],
  },
  {
    id: 'ach_crystals',
    title: 'Crystal Sovereign',
    description: 'Harvest Rift Crystals throughout sky bridges and cavern runs.',
    metric: 'crystals',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 40, rewardCoins: 160, rewardCrystals: 18 },
      { tier: 2, rankLabel: 'Silver', target: 150, rewardCoins: 340, rewardCrystals: 40, rewardSpins: 1 },
      { tier: 3, rankLabel: 'Gold', target: 400, rewardCoins: 700, rewardCrystals: 80, rewardSpins: 2 },
      { tier: 4, rankLabel: 'Mythic', target: 1000, rewardCoins: 1500, rewardCrystals: 160, rewardSpins: 3 },
    ],
  },
  {
    id: 'ach_coins',
    title: 'Sky Coin Tycoon',
    description: 'Amass golden sky coins across every adventure and endless sprint.',
    metric: 'coins',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 250, rewardCoins: 150, rewardCrystals: 15 },
      {
        tier: 2,
        rankLabel: 'Silver',
        target: 1000,
        rewardCoins: 350,
        rewardCrystals: 35,
        rewardSpins: 1,
        rewardTrailId: 'trail_aurora',
        rewardTrailName: 'Emerald Aurora Ribbon',
      },
      { tier: 3, rankLabel: 'Gold', target: 3000, rewardCoins: 680, rewardCrystals: 70, rewardSpins: 2 },
      { tier: 4, rankLabel: 'Mythic', target: 7500, rewardCoins: 1350, rewardCrystals: 140, rewardSpins: 3 },
    ],
  },
  {
    id: 'ach_acrobatics',
    title: 'Acrobatic Phantom',
    description: 'Chain Rift Jumps, low tactical Slides, and supersonic Rift Dashes.',
    metric: 'acrobatics',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 25, rewardCoins: 130, rewardCrystals: 12 },
      { tier: 2, rankLabel: 'Silver', target: 90, rewardCoins: 280, rewardCrystals: 28, rewardSpins: 1 },
      { tier: 3, rankLabel: 'Gold', target: 240, rewardCoins: 560, rewardCrystals: 60, rewardSpins: 1 },
      { tier: 4, rankLabel: 'Mythic', target: 600, rewardCoins: 1100, rewardCrystals: 120, rewardSpins: 2 },
    ],
  },
  {
    id: 'ach_stars',
    title: 'Campaign Conqueror',
    description: 'Earn Campaign Stars across all 8 Rift Runner worlds.',
    metric: 'stars_earned',
    tiers: [
      { tier: 1, rankLabel: 'Bronze', target: 3, rewardCoins: 180, rewardCrystals: 20 },
      { tier: 2, rankLabel: 'Silver', target: 9, rewardCoins: 400, rewardCrystals: 45, rewardSpins: 1 },
      { tier: 3, rankLabel: 'Gold', target: 16, rewardCoins: 800, rewardCrystals: 85, rewardSpins: 2 },
      { tier: 4, rankLabel: 'Mythic', target: 24, rewardCoins: 1600, rewardCrystals: 180, rewardSpins: 3 },
    ],
  },
];

export const DAILY_MILESTONE_CHEST_T1 = {
  requiredCompleted: 2,
  rewardCoins: 150,
  rewardCrystals: 15,
};

export const DAILY_MILESTONE_CHEST_T2 = {
  requiredCompleted: 4,
  rewardCoins: 320,
  rewardCrystals: 38,
  rewardSpins: 1,
};

export interface DailyLoginReward {
  day: number;
  coins: number;
  crystals: number;
  label: string;
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  { day: 1, coins: 60, crystals: 5, label: 'Day 1 Welcome' },
  { day: 2, coins: 90, crystals: 8, label: 'Day 2 Momentum' },
  { day: 3, coins: 120, crystals: 12, label: 'Day 3 Sky Scout' },
  { day: 4, coins: 160, crystals: 15, label: 'Day 4 Rift Breaker' },
  { day: 5, coins: 200, crystals: 20, label: 'Day 5 Vanguard' },
  { day: 6, coins: 250, crystals: 25, label: 'Day 6 Sky Marshal' },
  { day: 7, coins: 350, crystals: 40, label: 'Day 7 Grand Jackpot' },
];

export interface StreakScoreTier {
  minStreak: number;
  multiplier: number;
  bonusPercent: number;
  label: string;
}

export const STREAK_SCORE_TIERS: StreakScoreTier[] = [
  { minStreak: 3, multiplier: 1.05, bonusPercent: 5, label: '3+ Day Streak (+5% Score)' },
  { minStreak: 5, multiplier: 1.1, bonusPercent: 10, label: '5+ Day Streak (+10% Score)' },
  { minStreak: 7, multiplier: 1.15, bonusPercent: 15, label: '7+ Day Streak (+15% Score)' },
  { minStreak: 14, multiplier: 1.25, bonusPercent: 25, label: '14+ Day Streak (+25% Score)' },
];

export function getStreakScoreMultiplier(loginStreak: number): number {
  let mult = 1.0;
  for (const tier of STREAK_SCORE_TIERS) {
    if (loginStreak >= tier.minStreak) {
      mult = tier.multiplier;
    }
  }
  return mult;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime());
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

interface ChallengeTemplate {
  id: string;
  title: string;
  description: string;
  metric: DailyChallenge['metric'];
  target: number;
  rewardCoins: number;
  rewardCrystals: number;
  singleRun?: boolean;
}

const CHALLENGE_POOL_COINS: ChallengeTemplate[] = [
  {
    id: 'coins_50',
    title: 'Collect 50 Coins',
    description: 'Collect 50 coins across runs today',
    metric: 'coins',
    target: 50,
    rewardCoins: 90,
    rewardCrystals: 8,
  },
  {
    id: 'coins_300',
    title: 'Sky Treasure Sweep',
    description: 'Collect 300 coins across runs today',
    metric: 'coins',
    target: 300,
    rewardCoins: 140,
    rewardCrystals: 10,
  },
  {
    id: 'coins_500',
    title: 'Golden Sky Hoard',
    description: 'Collect 500 coins across runs today',
    metric: 'coins',
    target: 500,
    rewardCoins: 180,
    rewardCrystals: 14,
  },
];

const CHALLENGE_POOL_DISTANCE: ChallengeTemplate[] = [
  {
    id: 'dist_1000',
    title: 'Distance Reached: 1,000m',
    description: 'Reach 1,000m total distance across runs today',
    metric: 'distance',
    target: 1000,
    rewardCoins: 120,
    rewardCrystals: 10,
  },
  {
    id: 'dist_2000',
    title: 'Distance Reached: 2,000m',
    description: 'Travel 2,000m in total distance today',
    metric: 'distance',
    target: 2000,
    rewardCoins: 180,
    rewardCrystals: 15,
  },
];

const CHALLENGE_POOL_SKILLS: ChallengeTemplate[] = [
  {
    id: 'obstacles_10',
    title: 'Destroy 10 Obstacles',
    description: 'Destroy or clear 10 obstacles with Slash, Dash, or clean dodges',
    metric: 'obstacles_cleared',
    target: 10,
    rewardCoins: 130,
    rewardCrystals: 14,
  },
  {
    id: 'slides_5',
    title: 'Slide 5 Times',
    description: 'Execute 5 low tactical slides under sky hazards today',
    metric: 'slides',
    target: 5,
    rewardCoins: 110,
    rewardCrystals: 12,
  },
  {
    id: 'combo_12',
    title: 'Unbroken Flow',
    description: 'Reach a 12+ Combo Chain in a single run',
    metric: 'max_combo',
    target: 12,
    rewardCoins: 160,
    rewardCrystals: 14,
    singleRun: true,
  },
];

interface MiniMissionBlueprint {
  key: string;
  metric: DailyChallenge['metric'];
  singleRun: boolean;
  titles: string[];
  targets: number[];
  buildDescription: (target: number) => string;
  coinsPerUnit: number;
  crystalsBase: number;
}

const MINI_MISSION_BLUEPRINTS: MiniMissionBlueprint[] = [
  {
    key: 'mini_obstacles_run',
    metric: 'obstacles_cleared',
    singleRun: true,
    titles: ['Destroy Obstacles', 'Gauntlet Striker', 'Obstacle Breaker'],
    targets: [10, 30, 50],
    buildDescription: (t) => `Destroy or clear ${t} obstacles in one run`,
    coinsPerUnit: 4.5,
    crystalsBase: 12,
  },
  {
    key: 'mini_slides_mission',
    metric: 'slides',
    singleRun: false,
    titles: ['Laser Evader', 'Tactical Slider', 'Low Profile'],
    targets: [5, 10, 15],
    buildDescription: (t) => `Slide ${t} times during runs`,
    coinsPerUnit: 14,
    crystalsBase: 11,
  },
  {
    key: 'mini_crystals_collect',
    metric: 'crystals',
    singleRun: false,
    titles: ['Prism Seeker', 'Crystal Vanguard', 'Aether Collector'],
    targets: [20, 15, 30],
    buildDescription: (t) => `Collect ${t} crystals`,
    coinsPerUnit: 7,
    crystalsBase: 16,
  },
  {
    key: 'mini_coins_run',
    metric: 'coins',
    singleRun: true,
    titles: ['Golden Dash', 'Coin Rush Trial', 'Sky Vault Sprint'],
    targets: [50, 160, 220],
    buildDescription: (t) => `Collect ${t} coins in one run`,
    coinsPerUnit: 1.1,
    crystalsBase: 12,
  },
  {
    key: 'mini_distance_run',
    metric: 'distance',
    singleRun: true,
    titles: ['Distance Reached', 'Cloud Marathon', 'Windborne Sprint'],
    targets: [750, 1000, 1300],
    buildDescription: (t) => `Distance Reached: ${t.toLocaleString()}m in one run`,
    coinsPerUnit: 0.16,
    crystalsBase: 14,
  },
  {
    key: 'mini_combo_run',
    metric: 'max_combo',
    singleRun: true,
    titles: ['Fever Surge', 'Combo Virtuoso', 'Chain Reaction'],
    targets: [15, 20, 25],
    buildDescription: (t) => `Reach a ${t}x combo chain in one run`,
    coinsPerUnit: 8.5,
    crystalsBase: 15,
  },
];

function nextSeededInt(seed: number): number {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
}

function hashDateKey(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function generateWeeklyBounties(weekKey: string): WeeklyBounty[] {
  return [
    {
      id: `${weekKey}_weekly_obstacles`,
      title: 'Sky Vanguard: Shatter 60 Obstacles',
      description: 'Destroy or clear 60 obstacles across multiple runs this week to unlock Celestial Valkyrie armor.',
      metric: 'obstacles_cleared',
      target: 60,
      progress: 0,
      rewardArmorId: 'armor_celestial_valkyrie',
      rewardArmorName: 'Celestial Valkyrie',
      rewardCoins: 450,
      rewardCrystals: 40,
      claimed: false,
    },
    {
      id: `${weekKey}_weekly_distance`,
      title: 'Voyager Bounty: 5,000m Distance Reached',
      description: 'Run 5,000m cumulative distance this week to unlock Obsidian Sovereign armor.',
      metric: 'distance',
      target: 5000,
      progress: 0,
      rewardArmorId: 'armor_obsidian_sovereign',
      rewardArmorName: 'Obsidian Sovereign',
      rewardCoins: 600,
      rewardCrystals: 55,
      claimed: false,
    },
    {
      id: `${weekKey}_weekly_coins`,
      title: 'Aether Vault: Collect 450 Coins',
      description: 'Collect 450 sky coins across runs this week to unlock Aether Seraph armor.',
      metric: 'coins',
      target: 450,
      progress: 0,
      rewardArmorId: 'armor_aether_seraph',
      rewardArmorName: 'Aether Seraph',
      rewardCoins: 400,
      rewardCrystals: 35,
      claimed: false,
    },
  ];
}

export function generateDailyChallengesForDate(dateKey: string): DailyChallenge[] {
  const seed = hashDateKey(dateKey);

  const coinTemplate = CHALLENGE_POOL_COINS[seed % CHALLENGE_POOL_COINS.length];
  const distTemplate = CHALLENGE_POOL_DISTANCE[(seed >> 1) % CHALLENGE_POOL_DISTANCE.length];
  const skillTemplate = CHALLENGE_POOL_SKILLS[(seed >> 2) % CHALLENGE_POOL_SKILLS.length];

  // Always include an explicit slide or obstacle mission alongside coins/distance
  const slideFallback: ChallengeTemplate =
    skillTemplate.id === 'slides_5'
      ? CHALLENGE_POOL_SKILLS[0]
      : CHALLENGE_POOL_SKILLS[1];

  return [coinTemplate, distTemplate, skillTemplate, slideFallback].map((tpl) => ({
    ...tpl,
    id: `${dateKey}_${tpl.id}`,
    progress: 0,
    claimed: false,
    singleRun: Boolean(tpl.singleRun || tpl.metric === 'max_combo'),
    isMiniMission: false,
  }));
}

export function generateProceduralMiniMissions(seedInput?: number): DailyChallenge[] {
  let rng = (seedInput ?? Date.now()) >>> 0;
  const pool = [...MINI_MISSION_BLUEPRINTS];
  const chosen: MiniMissionBlueprint[] = [];

  if (seedInput !== undefined && (seedInput & 1) === 0) {
    // Guarantee Destroy Obstacles & Slide / Crystals appear early
    chosen.push(pool[0], pool[1], pool[2]);
  } else {
    while (chosen.length < 3 && pool.length > 0) {
      rng = nextSeededInt(rng);
      const idx = rng % pool.length;
      chosen.push(pool[idx]);
      pool.splice(idx, 1);
    }
  }

  return chosen.map((bp, index) => {
    rng = nextSeededInt(rng + index * 97);
    const targetIdx =
      seedInput !== undefined && (seedInput & 1) === 0 && index < 3
        ? 0
        : rng % bp.targets.length;
    const target = bp.targets[targetIdx];
    const title = bp.titles[(rng >> 3) % bp.titles.length];
    const rewardCoins = Math.round((target * bp.coinsPerUnit) / 10) * 10 + 40;
    const rewardCrystals = bp.crystalsBase + targetIdx * 4;

    return {
      id: `mini_${rng.toString(36)}_${index}_${bp.key}`,
      title,
      description: bp.buildDescription(target),
      metric: bp.metric,
      target,
      progress: 0,
      rewardCoins,
      rewardCrystals,
      claimed: false,
      singleRun: bp.singleRun,
      isMiniMission: true,
    };
  });
}

const MAX_MISSION_HISTORY = 24;

function toHistoryEntry(
  ch: DailyChallenge,
  dateKey: string,
  source: 'daily' | 'mini',
  nowIso: string
): DailyMissionHistoryEntry {
  return {
    id: ch.id,
    dateKey,
    title: ch.title,
    description: ch.description,
    metric: ch.metric,
    target: ch.target,
    progress: ch.progress,
    rewardCoins: ch.rewardCoins,
    rewardCrystals: ch.rewardCrystals,
    claimed: ch.claimed,
    completedAt: nowIso,
    claimedAt: ch.claimed ? nowIso : undefined,
    source,
  };
}

function mergeCompletedIntoHistory(
  existingHistory: DailyMissionHistoryEntry[] | undefined,
  challenges: DailyChallenge[],
  miniMissions: DailyChallenge[] | undefined,
  dateKey: string
): DailyMissionHistoryEntry[] {
  const history = Array.isArray(existingHistory) ? [...existingHistory] : [];
  const nowIso = new Date().toISOString();

  const candidates: Array<{ ch: DailyChallenge; source: 'daily' | 'mini' }> = [
    ...challenges.map((ch) => ({ ch, source: 'daily' as const })),
    ...(miniMissions || []).map((ch) => ({ ch, source: 'mini' as const })),
  ];

  for (const { ch, source } of candidates) {
    if (ch.progress < ch.target) continue;
    const idx = history.findIndex((h) => h.id === ch.id);
    if (idx >= 0) {
      history[idx] = {
        ...history[idx],
        progress: Math.max(history[idx].progress, ch.progress),
        claimed: history[idx].claimed || ch.claimed,
        claimedAt: history[idx].claimedAt || (ch.claimed ? nowIso : undefined),
      };
    } else {
      history.unshift(toHistoryEntry(ch, dateKey, source, nowIso));
    }
  }

  return history.slice(0, MAX_MISSION_HISTORY);
}

function syncStreakUnlocks(state: DailyChallengesState): {
  unlockedBadges: string[];
  unlockedAuras: string[];
  selectedAuraId?: string;
} {
  const badges = new Set(state.unlockedBadges || []);
  const auras = new Set(state.unlockedAuras || []);
  let selectedAuraId = state.selectedAuraId;

  for (const aura of VANITY_AURAS) {
    if (state.loginStreak >= aura.requiredStreak) {
      badges.add(aura.badgeName);
      auras.add(aura.id);
      if (!selectedAuraId) {
        selectedAuraId = aura.id;
      }
    }
  }

  return {
    unlockedBadges: Array.from(badges),
    unlockedAuras: Array.from(auras),
    selectedAuraId,
  };
}

function buildUpdatedLoginDates(existingDates: string[] | undefined, today: string, streak: number): string[] {
  const dateSet = new Set(Array.isArray(existingDates) ? existingDates : []);
  dateSet.add(today);
  // Seed consecutive days back if state came from older save without loginDates
  if (dateSet.size < Math.min(streak, 30)) {
    const base = new Date();
    for (let i = 0; i < Math.min(streak, 30); i++) {
      const d = new Date(base.getTime());
      d.setDate(d.getDate() - i);
      dateSet.add(getLocalDateKey(d));
    }
  }
  return Array.from(dateSet).sort().slice(-60);
}

export const DAILY_CHECKPOINT_TARGET_DISTANCE = 1000;
export const DAILY_CHECKPOINT_WINDOW_HOURS = 8;
export const DAILY_CHECKPOINT_REWARD_COINS = 300;
export const DAILY_CHECKPOINT_REWARD_CRYSTALS = 35;

export function createDailyCheckpointForDate(
  dateKey: string,
  now: Date = new Date()
): DailyCheckpointState {
  const currentHour = now.getHours();
  const windowStartHour = Math.max(0, Math.min(23, currentHour));
  const windowEndHour = Math.min(24, windowStartHour + DAILY_CHECKPOINT_WINDOW_HOURS);
  return {
    dateKey,
    targetDistance: DAILY_CHECKPOINT_TARGET_DISTANCE,
    bestSingleRunDistance: 0,
    windowStartHour,
    windowEndHour,
    rewardCoins: DAILY_CHECKPOINT_REWARD_COINS,
    rewardCrystals: DAILY_CHECKPOINT_REWARD_CRYSTALS,
    unlocked: false,
    claimed: false,
  };
}

export function isWithinDailyCheckpointWindow(
  checkpoint: DailyCheckpointState,
  now: Date = new Date()
): boolean {
  const todayKey = getLocalDateKey(now);
  if (checkpoint.dateKey !== todayKey) return false;
  const hour = now.getHours();
  return hour >= checkpoint.windowStartHour && hour < checkpoint.windowEndHour;
}

export function formatCheckpointWindowRange(checkpoint: DailyCheckpointState): string {
  const fmt = (h: number) => `${String(h).padStart(2, '0')}:00`;
  return `${fmt(checkpoint.windowStartHour)} – ${checkpoint.windowEndHour === 24 ? '24:00' : fmt(checkpoint.windowEndHour)}`;
}

export function getCheckpointRemainingMinutes(
  checkpoint: DailyCheckpointState,
  now: Date = new Date()
): number {
  if (!isWithinDailyCheckpointWindow(checkpoint, now)) return 0;
  const endTime = new Date(now.getTime());
  if (checkpoint.windowEndHour >= 24) {
    endTime.setHours(23, 59, 59, 999);
  } else {
    endTime.setHours(checkpoint.windowEndHour, 0, 0, 0);
  }
  return Math.max(0, Math.ceil((endTime.getTime() - now.getTime()) / 60000));
}

export function createDailyQuestMilestones(dateKey: string): DailyQuestMilestoneState {
  return {
    dateKey,
    tier1Claimed: false,
    tier2Claimed: false,
  };
}

export function syncAchievementsList(existing?: AchievementProgress[]): AchievementProgress[] {
  const prevMap = new Map<string, AchievementProgress>();
  if (Array.isArray(existing)) {
    for (const item of existing) {
      if (item && typeof item.id === 'string') {
        prevMap.set(item.id, item);
      }
    }
  }
  return ACHIEVEMENT_DEFINITIONS.map((def) => {
    const found = prevMap.get(def.id);
    return {
      id: def.id,
      progress: found && Number.isFinite(found.progress) ? Math.max(0, found.progress) : 0,
      claimedTiers: Array.isArray(found?.claimedTiers)
        ? found.claimedTiers.filter((t) => typeof t === 'number')
        : [],
    };
  });
}

export function syncDailyStateWithToday(existing?: DailyChallengesState): DailyChallengesState {
  const now = new Date();
  const today = getLocalDateKey(now);
  const yesterday = getYesterdayDateKey(now);
  const weekKey = getIsoWeekKey(now);
  const dailyMiniSeed = (hashDateKey(today) & ~1) >>> 0;

  if (!existing || !Array.isArray(existing.challenges) || existing.challenges.length === 0) {
    const baseState: DailyChallengesState = {
      currentDateKey: today,
      loginStreak: 1,
      lastLoginDateKey: today,
      dailyBonusClaimed: false,
      loginDates: [today],
      challenges: generateDailyChallengesForDate(today),
      miniMissions: generateProceduralMiniMissions(dailyMiniSeed),
      miniMissionRerolls: 0,
      weeklyKey: weekKey,
      weeklyBounties: generateWeeklyBounties(weekKey),
      missionHistory: existing?.missionHistory || [],
      unlockedBadges: [],
      unlockedAuras: [],
      selectedAuraId: undefined,
      dailyCheckpoint: createDailyCheckpointForDate(today, now),
      dailyQuestMilestones: createDailyQuestMilestones(today),
      achievements: syncAchievementsList(existing?.achievements),
    };
    return baseState;
  }

  const syncedHistory = mergeCompletedIntoHistory(
    existing.missionHistory,
    existing.challenges,
    existing.miniMissions,
    existing.currentDateKey || today
  );

  const needsWeekly =
    existing.weeklyKey !== weekKey ||
    !Array.isArray(existing.weeklyBounties) ||
    existing.weeklyBounties.length === 0;
  const resolvedWeeklyBounties = needsWeekly
    ? generateWeeklyBounties(weekKey)
    : existing.weeklyBounties!;

  const syncedAchievements = syncAchievementsList(existing.achievements);

  if (existing.currentDateKey === today) {
    const needsMini = !Array.isArray(existing.miniMissions) || existing.miniMissions.length === 0;
    const loginDates = buildUpdatedLoginDates(existing.loginDates, today, existing.loginStreak);
    const unlocks = syncStreakUnlocks(existing);
    const syncedCheckpoint =
      existing.dailyCheckpoint && existing.dailyCheckpoint.dateKey === today
        ? existing.dailyCheckpoint
        : createDailyCheckpointForDate(today, now);
    const syncedMilestones =
      existing.dailyQuestMilestones && existing.dailyQuestMilestones.dateKey === today
        ? existing.dailyQuestMilestones
        : createDailyQuestMilestones(today);

    return {
      ...existing,
      loginDates,
      miniMissions: needsMini ? generateProceduralMiniMissions(dailyMiniSeed) : existing.miniMissions,
      miniMissionRerolls: existing.miniMissionRerolls || 0,
      weeklyKey: weekKey,
      weeklyBounties: resolvedWeeklyBounties,
      missionHistory: syncedHistory,
      dailyCheckpoint: syncedCheckpoint,
      dailyQuestMilestones: syncedMilestones,
      achievements: syncedAchievements,
      ...unlocks,
    };
  }

  let nextStreak = 1;
  if (existing.lastLoginDateKey === yesterday) {
    nextStreak = existing.loginStreak + 1;
  } else if (existing.lastLoginDateKey === today) {
    nextStreak = Math.max(1, existing.loginStreak);
  }

  const loginDates = buildUpdatedLoginDates(existing.loginDates, today, nextStreak);
  const nextBase: DailyChallengesState = {
    currentDateKey: today,
    loginStreak: nextStreak,
    lastLoginDateKey: today,
    dailyBonusClaimed: false,
    loginDates,
    challenges: generateDailyChallengesForDate(today),
    miniMissions: generateProceduralMiniMissions(dailyMiniSeed),
    miniMissionRerolls: 0,
    weeklyKey: weekKey,
    weeklyBounties: resolvedWeeklyBounties,
    missionHistory: syncedHistory,
    unlockedBadges: existing.unlockedBadges || [],
    unlockedAuras: existing.unlockedAuras || [],
    selectedAuraId: existing.selectedAuraId,
    dailyCheckpoint: createDailyCheckpointForDate(today, now),
    dailyQuestMilestones: createDailyQuestMilestones(today),
    achievements: syncedAchievements,
  };
  const unlocks = syncStreakUnlocks(nextBase);

  return {
    ...nextBase,
    ...unlocks,
  };
}

export function getLiveMetricValue(
  metric: DailyChallenge['metric'],
  stats: PlayerStats
): number {
  switch (metric) {
    case 'coins':
      return stats.coins;
    case 'crystals':
      return stats.crystals;
    case 'distance':
      return stats.distance;
    case 'obstacles_cleared':
      return stats.obstaclesCleared;
    case 'max_combo':
      return stats.maxCombo;
    case 'slides':
      return stats.slidesCount || 0;
    default:
      return 0;
  }
}

function updateChallengeProgress(
  ch: DailyChallenge,
  deltaStats: PlayerStats,
  fullRunStats: PlayerStats
): DailyChallenge {
  const useSingleRun = Boolean(ch.singleRun) || ch.metric === 'max_combo';
  const deltaVal = getLiveMetricValue(ch.metric, deltaStats);
  const fullVal = getLiveMetricValue(ch.metric, fullRunStats);

  const nextProgress = useSingleRun
    ? Math.min(ch.target, Math.max(ch.progress, fullVal))
    : Math.min(ch.target, ch.progress + deltaVal);

  return {
    ...ch,
    progress: nextProgress,
  };
}

function updateWeeklyBountyProgress(
  bounty: WeeklyBounty,
  deltaStats: PlayerStats,
  fullRunStats: PlayerStats
): WeeklyBounty {
  const deltaVal = getLiveMetricValue(bounty.metric, deltaStats);
  const fullVal = getLiveMetricValue(bounty.metric, fullRunStats);
  const nextProgress =
    bounty.metric === 'max_combo'
      ? Math.min(bounty.target, Math.max(bounty.progress, fullVal))
      : Math.min(bounty.target, bounty.progress + deltaVal);

  return {
    ...bounty,
    progress: nextProgress,
  };
}

export function applyRunProgressToDaily(
  state: DailyChallengesState,
  deltaStats: PlayerStats,
  fullRunStats?: PlayerStats,
  totalStarsEarned: number = 0
): DailyChallengesState {
  const synced = syncDailyStateWithToday(state);
  const fullStats = fullRunStats ?? deltaStats;

  const updatedChallenges = synced.challenges.map((ch) =>
    updateChallengeProgress(ch, deltaStats, fullStats)
  );
  const updatedMiniMissions = (synced.miniMissions || []).map((ch) =>
    updateChallengeProgress(ch, deltaStats, fullStats)
  );
  const updatedWeekly = (synced.weeklyBounties || []).map((wb) =>
    updateWeeklyBountyProgress(wb, deltaStats, fullStats)
  );
  const updatedHistory = mergeCompletedIntoHistory(
    synced.missionHistory,
    updatedChallenges,
    updatedMiniMissions,
    synced.currentDateKey
  );

  const acrobaticsDelta =
    (deltaStats.slidesCount || 0) +
    (deltaStats.jumpsCount || 0) +
    (deltaStats.dashesCount || 0);

  const updatedAchievements = syncAchievementsList(synced.achievements).map((ach) => {
    const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === ach.id);
    if (!def) return ach;
    let nextProg = ach.progress;
    if (def.metric === 'distance') nextProg += deltaStats.distance;
    else if (def.metric === 'coins') nextProg += deltaStats.coins;
    else if (def.metric === 'crystals') nextProg += deltaStats.crystals;
    else if (def.metric === 'obstacles_cleared') nextProg += deltaStats.obstaclesCleared;
    else if (def.metric === 'max_combo') nextProg = Math.max(nextProg, fullStats.maxCombo);
    else if (def.metric === 'acrobatics') nextProg += acrobaticsDelta;
    else if (def.metric === 'stars_earned') nextProg = Math.max(nextProg, totalStarsEarned);
    return {
      ...ach,
      progress: nextProg,
    };
  });

  const baseCheckpoint =
    synced.dailyCheckpoint || createDailyCheckpointForDate(synced.currentDateKey);
  const windowActive = isWithinDailyCheckpointWindow(baseCheckpoint);
  const nextCheckpointBest = windowActive
    ? Math.max(baseCheckpoint.bestSingleRunDistance, fullStats.distance)
    : baseCheckpoint.bestSingleRunDistance;
  const updatedCheckpoint: DailyCheckpointState = {
    ...baseCheckpoint,
    bestSingleRunDistance: nextCheckpointBest,
    unlocked:
      baseCheckpoint.unlocked ||
      (windowActive && fullStats.distance >= baseCheckpoint.targetDistance),
  };

  return {
    ...synced,
    challenges: updatedChallenges,
    miniMissions: updatedMiniMissions,
    weeklyBounties: updatedWeekly,
    missionHistory: updatedHistory,
    dailyCheckpoint: updatedCheckpoint,
    achievements: updatedAchievements,
  };
}

export function rerollProceduralMiniMissions(
  state: DailyChallengesState
): DailyChallengesState {
  const synced = syncDailyStateWithToday(state);
  const nextCount = (synced.miniMissionRerolls || 0) + 1;
  const freshSeed = ((Date.now() ^ Math.imul(nextCount, 2654435761)) | 1) >>> 0;
  const updatedHistory = mergeCompletedIntoHistory(
    synced.missionHistory,
    synced.challenges,
    synced.miniMissions,
    synced.currentDateKey
  );
  return {
    ...synced,
    miniMissions: generateProceduralMiniMissions(freshSeed),
    miniMissionRerolls: nextCount,
    missionHistory: updatedHistory,
  };
}

export function claimMissionRewardInState(
  state: DailyChallengesState,
  challengeId: string
): { nextState: DailyChallengesState; rewardCoins: number; rewardCrystals: number } | null {
  const synced = syncDailyStateWithToday(state);
  const historyList = synced.missionHistory || [];

  const fromDaily = synced.challenges.find((c) => c.id === challengeId);
  const fromMini = (synced.miniMissions || []).find((c) => c.id === challengeId);
  const fromHistory = historyList.find((h) => h.id === challengeId);

  const activeTarget = fromDaily || fromMini;
  const rewardSource = activeTarget || fromHistory;

  if (!rewardSource || rewardSource.claimed || rewardSource.progress < rewardSource.target) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const nextChallenges = synced.challenges.map((c) =>
    c.id === challengeId ? { ...c, claimed: true } : c
  );
  const nextMini = (synced.miniMissions || []).map((c) =>
    c.id === challengeId ? { ...c, claimed: true } : c
  );

  let nextHistory: DailyMissionHistoryEntry[];
  if (fromHistory) {
    nextHistory = historyList.map((h) =>
      h.id === challengeId ? { ...h, claimed: true, claimedAt: nowIso } : h
    );
  } else {
    const sourceKind: 'daily' | 'mini' = fromMini ? 'mini' : 'daily';
    nextHistory = [
      toHistoryEntry({ ...rewardSource, claimed: true }, synced.currentDateKey, sourceKind, nowIso),
      ...historyList,
    ].slice(0, MAX_MISSION_HISTORY);
  }

  return {
    nextState: {
      ...synced,
      challenges: nextChallenges,
      miniMissions: nextMini,
      missionHistory: nextHistory,
    },
    rewardCoins: rewardSource.rewardCoins,
    rewardCrystals: rewardSource.rewardCrystals,
  };
}

export function claimWeeklyBountyInState(
  state: DailyChallengesState,
  bountyId: string
): {
  nextState: DailyChallengesState;
  rewardArmorId: string;
  rewardArmorName: string;
  rewardCoins: number;
  rewardCrystals: number;
} | null {
  const synced = syncDailyStateWithToday(state);
  const bounties = synced.weeklyBounties || [];
  const target = bounties.find((b) => b.id === bountyId);
  if (!target || target.claimed || target.progress < target.target) {
    return null;
  }

  const nextBounties = bounties.map((b) => (b.id === bountyId ? { ...b, claimed: true } : b));
  const nowIso = new Date().toISOString();
  const historyEntry: DailyMissionHistoryEntry = {
    id: target.id,
    dateKey: synced.currentDateKey,
    title: target.title,
    description: `${target.description} (Unlocked ${target.rewardArmorName})`,
    metric: target.metric,
    target: target.target,
    progress: target.progress,
    rewardCoins: target.rewardCoins,
    rewardCrystals: target.rewardCrystals,
    claimed: true,
    completedAt: nowIso,
    claimedAt: nowIso,
    source: 'weekly',
  };

  return {
    nextState: {
      ...synced,
      weeklyBounties: nextBounties,
      missionHistory: [historyEntry, ...(synced.missionHistory || [])].slice(
        0,
        MAX_MISSION_HISTORY
      ),
    },
    rewardArmorId: target.rewardArmorId,
    rewardArmorName: target.rewardArmorName,
    rewardCoins: target.rewardCoins,
    rewardCrystals: target.rewardCrystals,
  };
}

export function selectVanityAuraInState(
  state: DailyChallengesState,
  auraId: string | undefined
): DailyChallengesState {
  const synced = syncDailyStateWithToday(state);
  if (auraId && !(synced.unlockedAuras || []).includes(auraId)) {
    return synced;
  }
  return {
    ...synced,
    selectedAuraId: auraId,
  };
}

export function claimDailyCheckpointInState(
  state: DailyChallengesState
): { nextState: DailyChallengesState; rewardCoins: number; rewardCrystals: number } | null {
  const synced = syncDailyStateWithToday(state);
  const cp = synced.dailyCheckpoint;
  if (!cp || !cp.unlocked || cp.claimed) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const nextCheckpoint: DailyCheckpointState = {
    ...cp,
    claimed: true,
    claimedAt: nowIso,
  };

  const historyEntry: DailyMissionHistoryEntry = {
    id: `${cp.dateKey}_daily_checkpoint_1000m`,
    dateKey: cp.dateKey,
    title: 'Daily Checkpoint Chest (1,000m)',
    description: `Reached ${cp.targetDistance.toLocaleString()}m in a single session during the ${formatCheckpointWindowRange(cp)} daily window.`,
    metric: 'distance',
    target: cp.targetDistance,
    progress: Math.max(cp.targetDistance, cp.bestSingleRunDistance),
    rewardCoins: cp.rewardCoins,
    rewardCrystals: cp.rewardCrystals,
    claimed: true,
    completedAt: nowIso,
    claimedAt: nowIso,
    source: 'daily',
  };

  const existingHistory = (synced.missionHistory || []).filter(
    (h) => h.id !== historyEntry.id
  );

  return {
    nextState: {
      ...synced,
      dailyCheckpoint: nextCheckpoint,
      missionHistory: [historyEntry, ...existingHistory].slice(0, MAX_MISSION_HISTORY),
    },
    rewardCoins: cp.rewardCoins,
    rewardCrystals: cp.rewardCrystals,
  };
}

export function getRewardForLoginStreak(streak: number): DailyLoginReward {
  const idx = (Math.max(1, streak) - 1) % DAILY_LOGIN_REWARDS.length;
  return DAILY_LOGIN_REWARDS[idx];
}

export function claimDailyQuestMilestoneInState(
  state: DailyChallengesState,
  tier: 1 | 2
): {
  nextState: DailyChallengesState;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins: number;
} | null {
  const synced = syncDailyStateWithToday(state);
  const milestones = synced.dailyQuestMilestones || createDailyQuestMilestones(synced.currentDateKey);
  const completedCount = synced.challenges.filter((c) => c.progress >= c.target).length;

  if (tier === 1) {
    if (milestones.tier1Claimed || completedCount < DAILY_MILESTONE_CHEST_T1.requiredCompleted) {
      return null;
    }
    return {
      nextState: {
        ...synced,
        dailyQuestMilestones: { ...milestones, tier1Claimed: true },
      },
      rewardCoins: DAILY_MILESTONE_CHEST_T1.rewardCoins,
      rewardCrystals: DAILY_MILESTONE_CHEST_T1.rewardCrystals,
      rewardSpins: 0,
    };
  }

  if (milestones.tier2Claimed || completedCount < DAILY_MILESTONE_CHEST_T2.requiredCompleted) {
    return null;
  }
  return {
    nextState: {
      ...synced,
      dailyQuestMilestones: { ...milestones, tier2Claimed: true },
    },
    rewardCoins: DAILY_MILESTONE_CHEST_T2.rewardCoins,
    rewardCrystals: DAILY_MILESTONE_CHEST_T2.rewardCrystals,
    rewardSpins: DAILY_MILESTONE_CHEST_T2.rewardSpins,
  };
}

export function claimAchievementTierInState(
  state: DailyChallengesState,
  achievementId: string,
  tierNumber: number
): {
  nextState: DailyChallengesState;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins: number;
  rewardTrailId?: string;
  rewardHeroId?: string;
} | null {
  const synced = syncDailyStateWithToday(state);
  const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === achievementId);
  const achList = syncAchievementsList(synced.achievements);
  const prog = achList.find((a) => a.id === achievementId);
  const tierDef = def?.tiers.find((t) => t.tier === tierNumber);

  if (!def || !prog || !tierDef) return null;
  if (prog.claimedTiers.includes(tierNumber) || prog.progress < tierDef.target) {
    return null;
  }

  const nextAchList = achList.map((a) =>
    a.id === achievementId
      ? { ...a, claimedTiers: [...a.claimedTiers, tierNumber].sort((x, y) => x - y) }
      : a
  );

  return {
    nextState: {
      ...synced,
      achievements: nextAchList,
    },
    rewardCoins: tierDef.rewardCoins,
    rewardCrystals: tierDef.rewardCrystals,
    rewardSpins: tierDef.rewardSpins || 0,
    rewardTrailId: tierDef.rewardTrailId,
    rewardHeroId: tierDef.rewardHeroId,
  };
}

export function getClaimableDailyCount(state: DailyChallengesState): number {
  const synced = syncDailyStateWithToday(state);
  const loginCount = synced.dailyBonusClaimed ? 0 : 1;
  const checkpointCount =
    synced.dailyCheckpoint && synced.dailyCheckpoint.unlocked && !synced.dailyCheckpoint.claimed
      ? 1
      : 0;

  const completedDailyCount = synced.challenges.filter((c) => c.progress >= c.target).length;
  const milestones = synced.dailyQuestMilestones;
  const milestoneChestCount =
    (completedDailyCount >= DAILY_MILESTONE_CHEST_T1.requiredCompleted && !milestones?.tier1Claimed
      ? 1
      : 0) +
    (completedDailyCount >= DAILY_MILESTONE_CHEST_T2.requiredCompleted && !milestones?.tier2Claimed
      ? 1
      : 0);

  let achievementCount = 0;
  for (const ach of syncAchievementsList(synced.achievements)) {
    const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === ach.id);
    if (!def) continue;
    for (const tier of def.tiers) {
      if (ach.progress >= tier.target && !ach.claimedTiers.includes(tier.tier)) {
        achievementCount++;
      }
    }
  }

  const claimableIds = new Set<string>();

  for (const c of synced.challenges) {
    if (c.progress >= c.target && !c.claimed) claimableIds.add(c.id);
  }
  for (const m of synced.miniMissions || []) {
    if (m.progress >= m.target && !m.claimed) claimableIds.add(m.id);
  }
  for (const w of synced.weeklyBounties || []) {
    if (w.progress >= w.target && !w.claimed) claimableIds.add(w.id);
  }
  for (const h of synced.missionHistory || []) {
    if (h.progress >= h.target && !h.claimed) claimableIds.add(h.id);
  }

  return loginCount + checkpointCount + milestoneChestCount + achievementCount + claimableIds.size;
}
