/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UltimateId =
  | 'chrono_freeze'
  | 'meteor_rain'
  | 'phantom_surge'
  | 'solar_nova';

export interface UltimateDefinition {
  id: UltimateId;
  name: string;
  tagline: string;
  description: string;
  accentHex: string;
  accentColorNum: number;
  baseDurationSec: number;
  baseBossDamage: number;
  chargeNeeded: number;
  unlockCoins: number;
  unlockCrystals: number;
  tierUpgrades: [
    { coins: number; crystals: number; summary: string },
    { coins: number; crystals: number; summary: string },
    { coins: number; crystals: number; summary: string }
  ];
}

export interface UltimateDeckState {
  equippedId: UltimateId;
  /** Tier per ultimate (1..3); 0 means locked */
  tiers: Record<UltimateId, number>;
}

export interface ActiveUltimateRuntime {
  id: UltimateId;
  label: string;
  accentHex: string;
  charge: number; // 0..100
  isReady: boolean;
  isActive: boolean;
  timeLeft: number;
  maxDuration: number;
  timeScale: number;
  scoreMult: number;
}

export const ULTIMATE_DEFINITIONS: UltimateDefinition[] = [
  {
    id: 'chrono_freeze',
    name: 'Chrono Freeze',
    tagline: 'Slow Time · 2x Score Precision',
    description: 'Warps the sky into slow-motion so you effortlessly thread hazards and earn doubled score.',
    accentHex: '#22d3ee',
    accentColorNum: 0x22d3ee,
    baseDurationSec: 5.0,
    baseBossDamage: 24,
    chargeNeeded: 100,
    unlockCoins: 0,
    unlockCrystals: 0,
    tierUpgrades: [
      { coins: 0, crystals: 0, summary: '5.0s time slow (0.42x speed) · 1.6x score' },
      { coins: 340, crystals: 16, summary: '6.5s time slow (0.38x speed) · 1.9x score' },
      { coins: 580, crystals: 28, summary: '8.0s time slow (0.34x speed) · 2.2x score' },
    ],
  },
  {
    id: 'meteor_rain',
    name: 'Meteor Rain',
    tagline: 'Orbital Strike · Shatter Hazards',
    description: 'Summons flaming 3D sky meteors that obliterate incoming obstacles and hammer bosses.',
    accentHex: '#fb923c',
    accentColorNum: 0xf97316,
    baseDurationSec: 4.5,
    baseBossDamage: 62,
    chargeNeeded: 100,
    unlockCoins: 420,
    unlockCrystals: 14,
    tierUpgrades: [
      { coins: 420, crystals: 14, summary: '4.5s barrage · 62 boss dmg · clears track' },
      { coins: 620, crystals: 26, summary: '5.8s barrage · 90 boss dmg · coin shower' },
      { coins: 880, crystals: 40, summary: '7.2s barrage · 125 boss dmg · bonus crystal' },
    ],
  },
  {
    id: 'phantom_surge',
    name: 'Phantom Surge',
    tagline: 'Phase Invincibility · Magnet Burst',
    description: 'Phase cleanly through every obstacle with blazing hyperspeed and full-width loot suction.',
    accentHex: '#c084fc',
    accentColorNum: 0xc084fc,
    baseDurationSec: 4.8,
    baseBossDamage: 30,
    chargeNeeded: 100,
    unlockCoins: 520,
    unlockCrystals: 18,
    tierUpgrades: [
      { coins: 520, crystals: 18, summary: '4.8s phase ghost · +9m magnet · speed surge' },
      { coins: 740, crystals: 30, summary: '6.2s phase ghost · +12m magnet · 2.0x score' },
      { coins: 980, crystals: 44, summary: '7.8s phase ghost · +15m magnet · 2.4x score' },
    ],
  },
  {
    id: 'solar_nova',
    name: 'Solar Nova',
    tagline: 'Shockwave Blast · Heal & Energy',
    description: 'Detonates an expanding golden ring clearing all obstacles ahead while restoring HP and energy.',
    accentHex: '#facc15',
    accentColorNum: 0xfacc15,
    baseDurationSec: 2.2,
    baseBossDamage: 78,
    chargeNeeded: 100,
    unlockCoins: 650,
    unlockCrystals: 24,
    tierUpgrades: [
      { coins: 650, crystals: 24, summary: 'Clears 48m ahead · +25 HP · 78 boss dmg' },
      { coins: 860, crystals: 36, summary: 'Clears 64m ahead · +38 HP · 110 boss dmg' },
      { coins: 1120, crystals: 50, summary: 'Clears 85m ahead · +55 HP · 150 boss dmg' },
    ],
  },
];

