/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BattlePassReward {
  kind: 'coins' | 'crystals' | 'spins' | 'tokens' | 'badge';
  amount: number;
  label: string;
}

export interface BattlePassTier {
  tier: number;
  xpRequired: number;
  freeReward: BattlePassReward;
  mythicReward: BattlePassReward;
}

export interface BattlePassState {
  seasonId: string;
  xp: number;
  mythicUnlocked: boolean;
  claimedFreeTiers: number[];
  claimedMythicTiers: number[];
  unlockedBadges: string[];
}

export const CURRENT_SEASON_ID = 'season_1_astral_zenith';
export const CURRENT_SEASON_TITLE = 'Season 1: Astral Zenith';
export const MYTHIC_PASS_COST_CRYSTALS = 180;
export const XP_PER_TIER = 250;
export const MAX_PASS_TIER = 20;

const STORAGE_KEY = 'rift_runner_3d_battle_pass_v1';

const MYTHIC_BADGE_LABELS: Record<number, string> = {
  5: 'Skyline Initiate',
  10: 'Nebula Breaker',
  15: 'Chronos Vanguard',
  20: 'Astral Zenith Sovereign',
};

export const BATTLE_PASS_TIERS: BattlePassTier[] = Array.from(
  { length: MAX_PASS_TIER },
  (_, idx) => {
    const tier = idx + 1;
    const xpRequired = tier * XP_PER_TIER;

    const freeReward: BattlePassReward =
      tier % 5 === 0
        ? { kind: 'crystals', amount: 15 + tier * 2, label: `+${15 + tier * 2} Crystals` }
        : tier % 3 === 0
        ? { kind: 'spins', amount: 1, label: '+1 Lucky Spin' }
        : { kind: 'coins', amount: 120 + tier * 35, label: `+${120 + tier * 35} Coins` };

    const mythicBadge = MYTHIC_BADGE_LABELS[tier];
    const mythicReward: BattlePassReward = mythicBadge
      ? { kind: 'badge', amount: 60 + tier * 4, label: `${mythicBadge} + ${60 + tier * 4}g` }
      : tier % 4 === 0
      ? { kind: 'tokens', amount: 2, label: '+2x Multiplier Tokens' }
      : tier % 2 === 0
      ? { kind: 'crystals', amount: 25 + tier * 3, label: `+${25 + tier * 3} Crystals` }
      : { kind: 'coins', amount: 300 + tier * 60, label: `+${300 + tier * 60} Coins` };

    return { tier, xpRequired, freeReward, mythicReward };
  }
);

export function createDefaultBattlePassState(): BattlePassState {
  return {
    seasonId: CURRENT_SEASON_ID,
    xp: 0,
    mythicUnlocked: false,
    claimedFreeTiers: [],
    claimedMythicTiers: [],
    unlockedBadges: [],
  };
}

export function loadBattlePassState(): BattlePassState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultBattlePassState();
    const parsed = JSON.parse(raw) as Partial<BattlePassState>;
    if (parsed.seasonId !== CURRENT_SEASON_ID) return createDefaultBattlePassState();
    return {
      seasonId: CURRENT_SEASON_ID,
      xp: Math.max(0, Math.round(Number(parsed.xp) || 0)),
      mythicUnlocked: Boolean(parsed.mythicUnlocked),
      claimedFreeTiers: Array.isArray(parsed.claimedFreeTiers)
        ? parsed.claimedFreeTiers.filter((n): n is number => typeof n === 'number')
        : [],
      claimedMythicTiers: Array.isArray(parsed.claimedMythicTiers)
        ? parsed.claimedMythicTiers.filter((n): n is number => typeof n === 'number')
        : [],
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? parsed.unlockedBadges.filter((s): s is string => typeof s === 'string')
        : [],
    };
  } catch {
    return createDefaultBattlePassState();
  }
}

export function saveBattlePassState(state: BattlePassState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getBattlePassProgress(state: BattlePassState) {
  const currentTier = Math.min(MAX_PASS_TIER, Math.floor(state.xp / XP_PER_TIER));
  const tierFloorXp = currentTier * XP_PER_TIER;
  const intoTierXp = currentTier >= MAX_PASS_TIER ? XP_PER_TIER : state.xp - tierFloorXp;
  const progressPct = Math.min(100, Math.round((intoTierXp / XP_PER_TIER) * 100));

  const unclaimedFree = BATTLE_PASS_TIERS.filter(
    (t) => t.tier <= currentTier && !state.claimedFreeTiers.includes(t.tier)
  ).length;
  const unclaimedMythic = state.mythicUnlocked
    ? BATTLE_PASS_TIERS.filter(
        (t) => t.tier <= currentTier && !state.claimedMythicTiers.includes(t.tier)
      ).length
    : 0;

  return {
    currentTier,
    intoTierXp,
    xpPerTier: XP_PER_TIER,
    progressPct,
    unclaimedFree,
    unclaimedMythic,
    unclaimedTotal: unclaimedFree + unclaimedMythic,
  };
}

export function getSeasonCountdownLabel(now: Date = new Date()): string {
  // Monthly rotating season end at next UTC month boundary
  const nextMonth = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextMonth - now.getTime()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  return `${days}d ${hours}h left`;
}

export function calculateRunPassXp(
  distance: number,
  crystals: number,
  bossesDefeated: number,
  isVictory: boolean,
  isRaid: boolean
): number {
  const base = Math.round(distance * 0.14 + crystals * 2.5 + bossesDefeated * 65);
  return Math.max(25, Math.min(450, base + (isVictory ? 50 : 0) + (isRaid ? 45 : 0)));
}
