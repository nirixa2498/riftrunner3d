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
  LoginStreakMilestone,
  PlayerStats,
  PreRunBoosterId,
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
  spins?: number;
  boosterId?: PreRunBoosterId;
  label: string;
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  { day: 1, coins: 60, crystals: 5, label: 'Day 1 Welcome' },
  { day: 2, coins: 90, crystals: 8, label: 'Day 2 Momentum' },
  { day: 3, coins: 120, crystals: 12, label: 'Day 3 Sky Scout' },
  { day: 4, coins: 160, crystals: 15, boosterId: 'shield', label: 'Day 4 Rift Breaker' },
  { day: 5, coins: 200, crystals: 20, label: 'Day 5 Vanguard' },
  { day: 6, coins: 250, crystals: 25, label: 'Day 6 Sky Marshal' },
  { day: 7, coins: 350, crystals: 40, spins: 1, label: 'Day 7 Grand Jackpot' },
  { day: 8, coins: 400, crystals: 45, label: 'Day 8 Apex Strider' },
  { day: 9, coins: 450, crystals: 50, boosterId: 'magnet', label: 'Day 9 Flux Magnet' },
  { day: 10, coins: 520, crystals: 58, spins: 1, label: 'Day 10 Horizon Knight' },
  { day: 11, coins: 580, crystals: 65, label: 'Day 11 Storm Rider' },
  { day: 12, coins: 650, crystals: 75, boosterId: 'multiplier', label: 'Day 12 Nova Surge' },
  { day: 13, coins: 750, crystals: 90, spins: 1, label: 'Day 13 Solar Herald' },
  { day: 14, coins: 1000, crystals: 125, spins: 2, label: 'Day 14 Chrono Crown' },
];

export interface DailyQuestStreakTier {
  days: 3 | 7;
  title: string;
  subtitle: string;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins: number;
  rewardBoosterId: PreRunBoosterId;
}

export const DAILY_QUEST_STREAK_TIERS: DailyQuestStreakTier[] = [
  {
    days: 3,
    title: '3-Day Quest Mastery Tier',
    subtitle: 'Complete all 4 Daily Quests 3 days in a row',
    rewardCoins: 360,
    rewardCrystals: 42,
    rewardSpins: 1,
    rewardBoosterId: 'shield',
  },
  {
    days: 7,
    title: '7-Day Grand Quest Chest',
    subtitle: 'Complete all 4 Daily Quests for 7 consecutive days',
    rewardCoins: 950,
    rewardCrystals: 110,
    rewardSpins: 2,
    rewardBoosterId: 'multiplier',
  },
];

export function getWeeklyStreakMultiplier(weeklyStreak: number): {
  streak: number;
  multiplier: number;
  bonusPct: number;
  label: string;
} {
  const s = Math.max(0, weeklyStreak);
  if (s >= 4) return { streak: s, multiplier: 2.0, bonusPct: 100, label: '4+ Week Streak · 2.0x Bounty Bonus' };
  if (s >= 3) return { streak: s, multiplier: 1.75, bonusPct: 75, label: '3-Week Streak · 1.75x Bounty Bonus' };
  if (s >= 2) return { streak: s, multiplier: 1.5, bonusPct: 50, label: '2-Week Streak · 1.5x Bounty Bonus' };
  if (s >= 1) return { streak: s, multiplier: 1.25, bonusPct: 25, label: '1-Week Streak · 1.25x Bounty Bonus' };
  return { streak: 0, multiplier: 1.0, bonusPct: 0, label: 'Complete Weekly Bounties to Activate Bonus' };
}

export function getDailyQuestStreakBonus(dailyQuestStreak: number): {
  streak: number;
  multiplier: number;
  bonusPct: number;
  label: string;
} {
  const s = Math.max(0, Math.floor(dailyQuestStreak));
  if (s >= 7) return { streak: s, multiplier: 1.5, bonusPct: 50, label: '7+ Day Streak · 1.5x Bounty Bonus' };
  if (s >= 5) return { streak: s, multiplier: 1.35, bonusPct: 35, label: '5+ Day Streak · 1.35x Bounty Bonus' };
  if (s >= 3) return { streak: s, multiplier: 1.25, bonusPct: 25, label: '3+ Day Streak · 1.25x Bounty Bonus' };
  if (s >= 2) return { streak: s, multiplier: 1.1, bonusPct: 10, label: '2-Day Streak · 1.1x Bounty Bonus' };
  return { streak: s, multiplier: 1.0, bonusPct: 0, label: 'Finish all 4 quests 2+ days in a row for +10% to +50% bounty bonus' };
}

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

export function getPrevIsoWeekKey(date: Date = new Date()): string {
  const prev = new Date(date.getTime());
  prev.setDate(prev.getDate() - 7);
  return getIsoWeekKey(prev);
}

