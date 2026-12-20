/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getLocalDateKey } from './leaderboard';

export interface TreasureNode {
  id: string;
  order: number;
  title: string;
  clue: string;
  metric: 'distance' | 'coins' | 'combo' | 'obstacles';
  target: number;
  progress: number;
  claimed: boolean;
  rewardCoins: number;
  rewardCrystals: number;
  rewardPassXp: number;
  rewardSpins?: number;
  rewardTokens?: number;
  isFinalChest?: boolean;
}

export interface DailyTreasureMapState {
  dateKey: string;
  nodes: TreasureNode[];
  hintsUsedToday: number;
}

const STORAGE_KEY = 'rift_runner_3d_treasure_map_v1';

export function createDailyTreasureNodes(): TreasureNode[] {
  return [
    {
      id: 'tm_island_1',
      order: 1,
      title: 'Cloudgate Lookout',
      clue: 'Sprint 350m across the sunlit sky bridges in your runs.',
      metric: 'distance',
      target: 350,
      progress: 0,
      claimed: false,
      rewardCoins: 180,
      rewardCrystals: 8,
      rewardPassXp: 40,
    },
    {
      id: 'tm_island_2',
      order: 2,
      title: 'Gilded Windmill Cove',
      clue: 'Gather 120 Sky Coins scattered over rails and rings.',
      metric: 'coins',
      target: 120,
      progress: 0,
      claimed: false,
      rewardCoins: 240,
      rewardCrystals: 12,
      rewardPassXp: 55,
    },
    {
      id: 'tm_island_3',
      order: 3,
      title: 'Tempest Spire Vault',
      clue: 'Reach a 12x combo chain or clear 18 obstacles.',
      metric: 'combo',
      target: 12,
      progress: 0,
      claimed: false,
      rewardCoins: 300,
      rewardCrystals: 18,
      rewardPassXp: 70,
      rewardSpins: 1,
    },
    {
      id: 'tm_island_4',
      order: 4,
      title: 'Secret Sovereign Sky Chest',
      clue: 'Clear 25 total obstacles to break the final sky seal!',
      metric: 'obstacles',
      target: 25,
      progress: 0,
      claimed: false,
      rewardCoins: 600,
      rewardCrystals: 40,
      rewardPassXp: 120,
      rewardTokens: 1,
      isFinalChest: true,
    },
  ];
}

export function loadDailyTreasureMap(): DailyTreasureMapState {
  const today = getLocalDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { dateKey: today, nodes: createDailyTreasureNodes(), hintsUsedToday: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<DailyTreasureMapState>;
    if (parsed.dateKey !== today || !Array.isArray(parsed.nodes) || parsed.nodes.length !== 4) {
      return { dateKey: today, nodes: createDailyTreasureNodes(), hintsUsedToday: 0 };
    }
    return {
      dateKey: today,
      nodes: parsed.nodes,
      hintsUsedToday: Math.max(0, Number(parsed.hintsUsedToday) || 0),
    };
  } catch {
    return { dateKey: today, nodes: createDailyTreasureNodes(), hintsUsedToday: 0 };
  }
}

export function saveDailyTreasureMap(state: DailyTreasureMapState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyRunToTreasureMap(
  state: DailyTreasureMapState,
  distance: number,
  coins: number,
  maxCombo: number,
  obstaclesCleared: number
): DailyTreasureMapState {
  const today = getLocalDateKey();
  const base =
    state.dateKey === today
      ? state
      : { dateKey: today, nodes: createDailyTreasureNodes(), hintsUsedToday: 0 };

  const nodes = base.nodes.map((node) => {
    let nextProgress = node.progress;
    if (node.metric === 'distance') {
      nextProgress = Math.min(node.target, node.progress + Math.max(0, Math.round(distance)));
    } else if (node.metric === 'coins') {
      nextProgress = Math.min(node.target, node.progress + Math.max(0, Math.round(coins)));
    } else if (node.metric === 'combo') {
      nextProgress = Math.min(node.target, Math.max(node.progress, Math.round(maxCombo)));
    } else if (node.metric === 'obstacles') {
      nextProgress = Math.min(
        node.target,
        node.progress + Math.max(0, Math.round(obstaclesCleared))
      );
    }
    return { ...node, progress: nextProgress };
  });

  return { ...base, nodes };
}

export function getUnclaimedTreasureCount(state: DailyTreasureMapState): number {
  return state.nodes.filter((n) => n.progress >= n.target && !n.claimed).length;
}

export function revealNextTreasureNode(state: DailyTreasureMapState): DailyTreasureMapState {
  const nextLockedIdx = state.nodes.findIndex((n) => n.progress < n.target && !n.claimed);
  if (nextLockedIdx === -1) return state;
  const nodes = state.nodes.map((n, idx) =>
    idx === nextLockedIdx ? { ...n, progress: n.target } : n
  );
  return { ...state, nodes, hintsUsedToday: state.hintsUsedToday + 1 };
}
