/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const RELICS_STORAGE_KEY = 'rift_runner_3d_relics_v1';

export type RelicId =
  | 'chrono_shard'
  | 'aegis_dynamo'
  | 'prism_magnet'
  | 'stormbreaker_coil'
  | 'vortex_capacitor'
  | 'rift_alchemist'
  | 'titan_boots'
  | 'titan_slayer';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  tagline: string;
  accentColor: string;
  craftCoins: number;
  craftCrystals: number;
  tierUpgrades: [
    { coins: number; crystals: number; summary: string },
    { coins: number; crystals: number; summary: string },
    { coins: number; crystals: number; summary: string }
  ];
}

export interface RelicForgeState {
  /** Unlocked tier per relic (1..3); absent or 0 means uncrafted */
  relicTiers: Partial<Record<RelicId, number>>;
  /** Two equip slots for active custom run builds */
  equippedSlotIds: [RelicId | null, RelicId | null];
}

export interface RelicBuildModifiers {
  maxHpBonus: number;
  startShield: boolean;
  comboTimeBonusSec: number;
  comboScoreMult: number;
  magnetBonusRadius: number;
  crystalYieldMult: number;
  coinYieldMult: number;
  damageTakenMult: number;
  dodgeEnergyRestore: number;
  energyRegenMult: number;
  bossDamageMult: number;
  pursuitDamageBonus: number;
  bossHealOnDefeat: number;
  jumpBoostBonus: number;
  glideFuelMult: number;
  bonusRealmLootMult: number;
}

export const RELIC_DEFINITIONS: RelicDefinition[] = [
  {
    id: 'chrono_shard',
    name: 'Chrono Shard',
    tagline: 'Combo Window & Score Multiplier',
    accentColor: '#22d3ee',
    craftCoins: 180,
    craftCrystals: 8,
    tierUpgrades: [
      { coins: 180, crystals: 8, summary: '+0.5s combo timer · +10% score' },
      { coins: 320, crystals: 15, summary: '+0.9s combo timer · +18% score' },
      { coins: 520, crystals: 26, summary: '+1.4s combo timer · +28% score' },
    ],
  },
  {
    id: 'aegis_dynamo',
    name: 'Aegis Dynamo',
    tagline: 'Hull Armor & Barrier',
    accentColor: '#38bdf8',
    craftCoins: 160,
    craftCrystals: 7,
    tierUpgrades: [
      { coins: 160, crystals: 7, summary: '+20 Max HP' },
      { coins: 290, crystals: 14, summary: '+40 Max HP · Start with Shield' },
      { coins: 480, crystals: 24, summary: '+65 Max HP · Start with Shield' },
    ],
  },
  {
    id: 'prism_magnet',
    name: 'Prism Magnet Core',
    tagline: 'Extended Pull & Crystal Surge',
    accentColor: '#c084fc',
    craftCoins: 200,
    craftCrystals: 10,
    tierUpgrades: [
      { coins: 200, crystals: 10, summary: '+2.0m magnet · +12% crystal score' },
      { coins: 340, crystals: 18, summary: '+3.8m magnet · +24% crystal score' },
      { coins: 540, crystals: 28, summary: '+5.5m magnet · +36% crystal score' },
    ],
  },
  {
    id: 'stormbreaker_coil',
    name: 'Stormbreaker Coil',
    tagline: 'Hazard Guard & Dodge Energy',
    accentColor: '#facc15',
    craftCoins: 190,
    craftCrystals: 9,
    tierUpgrades: [
      { coins: 190, crystals: 9, summary: '-15% hazard dmg · +8 energy on near-miss' },
      { coins: 330, crystals: 16, summary: '-26% hazard dmg · +15 energy on near-miss' },
      { coins: 510, crystals: 25, summary: '-38% hazard dmg · +22 energy on near-miss' },
    ],
  },
  {
    id: 'vortex_capacitor',
    name: 'Vortex Capacitor',
    tagline: 'Dash Recharge & Blade Waves',
    accentColor: '#f97316',
    craftCoins: 210,
    craftCrystals: 10,
    tierUpgrades: [
      { coins: 210, crystals: 10, summary: '+24% energy regen · +18% blade damage' },
      { coins: 360, crystals: 18, summary: '+45% energy regen · +34% blade damage' },
      { coins: 560, crystals: 30, summary: '+70% energy regen · +50% blade damage' },
    ],
  },
  {
    id: 'rift_alchemist',
    name: 'Rift Alchemist',
    tagline: 'Coin Flow & Sky Realm Loot',
    accentColor: '#34d399',
    craftCoins: 175,
    craftCrystals: 8,
    tierUpgrades: [
      { coins: 175, crystals: 8, summary: '+15% coin score · +25% Sky Realm loot' },
      { coins: 310, crystals: 15, summary: '+30% coin score · +45% Sky Realm loot' },
      { coins: 490, crystals: 24, summary: '+48% coin score · +65% Sky Realm loot' },
    ],
  },
  {
    id: 'titan_boots',
    name: 'Titan Stride Boots',
    tagline: 'Jump Lift & Hover-Glide Fuel',
    accentColor: '#818cf8',
    craftCoins: 165,
    craftCrystals: 7,
    tierUpgrades: [
      { coins: 165, crystals: 7, summary: '+6% jump boost · +25% glide efficiency' },
      { coins: 295, crystals: 14, summary: '+12% jump boost · +48% glide efficiency' },
      { coins: 470, crystals: 22, summary: '+18% jump boost · +75% glide efficiency' },
    ],
  },
  {
    id: 'titan_slayer',
    name: 'Titan Slayer Crest',
    tagline: 'Boss Strike & Victory Heal',
    accentColor: '#f43f5e',
    craftCoins: 230,
    craftCrystals: 12,
    tierUpgrades: [
      { coins: 230, crystals: 12, summary: '+22% boss damage · +12 HP boss heal' },
      { coins: 390, crystals: 20, summary: '+45% boss damage · +22 HP boss heal' },
      { coins: 600, crystals: 32, summary: '+72% boss damage · +35 HP boss heal' },
    ],
  },
];