interface ChallengeTemplate {
  id: string;
  title: string;
  description: string;
  metric: DailyChallenge['metric'];
  target: number;
  rewardCoins: number;
  rewardCrystals: number;
  rewardBoosterId?: PreRunBoosterId;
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
    id: 'coins_150',
    title: 'Sky Bounty Gatherer',
    description: 'Collect 150 sky coins across runs today',
    metric: 'coins',
    target: 150,
    rewardCoins: 125,
    rewardCrystals: 12,
  },
  {
    id: 'coins_300',
    title: 'Sky Treasure Sweep',
    description: 'Collect 300 coins across runs today',
    metric: 'coins',
    target: 300,
    rewardCoins: 160,
    rewardCrystals: 14,
  },
  {
    id: 'coins_500',
    title: 'Golden Sky Hoard',
    description: 'Collect 500 coins across runs today',
    metric: 'coins',
    target: 500,
    rewardCoins: 220,
    rewardCrystals: 20,
    rewardBoosterId: 'magnet',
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
    id: 'dist_1500',
    title: 'Sky Bridge Sprint: 1,500m',
    description: 'Sprint 1,500m across sky islands today',
    metric: 'distance',
    target: 1500,
    rewardCoins: 155,
    rewardCrystals: 14,
    rewardBoosterId: 'shield',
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
  {
    id: 'dist_3500',
    title: 'Cloud Horizon Marathon',
    description: 'Cover 3,500m cumulative distance across sky worlds today',
    metric: 'distance',
    target: 3500,
    rewardCoins: 260,
    rewardCrystals: 24,
    rewardBoosterId: 'multiplier',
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
    rewardBoosterId: 'shield',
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
    id: 'jumps_18',
    title: 'Sky Leap Acrobat',
    description: 'Execute 18 Rift Jumps across runs today',
    metric: 'jumps',
    target: 18,
    rewardCoins: 120,
    rewardCrystals: 13,
    rewardBoosterId: 'magnet',
  },
  {
    id: 'dashes_6',
    title: 'Rift Dash Ignition',
    description: 'Trigger 6 supersonic Rift Dashes during gameplay today',
    metric: 'dashes',
    target: 6,
    rewardCoins: 140,
    rewardCrystals: 15,
    rewardBoosterId: 'shield',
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
  {
    id: 'crystals_20',
    title: 'Aether Crystal Hunt',
    description: 'Harvest 20 glowing Rift Crystals across runs today',
    metric: 'crystals',
    target: 20,
    rewardCoins: 150,
    rewardCrystals: 18,
    rewardBoosterId: 'magnet',
  },
  {
    id: 'crystals_35',
    title: 'Prismatic Crystal Surge',
    description: 'Collect 35 Rift Crystals across runs today',
    metric: 'crystals',
    target: 35,
    rewardCoins: 210,
    rewardCrystals: 24,
    rewardBoosterId: 'multiplier',
  },
  {
    id: 'obstacles_25',
    title: 'Rift Vanguard Blitz',
    description: 'Shatter or clear 25 obstacles across runs today',
    metric: 'obstacles_cleared',
    target: 25,
    rewardCoins: 210,
    rewardCrystals: 22,
  },
  {
    id: 'dashes_12',
    title: 'Supersonic Overdrive',
    description: 'Perform 12 Rift Dashes across runs today',
    metric: 'dashes',
    target: 12,
    rewardCoins: 200,
    rewardCrystals: 20,
    rewardBoosterId: 'multiplier',
  },
  {
    id: 'jumps_35',
    title: 'Stratosphere Vaults',
    description: 'Perform 35 Rift Jumps and double jumps today',
    metric: 'jumps',
    target: 35,
    rewardCoins: 175,
    rewardCrystals: 18,
  },
  {
    id: 'combo_25',
    title: 'Hyperdrive Surge',
    description: 'Hit a 25x Neon Hyperdrive combo chain in one run',
    metric: 'max_combo',
    target: 25,
    rewardCoins: 250,
    rewardCrystals: 26,
    rewardBoosterId: 'multiplier',
    singleRun: true,
  },
  {
    id: 'slides_15',
    title: 'Laser Limbo Master',
    description: 'Execute 15 low tactical slides under sky beams today',
    metric: 'slides',
    target: 15,
    rewardCoins: 175,
    rewardCrystals: 19,
    rewardBoosterId: 'shield',
  },
  {
    id: 'dashes_20',
    title: 'Quantum Warp Blitz',
    description: 'Unleash 20 supersonic Rift Dashes across runs today',
    metric: 'dashes',
    target: 20,
    rewardCoins: 240,
    rewardCrystals: 25,
    rewardBoosterId: 'multiplier',
  },
  {
    id: 'obstacles_40',
    title: 'Sky Titan Destroyer',
    description: 'Shatter or clear 40 obstacles with Dash, Slash, or clean dodges',
    metric: 'obstacles_cleared',
    target: 40,
    rewardCoins: 280,
    rewardCrystals: 30,
    rewardBoosterId: 'shield',
  },
  {
    id: 'crystals_50',
    title: 'Astral Shard Harvester',
    description: 'Harvest 50 prismatic Rift Crystals across runs today',
    metric: 'crystals',
    target: 50,
    rewardCoins: 260,
    rewardCrystals: 32,
    rewardBoosterId: 'magnet',
  },
];

const CHALLENGE_POOL_DYNAMIC_BLITZ: ChallengeTemplate[] = [
  {
    id: 'dyn_prism_surge_12',
    title: 'Prism Surge Sprint',
    description: 'Harvest 12 Rift Crystals inside a single run for a high crystal payout',
    metric: 'crystals',
    target: 12,
    rewardCoins: 190,
    rewardCrystals: 26,
    rewardBoosterId: 'magnet',
    singleRun: true,
  },
  {
    id: 'dyn_shockwave_dash_15',
    title: 'Shockwave Overdrive',
    description: 'Unleash 15 Neon Rift Dashes across today’s runs',
    metric: 'dashes',
    target: 15,
    rewardCoins: 215,
    rewardCrystals: 24,
    rewardBoosterId: 'shield',
  },
  {
    id: 'dyn_combo_cascade_20',
    title: 'Neon Combo Cascade',
    description: 'Build an unbroken 20x Combo Chain in a single run',
    metric: 'max_combo',
    target: 20,
    rewardCoins: 225,
    rewardCrystals: 25,
    singleRun: true,
  },
  {
    id: 'dyn_coin_slipstream_180',
    title: 'Golden Slipstream',
    description: 'Collect 180 Sky Coins inside one continuous run',
    metric: 'coins',
    target: 180,
    rewardCoins: 205,
    rewardCrystals: 22,
    singleRun: true,
  },
  {
    id: 'dyn_gauntlet_shatter_16',
    title: 'Gauntlet Annihilator',
    description: 'Clear or shatter 16 hazards in a single run',
    metric: 'obstacles_cleared',
    target: 16,
    rewardCoins: 220,
    rewardCrystals: 24,
    rewardBoosterId: 'multiplier',
    singleRun: true,
  },
  {
    id: 'dyn_crystal_cyclone_45',
    title: 'Crystal Cyclone',
    description: 'Collect 45 Rift Crystals across any runs today',
    metric: 'crystals',
    target: 45,
    rewardCoins: 250,
    rewardCrystals: 32,
    rewardBoosterId: 'magnet',
  },
  {
    id: 'dyn_cloudbreak_jumps_28',
    title: 'Cloudbreak Ascent',
    description: 'Perform 28 Rift Jumps & double jumps across runs today',
    metric: 'jumps',
    target: 28,
    rewardCoins: 185,
    rewardCrystals: 20,
  },
  {
    id: 'dyn_phantom_slides_12',
    title: 'Phantom Drift Slide',
    description: 'Execute 12 low tactical slides under sky hazards today',
    metric: 'slides',
    target: 12,
    rewardCoins: 180,
    rewardCrystals: 20,
    rewardBoosterId: 'shield',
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
  {
    key: 'mini_jumps_mission',
    metric: 'jumps',
    singleRun: false,
    titles: ['Sky Acrobat', 'Cloud Vaulter', 'Aerial Strider'],
    targets: [12, 24, 40],
    buildDescription: (t) => `Perform ${t} jumps across sky runs`,
    coinsPerUnit: 6.5,
    crystalsBase: 12,
  },
  {
    key: 'mini_dashes_mission',
    metric: 'dashes',
    singleRun: false,
    titles: ['Rift Igniter', 'Plasma Sprinter', 'Hyper Dasher'],
    targets: [4, 8, 12],
    buildDescription: (t) => `Trigger ${t} Rift Dashes during runs`,
    coinsPerUnit: 18,
    crystalsBase: 15,
  },
  {
    key: 'mini_crystal_burst_run',
    metric: 'crystals',
    singleRun: true,
    titles: ['Shard Cyclone', 'Crystal Nova Trial', 'Radiant Harvest'],
    targets: [8, 12, 18],
    buildDescription: (t) => `Harvest ${t} glowing crystals in a single run`,
    coinsPerUnit: 12,
    crystalsBase: 18,
  },
  {
    key: 'mini_dash_shockwave_run',
    metric: 'dashes',
    singleRun: true,
    titles: ['Shockwave Runner', 'Neon Warp Burst', 'Rift Pulse Trial'],
    targets: [4, 7, 10],
    buildDescription: (t) => `Unleash ${t} Rift Dashes in one run`,
    coinsPerUnit: 22,
    crystalsBase: 17,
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

export interface SeasonalThemeSpec {
  seasonName: string;
  seasonBadge: string;
  bounties: Array<{
    key: string;
    title: string;
    description: string;
    metric: DailyChallenge['metric'];
    target: number;
    rewardArmorId: string;
    rewardArmorName: string;
    rewardCoins: number;
    rewardCrystals: number;
  }>;
}

const SEASONAL_BOUNTY_ROTATIONS: SeasonalThemeSpec[] = [
  {
    seasonName: 'Solar Equinox Season',
    seasonBadge: 'Solar Season',
    bounties: [
      {
        key: 'solar_obstacles',
        title: 'Solar Vanguard: Shatter 60 Obstacles',
        description: 'Destroy or clear 60 obstacles this week to unlock Celestial Valkyrie armor.',
        metric: 'obstacles_cleared',
        target: 60,
        rewardArmorId: 'armor_celestial_valkyrie',
        rewardArmorName: 'Celestial Valkyrie',
        rewardCoins: 450,
        rewardCrystals: 40,
      },
      {
        key: 'solar_distance',
        title: 'Equinox Voyager: 5,000m Distance',
        description: 'Run 5,000m cumulative distance this week to unlock Obsidian Sovereign armor.',
        metric: 'distance',
        target: 5000,
        rewardArmorId: 'armor_obsidian_sovereign',
        rewardArmorName: 'Obsidian Sovereign',
        rewardCoins: 600,
        rewardCrystals: 55,
      },
      {
        key: 'solar_coins',
        title: 'Sunfire Vault: Collect 450 Coins',
        description: 'Collect 450 sky coins this week to unlock Aether Seraph armor.',
        metric: 'coins',
        target: 450,
        rewardArmorId: 'armor_aether_seraph',
        rewardArmorName: 'Aether Seraph',
        rewardCoins: 400,
        rewardCrystals: 35,
      },
    ],
  },
  {
    seasonName: 'Cyber Monsoon Season',
    seasonBadge: 'Cyber Season',
    bounties: [
      {
        key: 'cyber_dashes',
        title: 'Hyper-Volt Blitz: 35 Rift Dashes',
        description: 'Perform 35 Rift Dashes this week to unlock Aether Seraph armor.',
        metric: 'dashes',
        target: 35,
        rewardArmorId: 'armor_aether_seraph',
        rewardArmorName: 'Aether Seraph',
        rewardCoins: 480,
        rewardCrystals: 45,
      },
      {
        key: 'cyber_crystals',
        title: 'Prism Surge: Harvest 90 Crystals',
        description: 'Collect 90 Rift Crystals across runs this week to unlock Celestial Valkyrie armor.',
        metric: 'crystals',
        target: 90,
        rewardArmorId: 'armor_celestial_valkyrie',
        rewardArmorName: 'Celestial Valkyrie',
        rewardCoins: 550,
        rewardCrystals: 50,
      },
      {
        key: 'cyber_obstacles',
        title: 'Neon Breaker: Clear 75 Obstacles',
        description: 'Clear 75 obstacles this week to unlock Obsidian Sovereign armor.',
        metric: 'obstacles_cleared',
        target: 75,
        rewardArmorId: 'armor_obsidian_sovereign',
        rewardArmorName: 'Obsidian Sovereign',
        rewardCoins: 620,
        rewardCrystals: 55,
      },
    ],
  },
  {
    seasonName: 'Astral Zenith Season',
    seasonBadge: 'Astral Season',
    bounties: [
      {
        key: 'astral_jumps',
        title: 'Starfall Acrobat: 120 Rift Jumps',
        description: 'Execute 120 Rift Jumps this week to unlock Celestial Valkyrie armor.',
        metric: 'jumps',
        target: 120,
        rewardArmorId: 'armor_celestial_valkyrie',
        rewardArmorName: 'Celestial Valkyrie',
        rewardCoins: 460,
        rewardCrystals: 42,
      },
      {
        key: 'astral_distance',
        title: 'Zenith Horizon: 6,000m Run',
        description: 'Travel 6,000m across floating worlds this week to unlock Obsidian Sovereign armor.',
        metric: 'distance',
        target: 6000,
        rewardArmorId: 'armor_obsidian_sovereign',
        rewardArmorName: 'Obsidian Sovereign',
        rewardCoins: 650,
        rewardCrystals: 60,
      },
      {
        key: 'astral_crystals',
        title: 'Aether Sovereign: 75 Crystals',
        description: 'Collect 75 crystals this week to unlock Aether Seraph armor.',
        metric: 'crystals',
        target: 75,
        rewardArmorId: 'armor_aether_seraph',
        rewardArmorName: 'Aether Seraph',
        rewardCoins: 440,
        rewardCrystals: 40,
      },
    ],
  },
  {
    seasonName: 'Crimson Forge Season',
    seasonBadge: 'Crimson Season',
    bounties: [
      {
        key: 'crimson_slides',
        title: 'Shadow Tactician: 40 Tactical Slides',
        description: 'Execute 40 low tactical slides this week to unlock Obsidian Sovereign armor.',
        metric: 'slides',
        target: 40,
        rewardArmorId: 'armor_obsidian_sovereign',
        rewardArmorName: 'Obsidian Sovereign',
        rewardCoins: 500,
        rewardCrystals: 46,
      },
      {
        key: 'crimson_coins',
        title: 'Forge Treasury: 600 Coins',
        description: 'Collect 600 coins across runs this week to unlock Aether Seraph armor.',
        metric: 'coins',
        target: 600,
        rewardArmorId: 'armor_aether_seraph',
        rewardArmorName: 'Aether Seraph',
        rewardCoins: 520,
        rewardCrystals: 48,
      },
      {
        key: 'crimson_dashes',
        title: 'Overdrive Crusher: 40 Rift Dashes',
        description: 'Perform 40 Rift Dashes this week to unlock Celestial Valkyrie armor.',
        metric: 'dashes',
        target: 40,
        rewardArmorId: 'armor_celestial_valkyrie',
        rewardArmorName: 'Celestial Valkyrie',
        rewardCoins: 580,
        rewardCrystals: 52,
      },
    ],
  },
];

export function getSeasonalRotationForWeek(weekKey: string): SeasonalThemeSpec {
  const seed = hashDateKey(weekKey);
  return SEASONAL_BOUNTY_ROTATIONS[seed % SEASONAL_BOUNTY_ROTATIONS.length];
}

export function generateWeeklyBounties(weekKey: string): WeeklyBounty[] {
  const season = getSeasonalRotationForWeek(weekKey);
  return season.bounties.map((item) => ({
    id: `${weekKey}_${item.key}`,
    title: item.title,
    description: item.description,
    metric: item.metric,
    target: item.target,
    progress: 0,
    rewardArmorId: item.rewardArmorId,
    rewardArmorName: item.rewardArmorName,
    rewardCoins: item.rewardCoins,
    rewardCrystals: item.rewardCrystals,
    claimed: false,
    seasonName: season.seasonName,
    seasonBadge: season.seasonBadge,
    isSeasonal: true,
  }));
}

export function generateDailyChallengesForDate(dateKey: string): DailyChallenge[] {
  const seed = hashDateKey(dateKey);
  const rng1 = nextSeededInt(seed);
  const rng2 = nextSeededInt(rng1);
  const rng3 = nextSeededInt(rng2);

  const coinTemplate = CHALLENGE_POOL_COINS[seed % CHALLENGE_POOL_COINS.length];
  const distTemplate = CHALLENGE_POOL_DISTANCE[rng1 % CHALLENGE_POOL_DISTANCE.length];

  // Pick a dynamic blitz quest featuring strong crystal + coin rewards
  const dynamicTemplate =
    CHALLENGE_POOL_DYNAMIC_BLITZ[rng2 % CHALLENGE_POOL_DYNAMIC_BLITZ.length];

  // Rotate a distinct 4th quest whose metric differs from the other 3 active quests
  const combinedSkillPool = [...CHALLENGE_POOL_SKILLS, ...CHALLENGE_POOL_DYNAMIC_BLITZ];
  const usedMetrics = new Set<DailyChallenge['metric']>([
    coinTemplate.metric,
    distTemplate.metric,
    dynamicTemplate.metric,
  ]);
  const distinctCandidates = combinedSkillPool.filter((tpl) => !usedMetrics.has(tpl.metric));
  const bonusPool = distinctCandidates.length > 0 ? distinctCandidates : combinedSkillPool;
  const bonusTemplate = bonusPool[rng3 % bonusPool.length];

  return [coinTemplate, distTemplate, dynamicTemplate, bonusTemplate].map((tpl) => ({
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

const MAX_MISSION_HISTORY = 60;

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
      dailyQuestStreak: 0,
      lastAllDailyCompletedDateKey: '',
      claimedDailyQuestStreakTiers: [],
      weeklyCompletionStreak: 0,
      lastCompletedWeeklyKey: '',
      achievements: syncAchievementsList(existing?.achievements),
      dailyQuestRerollDateKey: today,
      dailyQuestRerollUsed: false,
      dailyQuestCurrencyRerollDateKey: today,
      dailyQuestCurrencyRerollUsed: false,
      dailyInstantCrystalsDateKey: today,
      dailyInstantCrystalsClaimed: false,
      dailyInstantBoosterDateKey: today,
      dailyInstantBoosterClaimed: false,
    };
    return baseState;
  }

  const syncedHistory = mergeCompletedIntoHistory(
    existing.missionHistory,
    existing.challenges,
    existing.miniMissions,
    existing.currentDateKey || today
  );

  const prevWeekKey = getPrevIsoWeekKey(now);
  const needsWeekly =
    existing.weeklyKey !== weekKey ||
    !Array.isArray(existing.weeklyBounties) ||
    existing.weeklyBounties.length === 0;
  const resolvedWeeklyBounties = needsWeekly
    ? generateWeeklyBounties(weekKey)
    : existing.weeklyBounties!;

  // Carry weekly completion streak only if last completed week was this week or immediately previous week
  let carriedWeeklyStreak = Math.max(0, existing.weeklyCompletionStreak || 0);
  if (
    existing.lastCompletedWeeklyKey &&
    existing.lastCompletedWeeklyKey !== weekKey &&
    existing.lastCompletedWeeklyKey !== prevWeekKey
  ) {
    carriedWeeklyStreak = 0;
  }

  // Carry daily quest streak if completed today or yesterday
  let carriedQuestStreak = Math.max(0, existing.dailyQuestStreak || 0);
  if (
    existing.lastAllDailyCompletedDateKey &&
    existing.lastAllDailyCompletedDateKey !== today &&
    existing.lastAllDailyCompletedDateKey !== yesterday
  ) {
    carriedQuestStreak = 0;
  }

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
      dailyQuestStreak: carriedQuestStreak,
      claimedDailyQuestStreakTiers: existing.claimedDailyQuestStreakTiers || [],
      weeklyCompletionStreak: carriedWeeklyStreak,
      lastCompletedWeeklyKey: existing.lastCompletedWeeklyKey || '',
      achievements: syncedAchievements,
      dailyQuestRerollDateKey: today,
      dailyQuestRerollUsed:
        existing.dailyQuestRerollDateKey === today
          ? Boolean(existing.dailyQuestRerollUsed)
          : false,
      dailyQuestCurrencyRerollDateKey: today,
      dailyQuestCurrencyRerollUsed:
        existing.dailyQuestCurrencyRerollDateKey === today
          ? Boolean(existing.dailyQuestCurrencyRerollUsed)
          : false,
      dailyInstantCrystalsDateKey: today,
      dailyInstantCrystalsClaimed:
        existing.dailyInstantCrystalsDateKey === today
          ? Boolean(existing.dailyInstantCrystalsClaimed)
          : false,
      dailyInstantBoosterDateKey: today,
      dailyInstantBoosterClaimed:
        existing.dailyInstantBoosterDateKey === today
          ? Boolean(existing.dailyInstantBoosterClaimed)
          : false,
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
    dailyQuestStreak: carriedQuestStreak,
    lastAllDailyCompletedDateKey: existing.lastAllDailyCompletedDateKey || '',
    claimedDailyQuestStreakTiers: existing.claimedDailyQuestStreakTiers || [],
    weeklyCompletionStreak: carriedWeeklyStreak,
    lastCompletedWeeklyKey: existing.lastCompletedWeeklyKey || '',
    achievements: syncedAchievements,
    dailyQuestRerollDateKey: today,
    dailyQuestRerollUsed: false,
    dailyQuestCurrencyRerollDateKey: today,
    dailyQuestCurrencyRerollUsed: false,
    dailyInstantCrystalsDateKey: today,
    dailyInstantCrystalsClaimed: false,
    dailyInstantBoosterDateKey: today,
    dailyInstantBoosterClaimed: false,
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
    case 'jumps':
      return stats.jumpsCount || 0;
    case 'dashes':
      return stats.dashesCount || 0;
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

  const allDailyCompleteToday =
    updatedChallenges.length > 0 && updatedChallenges.every((c) => c.progress >= c.target);
  let nextDailyQuestStreak = synced.dailyQuestStreak || 0;
  let nextLastAllCompleted = synced.lastAllDailyCompletedDateKey || '';
  if (allDailyCompleteToday && nextLastAllCompleted !== synced.currentDateKey) {
    const yesterdayKey = getYesterdayDateKey();
    nextDailyQuestStreak =
      nextLastAllCompleted === yesterdayKey ? nextDailyQuestStreak + 1 : 1;
    nextLastAllCompleted = synced.currentDateKey;
  }

  const allWeeklyComplete =
    updatedWeekly.length > 0 && updatedWeekly.every((wb) => wb.progress >= wb.target);
  const currentWeek = synced.weeklyKey || getIsoWeekKey();
  let nextWeeklyStreak = synced.weeklyCompletionStreak || 0;
  let nextLastWeeklyKey = synced.lastCompletedWeeklyKey || '';
  if (allWeeklyComplete && nextLastWeeklyKey !== currentWeek) {
    const prevWeek = getPrevIsoWeekKey();
    nextWeeklyStreak = nextLastWeeklyKey === prevWeek ? nextWeeklyStreak + 1 : 1;
    nextLastWeeklyKey = currentWeek;
  }

  return {
    ...synced,
    challenges: updatedChallenges,
    miniMissions: updatedMiniMissions,
    weeklyBounties: updatedWeekly,
    missionHistory: updatedHistory,
    dailyCheckpoint: updatedCheckpoint,
    achievements: updatedAchievements,
    dailyQuestStreak: nextDailyQuestStreak,
    lastAllDailyCompletedDateKey: nextLastAllCompleted,
    weeklyCompletionStreak: nextWeeklyStreak,
    lastCompletedWeeklyKey: nextLastWeeklyKey,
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

export const DAILY_CURRENCY_REROLL_COSTS = {
  coins: 60,
  crystals: 8,
} as const;

export const DAILY_INSTANT_CRYSTALS_AMOUNT = 10;

export function hasFreeDailyQuestRerollToken(state: DailyChallengesState): boolean {
  const synced = syncDailyStateWithToday(state);
  return !(
    synced.dailyQuestRerollDateKey === synced.currentDateKey && synced.dailyQuestRerollUsed
  );
}

export function hasCurrencyDailyQuestReroll(state: DailyChallengesState): boolean {
  const synced = syncDailyStateWithToday(state);
  return !(
    synced.dailyQuestCurrencyRerollDateKey === synced.currentDateKey &&
    synced.dailyQuestCurrencyRerollUsed
  );
}

function buildReplacementChallenge(
  synced: DailyChallengesState,
  targetIdx: number,
  targetTitle: string,
  excludedTitles: Set<string>,
  seedSalt: number
): DailyChallenge | null {
  const allTemplates = [
    ...CHALLENGE_POOL_COINS,
    ...CHALLENGE_POOL_DISTANCE,
    ...CHALLENGE_POOL_SKILLS,
    ...CHALLENGE_POOL_DYNAMIC_BLITZ,
  ];
  const candidates = allTemplates.filter(
    (tpl) => !excludedTitles.has(tpl.title) && tpl.title !== targetTitle
  );
  const pool =
    candidates.length > 0 ? candidates : allTemplates.filter((t) => t.title !== targetTitle);
  if (pool.length === 0) return null;

  const rng = (Date.now() ^ Math.imul(targetIdx + 1 + seedSalt, 2654435761)) >>> 0;
  const chosen = pool[rng % pool.length];
  return {
    ...chosen,
    id: `${synced.currentDateKey}_${chosen.id}_rr_${rng.toString(36)}`,
    progress: 0,
    claimed: false,
    singleRun: Boolean(chosen.singleRun || chosen.metric === 'max_combo'),
    isMiniMission: false,
  };
}

export function rerollDailyQuestInState(
  state: DailyChallengesState,
  challengeId: string
): DailyChallengesState | null {
  const synced = syncDailyStateWithToday(state);
  if (!hasFreeDailyQuestRerollToken(synced)) {
    return null;
  }

  const targetIdx = synced.challenges.findIndex((c) => c.id === challengeId);
  if (targetIdx < 0) return null;

  const target = synced.challenges[targetIdx];
  if (target.claimed || target.progress >= target.target) {
    return null;
  }

  const activeTitles = new Set(synced.challenges.map((c) => c.title));
  const replacement = buildReplacementChallenge(synced, targetIdx, target.title, activeTitles, 11);
  if (!replacement) return null;

  const nextChallenges = synced.challenges.map((ch, idx) =>
    idx === targetIdx ? replacement : ch
  );

  return {
    ...synced,
    challenges: nextChallenges,
    dailyQuestRerollDateKey: synced.currentDateKey,
    dailyQuestRerollUsed: true,
  };
}

export function rerollDailyQuestWithCurrency(
  state: DailyChallengesState,
  challengeId: string,
  currency: 'coins' | 'crystals'
): {
  nextState: DailyChallengesState;
  costCoins: number;
  costCrystals: number;
} | null {
  const synced = syncDailyStateWithToday(state);
  if (!hasCurrencyDailyQuestReroll(synced)) {
    return null;
  }

  const targetIdx = synced.challenges.findIndex((c) => c.id === challengeId);
  if (targetIdx < 0) return null;

  const target = synced.challenges[targetIdx];
  if (target.claimed || target.progress >= target.target) {
    return null;
  }

  const activeTitles = new Set(synced.challenges.map((c) => c.title));
  const replacement = buildReplacementChallenge(synced, targetIdx, target.title, activeTitles, 29);
  if (!replacement) return null;

  const nextChallenges = synced.challenges.map((ch, idx) =>
    idx === targetIdx ? replacement : ch
  );

  return {
    nextState: {
      ...synced,
      challenges: nextChallenges,
      dailyQuestCurrencyRerollDateKey: synced.currentDateKey,
      dailyQuestCurrencyRerollUsed: true,
    },
    costCoins: currency === 'coins' ? DAILY_CURRENCY_REROLL_COSTS.coins : 0,
    costCrystals: currency === 'crystals' ? DAILY_CURRENCY_REROLL_COSTS.crystals : 0,
  };
}

export function refreshDailyQuestsViaAdInState(
  state: DailyChallengesState
): DailyChallengesState {
  const synced = syncDailyStateWithToday(state);
  const usedTitles = new Set(
    synced.challenges.filter((c) => c.progress >= c.target || c.claimed).map((c) => c.title)
  );

  const nextChallenges = synced.challenges.map((ch, idx) => {
    if (ch.claimed || ch.progress >= ch.target) {
      return ch;
    }
    const replacement = buildReplacementChallenge(synced, idx, ch.title, usedTitles, 47 + idx * 7);
    if (!replacement) return ch;
    usedTitles.add(replacement.title);
    return replacement;
  });

  return {
    ...synced,
    challenges: nextChallenges,
  };
}

export function getDailySupplyDropStatus(state: DailyChallengesState): {
  crystalsReady: boolean;
  crystalsAmount: number;
  boosterReady: boolean;
  boosterId: PreRunBoosterId;
} {
  const synced = syncDailyStateWithToday(state);
  const boosterCycle: PreRunBoosterId[] = ['shield', 'magnet', 'multiplier'];
  const boosterId = boosterCycle[hashDateKey(synced.currentDateKey) % boosterCycle.length];
  return {
    crystalsReady: !(
      synced.dailyInstantCrystalsDateKey === synced.currentDateKey &&
      synced.dailyInstantCrystalsClaimed
    ),
    crystalsAmount: DAILY_INSTANT_CRYSTALS_AMOUNT,
    boosterReady: !(
      synced.dailyInstantBoosterDateKey === synced.currentDateKey &&
      synced.dailyInstantBoosterClaimed
    ),
    boosterId,
  };
}

export function claimDailyInstantSupplyInState(
  state: DailyChallengesState,
  kind: 'crystals' | 'booster'
): {
  nextState: DailyChallengesState;
  rewardCrystals: number;
  rewardBoosterId?: PreRunBoosterId;
} | null {
  const synced = syncDailyStateWithToday(state);
  const status = getDailySupplyDropStatus(synced);
  if (kind === 'crystals') {
    if (!status.crystalsReady) return null;
    return {
      nextState: {
        ...synced,
        dailyInstantCrystalsDateKey: synced.currentDateKey,
        dailyInstantCrystalsClaimed: true,
      },
      rewardCrystals: status.crystalsAmount,
    };
  }
  if (!status.boosterReady) return null;
  return {
    nextState: {
      ...synced,
      dailyInstantBoosterDateKey: synced.currentDateKey,
      dailyInstantBoosterClaimed: true,
    },
    rewardCrystals: 0,
    rewardBoosterId: status.boosterId,
  };
}

export function claimMissionRewardInState(
  state: DailyChallengesState,
  challengeId: string
): {
  nextState: DailyChallengesState;
  rewardCoins: number;
  rewardCrystals: number;
  rewardBoosterId?: PreRunBoosterId;
  streakBonusPct: number;
} | null {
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

  const streakBonus = activeTarget
    ? getDailyQuestStreakBonus(synced.dailyQuestStreak || 0)
    : { multiplier: 1.0, bonusPct: 0 };
  const payoutCoins = Math.round(rewardSource.rewardCoins * streakBonus.multiplier);
  const payoutCrystals = Math.round(rewardSource.rewardCrystals * streakBonus.multiplier);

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
      toHistoryEntry(
        {
          ...rewardSource,
          rewardCoins: payoutCoins,
          rewardCrystals: payoutCrystals,
          claimed: true,
        },
        synced.currentDateKey,
        sourceKind,
        nowIso
      ),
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
    rewardCoins: payoutCoins,
    rewardCrystals: payoutCrystals,
    rewardBoosterId: activeTarget?.rewardBoosterId,
    streakBonusPct: streakBonus.bonusPct,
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

  const weeklyBonus = getWeeklyStreakMultiplier(synced.weeklyCompletionStreak || 0);
  const nextBounties = bounties.map((b) => (b.id === bountyId ? { ...b, claimed: true } : b));
  const boostedCoins = Math.round(target.rewardCoins * weeklyBonus.multiplier);
  const boostedCrystals = Math.round(target.rewardCrystals * weeklyBonus.multiplier);
  const nowIso = new Date().toISOString();
  const historyEntry: DailyMissionHistoryEntry = {
    id: target.id,
    dateKey: synced.currentDateKey,
    title: target.title,
    description: `${target.description} (Unlocked ${target.rewardArmorName})`,
    metric: target.metric,
    target: target.target,
    progress: target.progress,
    rewardCoins: boostedCoins,
    rewardCrystals: boostedCrystals,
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
    rewardCoins: boostedCoins,
    rewardCrystals: boostedCrystals,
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

export function claimDailyQuestStreakRewardInState(
  state: DailyChallengesState,
  daysTier: 3 | 7
): {
  nextState: DailyChallengesState;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins: number;
  rewardBoosterId: PreRunBoosterId;
} | null {
  const synced = syncDailyStateWithToday(state);
  const tierDef = DAILY_QUEST_STREAK_TIERS.find((t) => t.days === daysTier);
  const currentStreak = synced.dailyQuestStreak || 0;
  const claimedTiers = synced.claimedDailyQuestStreakTiers || [];
  if (!tierDef || currentStreak < tierDef.days || claimedTiers.includes(tierDef.days)) {
    return null;
  }

  return {
    nextState: {
      ...synced,
      claimedDailyQuestStreakTiers: [...claimedTiers, tierDef.days].sort((a, b) => a - b),
      unlockedBadges: Array.from(
        new Set([
          ...(synced.unlockedBadges || []),
          tierDef.days === 7 ? 'Grand Quest Master (7d)' : 'Quest Streak Champion (3d)',
        ])
      ),
    },
    rewardCoins: tierDef.rewardCoins,
    rewardCrystals: tierDef.rewardCrystals,
    rewardSpins: tierDef.rewardSpins,
    rewardBoosterId: tierDef.rewardBoosterId,
  };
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

  let milestoneCount = 0;
  const claimedMilestones = new Set(synced.claimedStreakMilestones || []);
  for (const m of LOGIN_STREAK_MILESTONES) {
    if (synced.loginStreak >= m.days && !claimedMilestones.has(m.days)) {
      milestoneCount++;
    }
  }

  const questStreakCount = DAILY_QUEST_STREAK_TIERS.filter(
    (t) =>
      (synced.dailyQuestStreak || 0) >= t.days &&
      !(synced.claimedDailyQuestStreakTiers || []).includes(t.days)
  ).length;

  const supplyStatus = getDailySupplyDropStatus(synced);
  const supplyCount = (supplyStatus.crystalsReady ? 1 : 0) + (supplyStatus.boosterReady ? 1 : 0);

  return (
    loginCount +
    checkpointCount +
    milestoneChestCount +
    questStreakCount +
    achievementCount +
    milestoneCount +
    supplyCount +
    claimableIds.size
  );
}

export const LOGIN_STREAK_MILESTONES: LoginStreakMilestone[] = [
  {
    days: 1,
    title: 'Sky Initiate',
    badge: 'Spark Crest',
    rewardCoins: 75,
    rewardCrystals: 8,
    passiveBonusPct: 10,
  },
  {
    days: 3,
    title: 'Rift Pathfinder',
    badge: 'Ember Sigil',
    rewardCoins: 180,
    rewardCrystals: 18,
    rewardSpins: 1,
    passiveBonusPct: 25,
  },
  {
    days: 7,
    title: 'Solar Vanguard',
    badge: 'Apex Halo',
    rewardCoins: 420,
    rewardCrystals: 40,
    rewardSpins: 1,
    passiveBonusPct: 50,
  },
  {
    days: 14,
    title: 'Chrono Sovereign',
    badge: 'Astral Crown',
    rewardCoins: 900,
    rewardCrystals: 85,
    rewardSpins: 2,
    passiveBonusPct: 80,
  },
  {
    days: 30,
    title: 'Omega Mythic',
    badge: 'Celestial Core',
    rewardCoins: 2000,
    rewardCrystals: 200,
    rewardSpins: 5,
    passiveBonusPct: 120,
  },
];

export function claimStreakMilestoneInState(
  state: DailyChallengesState,
  milestoneDays: number
): {
  nextState: DailyChallengesState;
  rewardCoins: number;
  rewardCrystals: number;
  rewardSpins: number;
} | null {
  const synced = syncDailyStateWithToday(state);
  const milestone = LOGIN_STREAK_MILESTONES.find((m) => m.days === milestoneDays);
  if (!milestone || synced.loginStreak < milestone.days) return null;
  const claimed = synced.claimedStreakMilestones || [];
  if (claimed.includes(milestone.days)) return null;

  return {
    nextState: {
      ...synced,
      claimedStreakMilestones: [...claimed, milestone.days].sort((a, b) => a - b),
      unlockedBadges: Array.from(new Set([...(synced.unlockedBadges || []), milestone.badge])),
    },
    rewardCoins: milestone.rewardCoins,
    rewardCrystals: milestone.rewardCrystals,
    rewardSpins: milestone.rewardSpins || 0,
  };
}

export interface PassiveCoinBonusInfo {
  coinsPerMinute: number;
  streakBoostPct: number;
  pendingCoins: number;
  maxVaultCoins: number;
  fillPercent: number;
}

export function getPassiveCoinBonusInfo(
  lastPassiveClaimAt: number | undefined,
  loginStreak: number,
  highestUnlockedLevel: number,
  nowMs: number = Date.now()
): PassiveCoinBonusInfo {
  const streakBoostPct = LOGIN_STREAK_MILESTONES.reduce(
    (best, m) => (loginStreak >= m.days ? Math.max(best, m.passiveBonusPct) : best),
    0
  );
  const worldBonus = Math.min(8, Math.floor(Math.max(1, highestUnlockedLevel) / 10));
  const basePerMinute = 3 + worldBonus;
  const coinsPerMinute = Math.max(3, Math.round(basePerMinute * (1 + streakBoostPct / 100)));
  const maxVaultCoins = 240 + streakBoostPct * 2;
  const anchorMs =
    typeof lastPassiveClaimAt === 'number' && Number.isFinite(lastPassiveClaimAt)
      ? lastPassiveClaimAt
      : nowMs - 10 * 60 * 1000;
  const elapsedMinutes = Math.max(0, (nowMs - anchorMs) / 60000);
  const pendingCoins = Math.min(maxVaultCoins, Math.floor(elapsedMinutes * coinsPerMinute));
  const fillPercent = Math.min(100, Math.round((pendingCoins / Math.max(1, maxVaultCoins)) * 100));

  return {
    coinsPerMinute,
    streakBoostPct,
    pendingCoins,
    maxVaultCoins,
    fillPercent,
  };
}

export interface ResetCountdown {
  totalSeconds: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedHm: string;
  formattedHms: string;
  formattedDhm: string;
}

export function getTimeUntilNextDailyReset(now: Date = new Date()): ResetCountdown {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const totalSeconds = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    totalSeconds,
    days: 0,
    hours,
    minutes,
    seconds,
    formattedHm: `${hours}h ${pad(minutes)}m`,
    formattedHms: `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    formattedDhm: `${hours}h ${pad(minutes)}m`,
  };
}

export function getTimeUntilNextWeeklyReset(now: Date = new Date()): ResetCountdown {
  const day = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  const nextMonday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilMonday,
    0,
    0,
    0,
    0
  );
  const totalSeconds = Math.max(0, Math.floor((nextMonday.getTime() - now.getTime()) / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    totalSeconds,
    days,
    hours,
    minutes,
    seconds,
    formattedHm: `${days * 24 + hours}h ${pad(minutes)}m`,
    formattedHms: `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`,
    formattedDhm: `${days}d ${hours}h ${pad(minutes)}m`,
  };
}

