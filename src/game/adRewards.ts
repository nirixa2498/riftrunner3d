/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AdLadderStepDef {
  step: number; // 1..5
  title: string;
  rewardLabel: string;
  coins: number;
  crystals: number;
  grantsFreeEgg?: boolean;
  grantsSpinAndScratch?: boolean;
  accent: 'sky' | 'cyan' | 'emerald' | 'fuchsia' | 'gold';
}

export const AD_LADDER_STEPS: AdLadderStepDef[] = [
  {
    step: 1,
    title: 'Bronze Drop',
    rewardLabel: '+150 Coins',
    coins: 150,
    crystals: 0,
    accent: 'sky',
  },
  {
    step: 2,
    title: 'Crystal Pouch',
    rewardLabel: '+12 Gems',
    coins: 0,
    crystals: 12,
    accent: 'cyan',
  },
  {
    step: 3,
    title: 'Hatchery Crate',
    rewardLabel: 'Free Sky Egg',
    coins: 75,
    crystals: 0,
    grantsFreeEgg: true,
    accent: 'emerald',
  },
  {
    step: 4,
    title: 'Lucky Duo',
    rewardLabel: '+1 Spin & Scratch',
    coins: 0,
    crystals: 10,
    grantsSpinAndScratch: true,
    accent: 'fuchsia',
  },
  {
    step: 5,
    title: 'Mega Sky Chest',
    rewardLabel: '+500 Coins · +25 Gems',
    coins: 500,
    crystals: 25,
    accent: 'gold',
  },
];

export interface DailyAdRewardsState {
  dateKey: string;
  stepsClaimed: number; // 0..5
  freeEggClaimedToday: boolean;
  starterBoostAdActive: boolean;
  lifetimeStepsClaimed: number;
}

const STORAGE_KEY = 'rift_runner_3d_ad_ladder_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultDailyAdRewardsState(dateKey: string = getTodayDateKey()): DailyAdRewardsState {
  return {
    dateKey,
    stepsClaimed: 0,
    freeEggClaimedToday: false,
    starterBoostAdActive: false,
    lifetimeStepsClaimed: 0,
  };
}

export function loadDailyAdRewardsState(): DailyAdRewardsState {
  const today = getTodayDateKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultDailyAdRewardsState(today);
    const parsed = JSON.parse(raw) as Partial<DailyAdRewardsState>;
    if (parsed.dateKey !== today) {
      return {
        dateKey: today,
        stepsClaimed: 0,
        freeEggClaimedToday: false,
        starterBoostAdActive: Boolean(parsed.starterBoostAdActive),
        lifetimeStepsClaimed: Number(parsed.lifetimeStepsClaimed) || 0,
      };
    }
    return {
      dateKey: today,
      stepsClaimed: Math.max(0, Math.min(AD_LADDER_STEPS.length, Number(parsed.stepsClaimed) || 0)),
      freeEggClaimedToday: Boolean(parsed.freeEggClaimedToday),
      starterBoostAdActive: Boolean(parsed.starterBoostAdActive),
      lifetimeStepsClaimed: Math.max(0, Number(parsed.lifetimeStepsClaimed) || 0),
    };
  } catch {
    return createDefaultDailyAdRewardsState(today);
  }
}

export function saveDailyAdRewardsState(state: DailyAdRewardsState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota failures
  }
}

export function getNextAdLadderStep(state: DailyAdRewardsState): AdLadderStepDef | null {
  const idx = state.stepsClaimed;
  if (idx < 0 || idx >= AD_LADDER_STEPS.length) return null;
  return AD_LADDER_STEPS[idx];
}

export function getUnclaimedAdActionsCount(state: DailyAdRewardsState): number {
  let count = Math.max(0, AD_LADDER_STEPS.length - state.stepsClaimed);
  if (!state.freeEggClaimedToday) count += 1;
  if (!state.starterBoostAdActive) count += 1;
  return count;
}
