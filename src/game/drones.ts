/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CompanionDroneConfig {
  id: string;
  name: string;
  title: string;
  description: string;
  perkLabel: string;
  bodyColor: string;
  glowColor: string;
  wingColor: string;
  costCoins: number;
  costCrystals: number;
  coinPullBonus: number; // Extra radius in world units
  scoreBonusMult: number; // e.g. 0.08 = +8% score
  passXpBonus: number; // Flat extra Battle Pass XP per run
  startsWithShield?: boolean;
  shape: 'orb' | 'diamond' | 'halo' | 'wings' | 'crown';
}

export interface DroneInventoryState {
  selectedDroneId: string;
  unlockedDroneIds: string[];
}

export const COMPANION_DRONES: CompanionDroneConfig[] = [
  {
    id: 'drone_aether',
    name: 'Aether Scout',
    title: 'Starter Sidekick',
    description: 'Nimble cyan orb that hovers at your shoulder and widens coin collection.',
    perkLabel: '+1.5m Coin Pull · +5% Score',
    bodyColor: '#0f172a',
    glowColor: '#38bdf8',
    wingColor: '#22d3ee',
    costCoins: 0,
    costCrystals: 0,
    coinPullBonus: 1.5,
    scoreBonusMult: 0.05,
    passXpBonus: 10,
    shape: 'orb',
  },
  {
    id: 'drone_magnet',
    name: 'Vault Beetle',
    title: 'Coin Vacuum Bot',
    description: 'Twin magnetic fins pull nearby Sky Coins and crystals effortlessly across lanes.',
    perkLabel: '+3.5m Coin Pull · +8% Score',
    bodyColor: '#1e1b4b',
    glowColor: '#facc15',
    wingColor: '#fb923c',
    costCoins: 650,
    costCrystals: 0,
    coinPullBonus: 3.5,
    scoreBonusMult: 0.08,
    passXpBonus: 15,
    shape: 'diamond',
  },
  {
    id: 'drone_solar',
    name: 'Solar Striker',
    title: 'Boss Breaker Drone',
    description: 'A fiery tactical unit forged for high combos and boss battles.',
    perkLabel: '+2.5m Pull · +14% Score · +25 Pass XP',
    bodyColor: '#450a0a',
    glowColor: '#fb7185',
    wingColor: '#fde047',
    costCoins: 1100,
    costCrystals: 35,
    coinPullBonus: 2.5,
    scoreBonusMult: 0.14,
    passXpBonus: 25,
    shape: 'wings',
  },
  {
    id: 'drone_chrono',
    name: 'Chrono Pixie',
    title: 'Shield Weaver',
    description: 'Starts every run with a shimmering backup Energy Shield and fast score scaling.',
    perkLabel: 'Start Shield · +3.0m Pull · +12% Score',
    bodyColor: '#064e3b',
    glowColor: '#34d399',
    wingColor: '#67e8f9',
    costCoins: 0,
    costCrystals: 65,
    coinPullBonus: 3.0,
    scoreBonusMult: 0.12,
    passXpBonus: 20,
    startsWithShield: true,
    shape: 'halo',
  },
  {
    id: 'drone_omega',
    name: 'Omega Seraph',
    title: 'Mythic Sovereign',
    description: 'Crown-class radiant drone granting massive pull, start shield, and mythic XP.',
    perkLabel: 'Start Shield · +4.5m Pull · +20% Score · +40 XP',
    bodyColor: '#2e1065',
    glowColor: '#e879f9',
    wingColor: '#fde047',
    costCoins: 0,
    costCrystals: 140,
    coinPullBonus: 4.5,
    scoreBonusMult: 0.2,
    passXpBonus: 40,
    startsWithShield: true,
    shape: 'crown',
  },
];

const STORAGE_KEY = 'rift_runner_3d_drones_v1';

export function getDroneById(id?: string): CompanionDroneConfig {
  return COMPANION_DRONES.find((d) => d.id === id) || COMPANION_DRONES[0];
}

export function loadDroneState(): DroneInventoryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        selectedDroneId: COMPANION_DRONES[0].id,
        unlockedDroneIds: [COMPANION_DRONES[0].id],
      };
    }
    const parsed = JSON.parse(raw) as Partial<DroneInventoryState>;
    const unlocked = Array.isArray(parsed.unlockedDroneIds)
      ? Array.from(
          new Set([
            COMPANION_DRONES[0].id,
            ...parsed.unlockedDroneIds.filter((s): s is string => typeof s === 'string'),
          ])
        )
      : [COMPANION_DRONES[0].id];
    const selected =
      typeof parsed.selectedDroneId === 'string' && unlocked.includes(parsed.selectedDroneId)
        ? parsed.selectedDroneId
        : COMPANION_DRONES[0].id;
    return { selectedDroneId: selected, unlockedDroneIds: unlocked };
  } catch {
    return {
      selectedDroneId: COMPANION_DRONES[0].id,
      unlockedDroneIds: [COMPANION_DRONES[0].id],
    };
  }
}

export function saveDroneState(state: DroneInventoryState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
