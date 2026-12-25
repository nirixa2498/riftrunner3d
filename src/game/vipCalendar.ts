/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VipDayReward {
  day: number; // 1..30
  label: string;
  coins: number;
  crystals: number;
  adSkips: number;
  spins?: number;
  scratchCards?: number;
  tokens?: number;
  isMilestone?: boolean;
}

export interface VipCalendarState {
  monthKey: string;
  claimedDays: number[];
  lastClaimDateKey: string | null;
  adSkipTickets: number;
  vipActive: boolean;
}

const STORAGE_KEY = 'rift_runner_3d_vip_calendar_v1';

export function buildMonthlyVipRewards(): VipDayReward[] {
  const rewards: VipDayReward[] = [];
  for (let d = 1; d <= 30; d++) {
    const isMilestone = d === 7 || d === 14 || d === 21 || d === 30;
    if (d === 30) {
      rewards.push({
        day: d,
        label: 'Mega VIP Vault',
        coins: 1200,
        crystals: 60,
        adSkips: 5,
        spins: 2,
        scratchCards: 1,
        tokens: 2,
        isMilestone: true,
      });
    } else if (isMilestone) {
      rewards.push({
        day: d,
        label: `Day ${d} Chest`,
        coins: 450 + d * 12,
        crystals: 20 + d,
        adSkips: 3,
        spins: 1,
        tokens: 1,
        isMilestone: true,
      });
    } else if (d % 5 === 0) {
      rewards.push({
        day: d,
        label: 'Ad-Skip Pack',
        coins: 160,
        crystals: 8,
        adSkips: 2,
      });
    } else if (d % 3 === 0) {
      rewards.push({
        day: d,
        label: 'Gem Drop',
        coins: 80,
        crystals: 12,
        adSkips: 0,
      });
    } else if (d % 4 === 0) {
      rewards.push({
        day: d,
        label: 'Lucky Bonus',
        coins: 140,
        crystals: 0,
        adSkips: 1,
        scratchCards: 1,
      });
    } else {
      rewards.push({
        day: d,
        label: 'Sky Coins',
        coins: 150 + d * 10,
        crystals: 0,
        adSkips: d === 1 ? 2 : 0,
      });
    }
  }
  return rewards;
}

export const MONTHLY_VIP_REWARDS: VipDayReward[] = buildMonthlyVipRewards();

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function createDefaultVipCalendarState(): VipCalendarState {
  return {
    monthKey: getCurrentMonthKey(),
    claimedDays: [],
    lastClaimDateKey: null,
    adSkipTickets: 2, // Welcome gift: 2 instant Ad-Skip Tickets!
    vipActive: true,
  };
}

export function loadVipCalendarState(): VipCalendarState {
  const monthKey = getCurrentMonthKey();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultVipCalendarState();
    const parsed = JSON.parse(raw) as Partial<VipCalendarState>;
    if (parsed.monthKey !== monthKey) {
      return {
        monthKey,
        claimedDays: [],
        lastClaimDateKey: null,
        adSkipTickets: Math.max(2, Number(parsed.adSkipTickets) || 0),
        vipActive: true,
      };
    }
    return {
      monthKey,
      claimedDays: Array.isArray(parsed.claimedDays)
        ? parsed.claimedDays.filter((n) => Number.isFinite(n) && n >= 1 && n <= 30)
        : [],
      lastClaimDateKey: typeof parsed.lastClaimDateKey === 'string' ? parsed.lastClaimDateKey : null,
      adSkipTickets: Math.max(0, Number(parsed.adSkipTickets) || 0),
      vipActive: parsed.vipActive !== false,
    };
  } catch {
    return createDefaultVipCalendarState();
  }
}

export function saveVipCalendarState(state: VipCalendarState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota failures
  }
}

export function getNextClaimableVipDay(state: VipCalendarState): number | null {
  if (state.claimedDays.length >= 30) return null;
  if (state.lastClaimDateKey === getTodayKey()) return null;
  for (let d = 1; d <= 30; d++) {
    if (!state.claimedDays.includes(d)) return d;
  }
  return null;
}

export function isVipDailyClaimReady(state: VipCalendarState): boolean {
  return getNextClaimableVipDay(state) !== null;
}
