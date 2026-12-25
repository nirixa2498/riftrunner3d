/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DuelRivalProfile {
  id: string;
  name: string;
  title: string;
  rating: number;
  targetLevelId: number;
  accentHex: string;
  rewardCoins: number;
  rewardCrystals: number;
  avgPaceLabel: string;
}

export interface GhostDuelState {
  wins: number;
  losses: number;
  winStreak: number;
  bestStreak: number;
  rating: number;
  lastRivalId: string;
  lastOutcome: 'win' | 'loss' | null;
  lastDeltaMeters: number;
}

export const DUEL_RIVALS: DuelRivalProfile[] = [
  {
    id: 'rival_sky_scout',
    name: 'AETHER_VEX',
    title: 'Cloud Scout',
    rating: 1050,
    targetLevelId: 1,
    accentHex: '#38bdf8',
    rewardCoins: 180,
    rewardCrystals: 8,
    avgPaceLabel: '22 m/s',
  },
  {
    id: 'rival_nova_stride',
    name: 'NOVA_STRIDE',
    title: 'Rift Sprinter',
    rating: 1220,
    targetLevelId: 3,
    accentHex: '#e879f9',
    rewardCoins: 280,
    rewardCrystals: 14,
    avgPaceLabel: '25 m/s',
  },
  {
    id: 'rival_solar_drift',
    name: 'SOLAR_DRIFT',
    title: 'Aurora Ace',
    rating: 1420,
    targetLevelId: 5,
    accentHex: '#facc15',
    rewardCoins: 420,
    rewardCrystals: 20,
    avgPaceLabel: '27 m/s',
  },
  {
    id: 'rival_kairo_prime',
    name: 'KAIRO_PRIME',
    title: 'Apex Phantom',
    rating: 1680,
    targetLevelId: 8,
    accentHex: '#fb7185',
    rewardCoins: 650,
    rewardCrystals: 30,
    avgPaceLabel: '29 m/s',
  },
];

const STORAGE_KEY = 'rift_runner_3d_ghost_duel_v1';

export function createDefaultGhostDuelState(): GhostDuelState {
  return {
    wins: 0,
    losses: 0,
    winStreak: 0,
    bestStreak: 0,
    rating: 1000,
    lastRivalId: DUEL_RIVALS[0].id,
    lastOutcome: null,
    lastDeltaMeters: 0,
  };
}

export function loadGhostDuelState(): GhostDuelState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultGhostDuelState();
    const parsed = JSON.parse(raw) as Partial<GhostDuelState>;
    return {
      wins: Math.max(0, Number(parsed.wins) || 0),
      losses: Math.max(0, Number(parsed.losses) || 0),
      winStreak: Math.max(0, Number(parsed.winStreak) || 0),
      bestStreak: Math.max(0, Number(parsed.bestStreak) || 0),
      rating: Math.max(800, Number(parsed.rating) || 1000),
      lastRivalId: typeof parsed.lastRivalId === 'string' ? parsed.lastRivalId : DUEL_RIVALS[0].id,
      lastOutcome: parsed.lastOutcome === 'win' || parsed.lastOutcome === 'loss' ? parsed.lastOutcome : null,
      lastDeltaMeters: Number(parsed.lastDeltaMeters) || 0,
    };
  } catch {
    return createDefaultGhostDuelState();
  }
}

export function saveGhostDuelState(state: GhostDuelState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDuelRivalById(id: string): DuelRivalProfile {
  return DUEL_RIVALS.find((r) => r.id === id) || DUEL_RIVALS[0];
}

export function applyGhostDuelOutcome(
  prev: GhostDuelState,
  rivalId: string,
  won: boolean,
  deltaMeters: number
): { nextState: GhostDuelState; coinsEarned: number; crystalsEarned: number; ratingDelta: number } {
  const rival = getDuelRivalById(rivalId);
  const newStreak = won ? prev.winStreak + 1 : 0;
  const ratingDelta = won ? 28 + Math.min(20, newStreak * 4) : -12;
  const coinsEarned = won ? rival.rewardCoins + newStreak * 25 : 40;
  const crystalsEarned = won ? rival.rewardCrystals : 0;

  return {
    nextState: {
      wins: prev.wins + (won ? 1 : 0),
      losses: prev.losses + (won ? 0 : 1),
      winStreak: newStreak,
      bestStreak: Math.max(prev.bestStreak, newStreak),
      rating: Math.max(800, prev.rating + ratingDelta),
      lastRivalId: rival.id,
      lastOutcome: won ? 'win' : 'loss',
      lastDeltaMeters: Math.round(deltaMeters),
    },
    coinsEarned,
    crystalsEarned,
    ratingDelta,
  };
}
