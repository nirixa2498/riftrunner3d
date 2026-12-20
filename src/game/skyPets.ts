/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SkyPetRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type SkyPetSpecies =
  | 'phoenix'
  | 'wyvern'
  | 'owl'
  | 'kirin'
  | 'griffin'
  | 'dragon';

export type SkyPetAbilityKind =
  | 'coin_pulse'
  | 'energy_bloom'
  | 'ultimate_charge'
  | 'combo_keeper'
  | 'boss_bolt'
  | 'shield_weaver';

export interface SkyPetDefinition {
  id: string;
  name: string;
  title: string;
  species: SkyPetSpecies;
  rarity: SkyPetRarity;
  abilityKind: SkyPetAbilityKind;
  abilityLabel: string;
  bodyColor: string;
  accentColor: string;
  wingColor: string;
  glowColor: string;
  /** Base perk power scaled up by evolution level (1..5) */
  baseCoinBonusPct: number;
  baseUltChargeBonusPct: number;
  baseEnergyRegenPerSec: number;
  baseBossBoltDamage: number;
  baseComboBonusSec: number;
}

export interface SkyPetState {
  /** Unlocked pets with evolution level (1..5) */
  ownedLevels: Record<string, number>;
  /** Duplicate shards earned from hatching owned pets, used to evolve */
  shards: Record<string, number>;
  equippedPetId: string | null;
  totalHatches: number;
  pityEpicCounter: number;
}

export interface SkyPetModifiers {
  petId: string | null;
  name: string;
  level: number;
  coinBonusMult: number;
  ultChargeMult: number;
  energyRegenPerSec: number;
  bossBoltDamage: number;
  comboTimeBonusSec: number;
  periodicShieldSec: number; // 0 if inactive
  coinPulseRadius: number;
}

export const SKY_PET_EGG_COSTS = {
  azure: {
    id: 'azure' as const,
    name: 'Sky Egg',
    coins: 280,
    crystals: 0,
    oddsLabel: '62% Common · 28% Rare · 8% Epic · 2% Mythic',
  },
  mythic: {
    id: 'mythic' as const,
    name: 'Astral Egg',
    coins: 0,
    crystals: 24,
    oddsLabel: '25% Rare · 52% Epic · 23% Legendary',
  },
};

