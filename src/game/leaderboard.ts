/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DifficultyMode, GameMode, LeaderboardEntry } from '../types/game';
import { GameSaveData } from './storage';
import { BOSS_RUSH_LEVEL_ID, ENDLESS_LEVEL_ID, getLevelConfig } from './levels';

const LEADERBOARD_KEY = 'rift_runner_3d_leaderboard_v1';
const PLAYER_NAME_KEY = 'rift_runner_3d_player_name_v1';
const DAILY_PAYOUT_STORAGE_KEY = 'rift_runner_3d_daily_lb_payout_v1';
const MAX_ENTRIES_PER_MODE = 25;

export type LeaderboardMetric = 'score' | 'distance';
export type LeaderboardModeFilter = 'all' | 'adventure' | 'endless' | 'boss_rush';
export type LeaderboardPeriod = 'daily' | 'all_time';

export interface DailyLeaderboardRewardTier {
  label: string;
  minRank: number;
  maxRank: number;
  rewardCoins: number;
  rewardCrystals: number;
}

export const DAILY_LEADERBOARD_REWARD_TIERS: DailyLeaderboardRewardTier[] = [
  { label: '#1 Champion', minRank: 1, maxRank: 1, rewardCoins: 300, rewardCrystals: 35 },
  { label: '#2 Silver Ace', minRank: 2, maxRank: 2, rewardCoins: 200, rewardCrystals: 25 },
  { label: '#3 Bronze Wing', minRank: 3, maxRank: 3, rewardCoins: 120, rewardCrystals: 15 },
  { label: '#4–10 Top Ten', minRank: 4, maxRank: 10, rewardCoins: 60, rewardCrystals: 8 },
];

export interface DailyLeaderboardPayoutRecord {
  dateKey: string;
  rank: number;
  score: number;
  rewardCoins: number;
  rewardCrystals: number;
  settledAt: string;
}

export function getLocalDateKey(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export interface ModeRecordsSummary {
  adventureBestScore: number;
  adventureBestDistance: number;
  endlessBestScore: number;
  endlessBestDistance: number;
  bossRushBestScore: number;
  totalEntries: number;
}

export function loadPlayerCallsign(): string {
  try {
    const raw = localStorage.getItem(PLAYER_NAME_KEY);
    if (raw && raw.trim().length > 0) {
      return raw.trim().slice(0, 18);
    }
  } catch {
    // Ignore storage access errors
  }
  return 'Sky Runner';
}

export function savePlayerCallsign(name: string): string {
  const clean = name.trim().slice(0, 18) || 'Sky Runner';
  try {
    localStorage.setItem(PLAYER_NAME_KEY, clean);
  } catch {
    // Ignore storage access errors
  }
  return clean;
}

export function loadLeaderboardEntries(saveData?: GameSaveData): LeaderboardEntry[] {
  let entries: LeaderboardEntry[] = [];
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        entries = parsed.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.score === 'number' &&
            typeof item.distance === 'number'
        );
      }
    }
  } catch {
    entries = [];
  }

  // Seed personal bests from saveData if leaderboard is empty on upgrade
  if (entries.length === 0 && saveData) {
    const callsign = loadPlayerCallsign();
    const nowIso = new Date().toISOString();

    for (const lvl of saveData.levelProgress || []) {
      if (lvl.highScore > 0) {
        const cfg = getLevelConfig(lvl.levelId);
        entries.push({
          id: `seed_adv_${lvl.levelId}`,
          playerName: callsign,
          mode: 'adventure',
          levelId: lvl.levelId,
          levelName: cfg?.name || `Stage ${lvl.levelId}`,
          score: lvl.highScore,
          distance: cfg?.trackLength || 600,
          crystals: lvl.crystalsCollected || 0,
          maxCombo: 0,
          armorId: saveData.selectedArmorId,
          recordedAt: nowIso,
          recordedDateKey: 'legacy',
        });
      }
    }

    if (saveData.endlessHighScore > 0 || saveData.endlessBestDistance > 0) {
      entries.push({
        id: 'seed_endless_best',
        playerName: callsign,
        mode: 'endless',
        levelId: ENDLESS_LEVEL_ID,
        levelName: 'Endless Sky Void',
        score: saveData.endlessHighScore,
        distance: saveData.endlessBestDistance,
        crystals: 0,
        maxCombo: 0,
        armorId: saveData.selectedArmorId,
        recordedAt: nowIso,
        recordedDateKey: 'legacy',
      });
    }

    if ((saveData.bossRushHighScore || 0) > 0) {
      entries.push({
        id: 'seed_boss_rush_best',
        playerName: callsign,
        mode: 'boss_rush',
        levelId: BOSS_RUSH_LEVEL_ID,
        levelName: 'Boss Rush Arena',
        score: saveData.bossRushHighScore || 0,
        distance: 0,
        crystals: 0,
        maxCombo: 0,
        armorId: saveData.selectedArmorId,
        recordedAt: nowIso,
        recordedDateKey: 'legacy',
      });
    }

    if (entries.length > 0) {
      saveLeaderboardEntries(entries);
    }
  }

  return entries;
}