export function createDefaultRelicForgeState(): RelicForgeState {
  return {
    relicTiers: {},
    equippedSlotIds: [null, null],
  };
}

function isValidRelicId(value: unknown): value is RelicId {
  return RELIC_DEFINITIONS.some((r) => r.id === value);
}

export function loadRelicForgeState(): RelicForgeState {
  const fallback = createDefaultRelicForgeState();
  try {
    const raw = localStorage.getItem(RELICS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<RelicForgeState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const relicTiers: Partial<Record<RelicId, number>> = {};
    if (parsed.relicTiers && typeof parsed.relicTiers === 'object') {
      for (const def of RELIC_DEFINITIONS) {
        const tier = parsed.relicTiers[def.id];
        if (typeof tier === 'number' && Number.isFinite(tier) && tier >= 1) {
          relicTiers[def.id] = Math.min(3, Math.floor(tier));
        }
      }
    }

    const rawSlots = Array.isArray(parsed.equippedSlotIds) ? parsed.equippedSlotIds : [null, null];
    const slot0 = isValidRelicId(rawSlots[0]) && (relicTiers[rawSlots[0]] || 0) >= 1 ? rawSlots[0] : null;
    const slot1Candidate =
      isValidRelicId(rawSlots[1]) && (relicTiers[rawSlots[1]] || 0) >= 1 ? rawSlots[1] : null;
    const slot1 = slot1Candidate && slot1Candidate !== slot0 ? slot1Candidate : null;

    return {
      relicTiers,
      equippedSlotIds: [slot0, slot1],
    };
  } catch {
    return fallback;
  }
}

export function saveRelicForgeState(state: RelicForgeState): void {
  try {
    localStorage.setItem(RELICS_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Failed to persist relic forge state:', err);
  }
}

export function computeRelicBuildModifiers(state: RelicForgeState): RelicBuildModifiers {
  const out: RelicBuildModifiers = {
    maxHpBonus: 0,
    startShield: false,
    comboTimeBonusSec: 0,
    comboScoreMult: 1,
    magnetBonusRadius: 0,
    crystalYieldMult: 1,
    coinYieldMult: 1,
    damageTakenMult: 1,
    dodgeEnergyRestore: 0,
    energyRegenMult: 1,
    bossDamageMult: 1,
    pursuitDamageBonus: 0,
    bossHealOnDefeat: 0,
    jumpBoostBonus: 0,
    glideFuelMult: 1,
    bonusRealmLootMult: 1,
  };

  for (const relicId of state.equippedSlotIds) {
    if (!relicId) continue;
    const tier = Math.max(0, Math.min(3, state.relicTiers[relicId] || 0));
    if (tier === 0) continue;

    switch (relicId) {
      case 'chrono_shard':
        out.comboTimeBonusSec += tier === 1 ? 0.5 : tier === 2 ? 0.9 : 1.4;
        out.comboScoreMult += tier === 1 ? 0.1 : tier === 2 ? 0.18 : 0.28;
        break;
      case 'aegis_dynamo':
        out.maxHpBonus += tier === 1 ? 20 : tier === 2 ? 40 : 65;
        if (tier >= 2) out.startShield = true;
        break;
      case 'prism_magnet':
        out.magnetBonusRadius += tier === 1 ? 2.0 : tier === 2 ? 3.8 : 5.5;
        out.crystalYieldMult += tier === 1 ? 0.12 : tier === 2 ? 0.24 : 0.36;
        break;
      case 'stormbreaker_coil':
        out.damageTakenMult *= tier === 1 ? 0.85 : tier === 2 ? 0.74 : 0.62;
        out.dodgeEnergyRestore += tier === 1 ? 8 : tier === 2 ? 15 : 22;
        break;
      case 'vortex_capacitor':
        out.energyRegenMult += tier === 1 ? 0.24 : tier === 2 ? 0.45 : 0.7;
        out.bossDamageMult += tier === 1 ? 0.18 : tier === 2 ? 0.34 : 0.5;
        break;
      case 'rift_alchemist':
        out.coinYieldMult += tier === 1 ? 0.15 : tier === 2 ? 0.3 : 0.48;
        out.bonusRealmLootMult += tier === 1 ? 0.25 : tier === 2 ? 0.45 : 0.65;
        break;
      case 'titan_boots':
        out.jumpBoostBonus += tier === 1 ? 0.06 : tier === 2 ? 0.12 : 0.18;
        out.glideFuelMult += tier === 1 ? 0.25 : tier === 2 ? 0.48 : 0.75;
        break;
      case 'titan_slayer':
        out.bossDamageMult += tier === 1 ? 0.22 : tier === 2 ? 0.45 : 0.72;
        out.pursuitDamageBonus += tier >= 2 ? 1 : 0;
        out.bossHealOnDefeat += tier === 1 ? 12 : tier === 2 ? 22 : 35;
        break;
    }
  }

  return out;
}

export function getCraftOrUpgradeCost(
  def: RelicDefinition,
  currentTier: number
): { coins: number; crystals: number; nextTier: number; summary: string } | null {
  if (currentTier >= 3) return null;
  const idx = Math.max(0, Math.min(2, currentTier));
  const upgrade = def.tierUpgrades[idx];
  return {
    coins: upgrade.coins,
    crystals: upgrade.crystals,
    nextTier: currentTier + 1,
    summary: upgrade.summary,
  };
}