export const SKY_PET_DEFINITIONS: SkyPetDefinition[] = [
  {
    id: 'pet_prism_owl',
    name: 'Prism Owl',
    title: 'Starlight Watcher',
    species: 'owl',
    rarity: 'common',
    abilityKind: 'coin_pulse',
    abilityLabel: 'Coins & Pull Pulse',
    bodyColor: '#1e3a8a',
    accentColor: '#bae6fd',
    wingColor: '#38bdf8',
    glowColor: '#67e8f9',
    baseCoinBonusPct: 12,
    baseUltChargeBonusPct: 8,
    baseEnergyRegenPerSec: 1.5,
    baseBossBoltDamage: 0,
    baseComboBonusSec: 0.25,
  },
  {
    id: 'pet_ember_phoenix',
    name: 'Ember Phoenix',
    title: 'Cinder Wing',
    species: 'phoenix',
    rarity: 'common',
    abilityKind: 'energy_bloom',
    abilityLabel: 'Solar Energy Regen',
    bodyColor: '#7c2d12',
    accentColor: '#fde047',
    wingColor: '#f97316',
    glowColor: '#fbbf24',
    baseCoinBonusPct: 8,
    baseUltChargeBonusPct: 12,
    baseEnergyRegenPerSec: 3.5,
    baseBossBoltDamage: 4,
    baseComboBonusSec: 0.2,
  },
  {
    id: 'pet_frost_wyvern',
    name: 'Frost Wyvern',
    title: 'Glacier Glider',
    species: 'wyvern',
    rarity: 'rare',
    abilityKind: 'combo_keeper',
    abilityLabel: 'Combo Time Extension',
    bodyColor: '#0c4a6e',
    accentColor: '#e0f2fe',
    wingColor: '#7dd3fc',
    glowColor: '#38bdf8',
    baseCoinBonusPct: 14,
    baseUltChargeBonusPct: 14,
    baseEnergyRegenPerSec: 2.2,
    baseBossBoltDamage: 6,
    baseComboBonusSec: 0.65,
  },
  {
    id: 'pet_storm_kirin',
    name: 'Storm Kirin',
    title: 'Volt Messenger',
    species: 'kirin',
    rarity: 'rare',
    abilityKind: 'ultimate_charge',
    abilityLabel: 'Turbo Ultimate Charge',
    bodyColor: '#312e81',
    accentColor: '#fef08a',
    wingColor: '#818cf8',
    glowColor: '#22d3ee',
    baseCoinBonusPct: 12,
    baseUltChargeBonusPct: 28,
    baseEnergyRegenPerSec: 3.0,
    baseBossBoltDamage: 8,
    baseComboBonusSec: 0.35,
  },
  {
    id: 'pet_nebula_griffin',
    name: 'Nebula Griffin',
    title: 'Rift Striker',
    species: 'griffin',
    rarity: 'epic',
    abilityKind: 'boss_bolt',
    abilityLabel: 'Auto Boss Plasma Bolt',
    bodyColor: '#581c87',
    accentColor: '#f5d0fe',
    wingColor: '#c084fc',
    glowColor: '#e879f9',
    baseCoinBonusPct: 20,
    baseUltChargeBonusPct: 24,
    baseEnergyRegenPerSec: 4.0,
    baseBossBoltDamage: 18,
    baseComboBonusSec: 0.55,
  },
  {
    id: 'pet_celestial_dragon',
    name: 'Celestial Dragon',
    title: 'Aurora Sovereign',
    species: 'dragon',
    rarity: 'legendary',
    abilityKind: 'shield_weaver',
    abilityLabel: 'Aegis Pulse & All-Stat Aura',
    bodyColor: '#064e3b',
    accentColor: '#fef08a',
    wingColor: '#34d399',
    glowColor: '#6ee7b7',
    baseCoinBonusPct: 30,
    baseUltChargeBonusPct: 36,
    baseEnergyRegenPerSec: 5.5,
    baseBossBoltDamage: 24,
    baseComboBonusSec: 0.9,
  },
];

export const SKY_PET_RARITY_META: Record<
  SkyPetRarity,
  { label: string; badgeClass: string; borderClass: string }
> = {
  common: {
    label: 'Common',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    borderClass: 'border-sky-400/35',
  },
  rare: {
    label: 'Rare',
    badgeClass: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/45',
    borderClass: 'border-indigo-400/45',
  },
  epic: {
    label: 'Epic',
    badgeClass: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/50',
    borderClass: 'border-fuchsia-400/50',
  },
  legendary: {
    label: 'Legendary',
    badgeClass: 'bg-amber-500/25 text-amber-200 border-amber-400/60',
    borderClass: 'border-amber-400/60',
  },
};

const STORAGE_KEY = 'rift_runner_3d_sky_pets_v1';

export function getSkyPetById(id?: string | null): SkyPetDefinition | null {
  if (!id) return null;
  return SKY_PET_DEFINITIONS.find((p) => p.id === id) || null;
}

export function getEvolveCost(currentLevel: number): { shards: number; coins: number } | null {
  if (currentLevel >= 5) return null;
  return {
    shards: currentLevel,
    coins: currentLevel * 180,
  };
}

export function createDefaultSkyPetState(): SkyPetState {
  return {
    ownedLevels: {},
    shards: {},
    equippedPetId: null,
    totalHatches: 0,
    pityEpicCounter: 0,
  };
}