export function saveLeaderboardEntries(entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage write errors
  }
}

export function recordRunToLeaderboard(
  input: {
    mode: GameMode;
    levelId: number;
    levelName: string;
    score: number;
    distance: number;
    crystals: number;
    maxCombo: number;
    armorId: string;
    difficulty?: DifficultyMode;
  },
  saveData?: GameSaveData
): {
  entries: LeaderboardEntry[];
  isNewHighScore: boolean;
  isNewBestDistance: boolean;
} {
  const existing = loadLeaderboardEntries(saveData);
  const modeEntries = existing.filter((e) => e.mode === input.mode);

  const prevBestScore = modeEntries.reduce((m, e) => Math.max(m, e.score), 0);
  const prevBestDistance = modeEntries.reduce((m, e) => Math.max(m, e.distance), 0);

  const isNewHighScore = input.score > 0 && input.score > prevBestScore;
  const isNewBestDistance = input.distance > 0 && input.distance > prevBestDistance;

  if (input.score <= 0 && input.distance <= 0) {
    return { entries: existing, isNewHighScore: false, isNewBestDistance: false };
  }

  const now = new Date();
  const newEntry: LeaderboardEntry = {
    id: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    playerName: loadPlayerCallsign(),
    mode: input.mode,
    levelId: input.levelId,
    levelName: input.levelName,
    score: Math.round(input.score),
    distance: Math.round(input.distance),
    crystals: input.crystals,
    maxCombo: input.maxCombo,
    armorId: input.armorId,
    recordedAt: now.toISOString(),
    recordedDateKey: getLocalDateKey(now),
    difficulty: input.difficulty,
  };

  // Partition by mode and retain top entries sorted by score + distance coverage
  const combineAndTrim = (list: LeaderboardEntry[]) => {
    const byScore = [...list].sort((a, b) => b.score - a.score);
    const byDistance = [...list].sort((a, b) => b.distance - a.distance);
    const keptMap = new Map<string, LeaderboardEntry>();
    for (const item of byScore.slice(0, MAX_ENTRIES_PER_MODE)) {
      keptMap.set(item.id, item);
    }
    for (const item of byDistance.slice(0, 10)) {
      keptMap.set(item.id, item);
    }
    return Array.from(keptMap.values());
  };

  const adventureList = combineAndTrim([
    ...existing.filter((e) => e.mode === 'adventure'),
    ...(newEntry.mode === 'adventure' ? [newEntry] : []),
  ]);
  const endlessList = combineAndTrim([
    ...existing.filter((e) => e.mode === 'endless'),
    ...(newEntry.mode === 'endless' ? [newEntry] : []),
  ]);
  const trialList = combineAndTrim([
    ...existing.filter((e) => e.mode === 'time_trial'),
    ...(newEntry.mode === 'time_trial' ? [newEntry] : []),
  ]);
  const bossRushList = combineAndTrim([
    ...existing.filter((e) => e.mode === 'boss_rush'),
    ...(newEntry.mode === 'boss_rush' ? [newEntry] : []),
  ]);

  const merged = [...adventureList, ...endlessList, ...trialList, ...bossRushList];
  saveLeaderboardEntries(merged);

  return {
    entries: merged,
    isNewHighScore,
    isNewBestDistance,
  };
}

export function filterLeaderboardEntriesByPeriod(
  entries: LeaderboardEntry[],
  period: LeaderboardPeriod,
  dateKey: string = getLocalDateKey()
): LeaderboardEntry[] {
  if (period === 'all_time') return entries;
  return entries.filter((e) => {
    if (e.recordedDateKey === 'legacy') return false;
    const entryKey = e.recordedDateKey || e.recordedAt.slice(0, 10);
    return entryKey === dateKey;
  });
}

export function getRankedLeaderboard(
  entries: LeaderboardEntry[],
  modeFilter: LeaderboardModeFilter,
  metric: LeaderboardMetric,
  limit: number = 15,
  period: LeaderboardPeriod = 'all_time',
  dateKey: string = getLocalDateKey()
): LeaderboardEntry[] {
  const periodFiltered = filterLeaderboardEntriesByPeriod(entries, period, dateKey);
  const filtered =
    modeFilter === 'all'
      ? periodFiltered
      : periodFiltered.filter((e) => e.mode === modeFilter);

  return [...filtered]
    .sort((a, b) => {
      if (metric === 'distance') {
        return b.distance - a.distance || b.score - a.score;
      }
      return b.score - a.score || b.distance - a.distance;
    })
    .slice(0, limit);
}