const STORAGE_KEY = 'rift_runner_3d_ultimates_v1';

export function getUltimateById(id: UltimateId): UltimateDefinition {
  return ULTIMATE_DEFINITIONS.find((u) => u.id === id) || ULTIMATE_DEFINITIONS[0];
}

export function createDefaultUltimateDeckState(): UltimateDeckState {
  return {
    equippedId: 'chrono_freeze',
    tiers: {
      chrono_freeze: 1,
      meteor_rain: 0,
      phantom_surge: 0,
      solar_nova: 0,
    },
  };
}

export function loadUltimateDeckState(): UltimateDeckState {
  const fallback = createDefaultUltimateDeckState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UltimateDeckState>;
    const tiers: Record<UltimateId, number> = {
      chrono_freeze: 1,
      meteor_rain: 0,
      phantom_surge: 0,
      solar_nova: 0,
    };
    for (const def of ULTIMATE_DEFINITIONS) {
      const val = parsed.tiers?.[def.id];
      if (typeof val === 'number' && Number.isFinite(val)) {
        tiers[def.id] = Math.max(def.id === 'chrono_freeze' ? 1 : 0, Math.min(3, Math.floor(val)));
      }
    }
    const eq = parsed.equippedId;
    const equippedId: UltimateId =
      eq && ULTIMATE_DEFINITIONS.some((u) => u.id === eq) && tiers[eq] >= 1
        ? eq
        : 'chrono_freeze';
    return { equippedId, tiers };
  } catch {
    return fallback;
  }
}

export function saveUltimateDeckState(state: UltimateDeckState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota issues
  }
}

export function getUltimateStats(id: UltimateId, tier: number) {
  const def = getUltimateById(id);
  const t = Math.max(1, Math.min(3, tier || 1));
  return {
    def,
    tier: t,
    durationSec:
      id === 'chrono_freeze'
        ? t === 1 ? 5.0 : t === 2 ? 6.5 : 8.0
        : id === 'meteor_rain'
        ? t === 1 ? 4.5 : t === 2 ? 5.8 : 7.2
        : id === 'phantom_surge'
        ? t === 1 ? 4.8 : t === 2 ? 6.2 : 7.8
        : t === 1 ? 2.2 : t === 2 ? 2.6 : 3.0,
    bossDamage:
      id === 'chrono_freeze'
        ? 24 + (t - 1) * 14
        : id === 'meteor_rain'
        ? t === 1 ? 62 : t === 2 ? 90 : 125
        : id === 'phantom_surge'
        ? 30 + (t - 1) * 16
        : t === 1 ? 78 : t === 2 ? 110 : 150,
    timeScale:
      id === 'chrono_freeze' ? (t === 1 ? 0.42 : t === 2 ? 0.38 : 0.34) : 1.0,
    scoreMult:
      id === 'chrono_freeze'
        ? t === 1 ? 1.6 : t === 2 ? 1.9 : 2.2
        : id === 'phantom_surge'
        ? t === 1 ? 1.7 : t === 2 ? 2.0 : 2.4
        : 1.4,
    healAmount: id === 'solar_nova' ? (t === 1 ? 25 : t === 2 ? 38 : 55) : 0,
    clearRange: id === 'solar_nova' ? (t === 1 ? 48 : t === 2 ? 64 : 85) : 34,
    magnetBonus: id === 'phantom_surge' ? (t === 1 ? 9 : t === 2 ? 12 : 15) : 0,
  };
}