export function loadSkyPetState(): SkyPetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSkyPetState();
    const parsed = JSON.parse(raw) as Partial<SkyPetState>;
    const ownedLevels: Record<string, number> = {};
    const shards: Record<string, number> = {};
    for (const def of SKY_PET_DEFINITIONS) {
      const lvl = parsed.ownedLevels?.[def.id];
      if (typeof lvl === 'number' && Number.isFinite(lvl) && lvl >= 1) {
        ownedLevels[def.id] = Math.min(5, Math.floor(lvl));
      }
      const sh = parsed.shards?.[def.id];
      if (typeof sh === 'number' && Number.isFinite(sh) && sh >= 0) {
        shards[def.id] = Math.floor(sh);
      }
    }
    const equippedPetId =
      typeof parsed.equippedPetId === 'string' && ownedLevels[parsed.equippedPetId]
        ? parsed.equippedPetId
        : null;
    return {
      ownedLevels,
      shards,
      equippedPetId,
      totalHatches: Math.max(0, Math.floor(parsed.totalHatches || 0)),
      pityEpicCounter: Math.max(0, Math.floor(parsed.pityEpicCounter || 0)),
    };
  } catch {
    return createDefaultSkyPetState();
  }
}

export function saveSkyPetState(state: SkyPetState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export interface HatchResult {
  pet: SkyPetDefinition;
  isNew: boolean;
  shardsGained: number;
  nextState: SkyPetState;
}

export function hatchSkyPetEgg(
  state: SkyPetState,
  eggKind: 'azure' | 'mythic'
): HatchResult {
  const pityHit = state.pityEpicCounter >= 9;
  const r = Math.random();
  let rarity: SkyPetRarity = 'common';

  if (eggKind === 'mythic') {
    if (r < 0.23) rarity = 'legendary';
    else if (r < 0.75 || pityHit) rarity = 'epic';
    else rarity = 'rare';
  } else {
    if (r < 0.02) rarity = 'legendary';
    else if (r < 0.1 || pityHit) rarity = 'epic';
    else if (r < 0.38) rarity = 'rare';
    else rarity = 'common';
  }

  const pool = SKY_PET_DEFINITIONS.filter((p) => p.rarity === rarity);
  const pet = pool[Math.floor(Math.random() * pool.length)] || SKY_PET_DEFINITIONS[0];
  const prevLvl = state.ownedLevels[pet.id] || 0;
  const isNew = prevLvl === 0;
  const shardsGained = isNew ? 0 : eggKind === 'mythic' ? 2 : 1;

  const ownedLevels = { ...state.ownedLevels };
  const shards = { ...state.shards };
  if (isNew) {
    ownedLevels[pet.id] = 1;
  } else {
    shards[pet.id] = (shards[pet.id] || 0) + shardsGained;
  }

  const nextState: SkyPetState = {
    ownedLevels,
    shards,
    equippedPetId: state.equippedPetId || pet.id,
    totalHatches: state.totalHatches + 1,
    pityEpicCounter:
      rarity === 'epic' || rarity === 'legendary' ? 0 : state.pityEpicCounter + 1,
  };

  return { pet, isNew, shardsGained, nextState };
}

export function computeSkyPetModifiers(state: SkyPetState): SkyPetModifiers {
  const def = getSkyPetById(state.equippedPetId);
  const lvl = def ? state.ownedLevels[def.id] || 0 : 0;
  if (!def || lvl < 1) {
    return {
      petId: null,
      name: '',
      level: 0,
      coinBonusMult: 1,
      ultChargeMult: 1,
      energyRegenPerSec: 0,
      bossBoltDamage: 0,
      comboTimeBonusSec: 0,
      periodicShieldSec: 0,
      coinPulseRadius: 0,
    };
  }
  const scale = 1 + (lvl - 1) * 0.28;
  return {
    petId: def.id,
    name: def.name,
    level: lvl,
    coinBonusMult: 1 + (def.baseCoinBonusPct * scale) / 100,
    ultChargeMult: 1 + (def.baseUltChargeBonusPct * scale) / 100,
    energyRegenPerSec: def.baseEnergyRegenPerSec * scale,
    bossBoltDamage: Math.round(def.baseBossBoltDamage * scale),
    comboTimeBonusSec: Number((def.baseComboBonusSec * scale).toFixed(2)),
    periodicShieldSec: def.abilityKind === 'shield_weaver' ? Math.max(18, 36 - lvl * 3.5) : 0,
    coinPulseRadius: def.abilityKind === 'coin_pulse' ? 2.4 + lvl * 0.55 : 0,
  };
}