interface DailyPayoutStore {
  settledDateKeys: string[];
  latestPayout: DailyLeaderboardPayoutRecord | null;
}

function loadDailyPayoutStore(): DailyPayoutStore {
  try {
    const raw = localStorage.getItem(DAILY_PAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyPayoutStore>;
      return {
        settledDateKeys: Array.isArray(parsed.settledDateKeys) ? parsed.settledDateKeys : [],
        latestPayout: parsed.latestPayout || null,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { settledDateKeys: [], latestPayout: null };
}

function saveDailyPayoutStore(store: DailyPayoutStore): void {
  try {
    localStorage.setItem(
      DAILY_PAYOUT_STORAGE_KEY,
      JSON.stringify({
        settledDateKeys: store.settledDateKeys.slice(-30),
        latestPayout: store.latestPayout,
      })
    );
  } catch {
    // Ignore storage write errors
  }
}

export function getLatestDailyLeaderboardPayout(): DailyLeaderboardPayoutRecord | null {
  return loadDailyPayoutStore().latestPayout;
}

export function evaluateAndSettleDailyLeaderboardPayout(
  entries: LeaderboardEntry[],
  todayKey: string = getLocalDateKey()
): DailyLeaderboardPayoutRecord | null {
  const store = loadDailyPayoutStore();
  const settledSet = new Set(store.settledDateKeys);

  // Gather candidate historical date keys strictly before todayKey
  const pastDates = Array.from(
    new Set(
      entries
        .map((e) => e.recordedDateKey || e.recordedAt.slice(0, 10))
        .filter((dk) => dk && dk !== 'legacy' && dk < todayKey && !settledSet.has(dk))
    )
  ).sort((a, b) => b.localeCompare(a));

  if (pastDates.length === 0) return null;

  const targetDateKey = pastDates[0];
  const dayRanked = filterLeaderboardEntriesByPeriod(entries, 'daily', targetDateKey).sort(
    (a, b) => b.score - a.score || b.distance - a.distance
  );

  // Mark all unsettled past dates as handled so skipped days never retroactively pay out later
  for (const dk of pastDates) {
    settledSet.add(dk);
  }

  if (dayRanked.length === 0) {
    saveDailyPayoutStore({ settledDateKeys: Array.from(settledSet), latestPayout: store.latestPayout });
    return null;
  }

  const topEntry = dayRanked[0];
  const rank = 1;
  const tier =
    DAILY_LEADERBOARD_REWARD_TIERS.find((t) => rank >= t.minRank && rank <= t.maxRank) ||
    DAILY_LEADERBOARD_REWARD_TIERS[0];

  const payout: DailyLeaderboardPayoutRecord = {
    dateKey: targetDateKey,
    rank,
    score: topEntry.score,
    rewardCoins: tier.rewardCoins,
    rewardCrystals: tier.rewardCrystals,
    settledAt: new Date().toISOString(),
  };

  saveDailyPayoutStore({
    settledDateKeys: Array.from(settledSet),
    latestPayout: payout,
  });
  return payout;
}

export function getModeRecordsSummary(
  entries: LeaderboardEntry[],
  saveData?: GameSaveData
): ModeRecordsSummary {
  const adv = entries.filter((e) => e.mode === 'adventure');
  const end = entries.filter((e) => e.mode === 'endless');
  const rush = entries.filter((e) => e.mode === 'boss_rush');

  const advSaveBestScore = (saveData?.levelProgress || []).reduce(
    (m, l) => Math.max(m, l.highScore || 0),
    0
  );

  return {
    adventureBestScore: Math.max(
      advSaveBestScore,
      adv.reduce((m, e) => Math.max(m, e.score), 0)
    ),
    adventureBestDistance: adv.reduce((m, e) => Math.max(m, e.distance), 0),
    endlessBestScore: Math.max(
      saveData?.endlessHighScore || 0,
      end.reduce((m, e) => Math.max(m, e.score), 0)
    ),
    endlessBestDistance: Math.max(
      saveData?.endlessBestDistance || 0,
      end.reduce((m, e) => Math.max(m, e.distance), 0)
    ),
    bossRushBestScore: Math.max(
      saveData?.bossRushHighScore || 0,
      rush.reduce((m, e) => Math.max(m, e.score), 0)
    ),
    totalEntries: entries.length,
  };
}

export function clearLeaderboardEntries(): LeaderboardEntry[] {
  saveLeaderboardEntries([]);
  return [];
}
