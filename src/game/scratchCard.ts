/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { getLocalDateKey } from './leaderboard';

export type ScratchSymbolKind = 'coins' | 'crystal' | 'pass' | 'token' | 'jackpot';

export interface ScratchTile {
  index: number;
  revealed: boolean;
  symbol: ScratchSymbolKind;
  label: string;
  coins: number;
  crystals: number;
  passXp: number;
  tokens: number;
}

export interface ScratchCardLootSummary {
  coins: number;
  crystals: number;
  passXp: number;
  tokens: number;
  matchedTriple: ScratchSymbolKind | null;
}

export interface DailyScratchCardState {
  dateKey: string;
  cardsCompletedToday: number;
  freeCardUsedToday: boolean;
  bonusCardsAvailable: number;
  claimed: boolean;
  tiles: ScratchTile[];
}

const STORAGE_KEY = 'rift_runner_3d_scratch_cards_v1';

interface SymbolTemplate {
  symbol: ScratchSymbolKind;
  label: string;
  coins: number;
  crystals: number;
  passXp: number;
  tokens: number;
}

const SYMBOL_POOL: SymbolTemplate[] = [
  { symbol: 'coins', label: '+120 Coins', coins: 120, crystals: 0, passXp: 15, tokens: 0 },
  { symbol: 'crystal', label: '+10 Crystals', coins: 40, crystals: 10, passXp: 20, tokens: 0 },
  { symbol: 'pass', label: '+55 Pass XP', coins: 50, crystals: 4, passXp: 55, tokens: 0 },
  { symbol: 'token', label: '+1 Token', coins: 60, crystals: 6, passXp: 25, tokens: 1 },
  { symbol: 'jackpot', label: 'Mythic Vault', coins: 220, crystals: 18, passXp: 65, tokens: 1 },
];

export function generateScratchCardTiles(): ScratchTile[] {
  const guaranteedIdx = Math.floor(Math.random() * SYMBOL_POOL.length);
  const guaranteed = SYMBOL_POOL[guaranteedIdx];
  const rawList: SymbolTemplate[] = [guaranteed, guaranteed, guaranteed];

  for (let i = 3; i < 9; i++) {
    const roll = Math.random();
    const pick =
      roll > 0.86
        ? SYMBOL_POOL[4]
        : roll > 0.68
        ? SYMBOL_POOL[3]
        : roll > 0.48
        ? SYMBOL_POOL[2]
        : roll > 0.25
        ? SYMBOL_POOL[1]
        : SYMBOL_POOL[0];
    rawList.push(pick);
  }

  // Fisher-Yates shuffle
  for (let i = rawList.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = rawList[i];
    rawList[i] = rawList[j];
    rawList[j] = tmp;
  }

  return rawList.map((tpl, index) => ({
    index,
    revealed: false,
    symbol: tpl.symbol,
    label: tpl.label,
    coins: tpl.coins,
    crystals: tpl.crystals,
    passXp: tpl.passXp,
    tokens: tpl.tokens,
  }));
}

export function createInitialScratchState(today: string = getLocalDateKey()): DailyScratchCardState {
  return {
    dateKey: today,
    cardsCompletedToday: 0,
    freeCardUsedToday: false,
    bonusCardsAvailable: 0,
    claimed: false,
    tiles: generateScratchCardTiles(),
  };
}

export function loadDailyScratchState(): DailyScratchCardState {
  const today = getLocalDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialScratchState(today);
    const parsed = JSON.parse(raw) as Partial<DailyScratchCardState>;
    if (parsed.dateKey !== today || !Array.isArray(parsed.tiles) || parsed.tiles.length !== 9) {
      return {
        ...createInitialScratchState(today),
        bonusCardsAvailable: Math.max(0, Math.min(10, Number(parsed.bonusCardsAvailable) || 0)),
      };
    }
    return {
      dateKey: today,
      cardsCompletedToday: Math.max(0, Number(parsed.cardsCompletedToday) || 0),
      freeCardUsedToday: Boolean(parsed.freeCardUsedToday),
      bonusCardsAvailable: Math.max(0, Number(parsed.bonusCardsAvailable) || 0),
      claimed: Boolean(parsed.claimed),
      tiles: parsed.tiles,
    };
  } catch {
    return createInitialScratchState(today);
  }
}

export function saveDailyScratchState(state: DailyScratchCardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function calculateScratchLoot(tiles: ScratchTile[]): ScratchCardLootSummary {
  const counts: Record<ScratchSymbolKind, number> = {
    coins: 0,
    crystal: 0,
    pass: 0,
    token: 0,
    jackpot: 0,
  };
  let coins = 0;
  let crystals = 0;
  let passXp = 0;
  let tokens = 0;

  for (const t of tiles) {
    if (!t.revealed) continue;
    counts[t.symbol] += 1;
    coins += t.coins;
    crystals += t.crystals;
    passXp += t.passXp;
    tokens += t.tokens;
  }

  let matchedTriple: ScratchSymbolKind | null = null;
  const order: ScratchSymbolKind[] = ['jackpot', 'token', 'crystal', 'pass', 'coins'];
  for (const kind of order) {
    if (counts[kind] >= 3) {
      matchedTriple = kind;
      break;
    }
  }

  if (matchedTriple === 'jackpot') {
    coins += 350;
    crystals += 30;
    tokens += 1;
  } else if (matchedTriple === 'token') {
    coins += 200;
    tokens += 1;
  } else if (matchedTriple === 'crystal') {
    crystals += 20;
  } else if (matchedTriple === 'pass') {
    passXp += 100;
  } else if (matchedTriple === 'coins') {
    coins += 250;
  }

  return { coins, crystals, passXp, tokens, matchedTriple };
}

export function hasScratchCardReady(state: DailyScratchCardState): boolean {
  const today = getLocalDateKey();
  if (state.dateKey !== today) return true;
  if (!state.claimed) return true;
  return state.bonusCardsAvailable > 0;
}
