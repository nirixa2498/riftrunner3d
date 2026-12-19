/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  LevelConfig,
  HeroCharacterConfig,
  TrailCosmetic,
  ArmorCosmetic,
  SwordCosmetic,
  UpgradeItem,
  VanityAuraOption,
  BossElement,
  DifficultyMode,
} from '../types/game';

export interface DifficultyTuning {
  id: DifficultyMode;
  label: string;
  shortLabel: string;
  description: string;
  speedMult: number;
  projectileFreqMult: number;
  crystalScoreMult: number;
  densityMult: number;
}

export const DIFFICULTY_MODES: DifficultyTuning[] = [
  {
    id: 'easy',
    label: 'Easy',
    shortLabel: 'Easy',
    description: '0.85x speed, 0.6x enemy fire, 1.0x crystal score',
    speedMult: 0.85,
    projectileFreqMult: 0.6,
    crystalScoreMult: 1.0,
    densityMult: 0.82,
  },
  {
    id: 'medium',
    label: 'Medium',
    shortLabel: 'Med',
    description: '1.0x balanced pace, standard fire, 1.25x crystal score',
    speedMult: 1.0,
    projectileFreqMult: 1.0,
    crystalScoreMult: 1.25,
    densityMult: 1.0,
  },
  {
    id: 'hard',
    label: 'Hard',
    shortLabel: 'Hard',
    description: '1.18x speed, +45% enemy fire, 1.75x crystal score',
    speedMult: 1.18,
    projectileFreqMult: 1.45,
    crystalScoreMult: 1.75,
    densityMult: 1.18,
  },
  {
    id: 'extreme',
    label: 'Extreme',
    shortLabel: 'Max',
    description: '1.35x speed, 2.0x enemy fire, 2.5x crystal score',
    speedMult: 1.35,
    projectileFreqMult: 2.0,
    crystalScoreMult: 2.5,
    densityMult: 1.35,
  },
];

export function getDifficultyTuning(difficulty?: DifficultyMode): DifficultyTuning {
  return DIFFICULTY_MODES.find((d) => d.id === difficulty) || DIFFICULTY_MODES[1];
}

export const TUTORIAL_LEVEL: LevelConfig = {
  id: 0,
  name: 'Rift Academy · 30s Run',
  subtitle: 'Interactive Combat & Acrobatics',
  description:
    'Master lane dodging, jumping, sliding, Sky-Rail grinding, Hover-Glide wings, and Sword Parry counters in a crisp 30-second sky run.',
  trackLength: 245,
  crystalTarget: 6,
  parTime: 30,
  theme: 'sky_bridge',
  skyColors: {
    top: '#0c4a6e',
    bottom: '#38bdf8',
    fog: '#bae6fd',
    sun: '#fef08a',
  },
  features: [
    '30-Second Playable Onboarding',
    'Sky-Rail Grind & Hover-Glide',
    'Slide Under Lasers & Dash Gates',
    'Slash & Counter-Parry Orb',
  ],
};

export const TOTAL_CAMPAIGN_LEVELS = 1050;
export const ENDLESS_LEVEL_ID = -1;
export const BOSS_RUSH_LEVEL_ID = -2;
export const ELITE_BOSS_LEVEL_ID = -3;
export const DAILY_RAID_LEVEL_ID = -4;

export const BOSS_RUSH_LEVEL: LevelConfig = {
  id: BOSS_RUSH_LEVEL_ID,
  name: 'Elemental Boss Rush',
  subtitle: 'Nonstop Sky Titan Gauntlet',
  description:
    'Battle consecutive Elemental Guardians and Sky Titans without stopping! Launch Rift Blade Waves, survive multi-phase arena hazards, and chain endless victories.',
  trackLength: 999999,
  crystalTarget: 150,
  parTime: 999,
  theme: 'guardian_arena',
  skyColors: {
    top: '#3b0764',
    bottom: '#f43f5e',
    fog: '#fda4af',
    sun: '#fde047',
  },
  features: ['Consecutive Elemental Bosses', '3-Phase Hazard Patterns', 'Blade Wave Combat'],
};

export const ELITE_BOSS_LEVEL: LevelConfig = {
  id: ELITE_BOSS_LEVEL_ID,
  name: 'Solaris Seraph Citadel',
  subtitle: 'Elite Sky Boss Encounter',
  description:
    'Challenge the Astral Seraph Sovereign across 3 escalating phases! Weave through multi-lane laser matrices and slash glowing Counter-Orbs to trigger 2.6x Parry Strikes.',
  trackLength: 420,
  crystalTarget: 40,
  parTime: 65,
  theme: 'omega_zenith',
  skyColors: {
    top: '#090d2e',
    bottom: '#e879f9',
    fog: '#c4b5fd',
    sun: '#fde047',
  },
  features: ['Elite Seraph Sovereign', 'Multi-Phase Laser Matrix', 'Sword Counter-Attacks'],
};

export const DAILY_RAID_LEVEL: LevelConfig = {
  id: DAILY_RAID_LEVEL_ID,
  name: 'Daily Raid Boss Arena',
  subtitle: 'Rotating Mythic Guild Raid',
  description:
    'Team up with your Sky Guild against today’s rotating Mythic Titan! Deal maximum raid damage, parry counter-orbs, and unlock exclusive mythic relics.',
  trackLength: 520,
  crystalTarget: 55,
  parTime: 75,
  theme: 'omega_zenith',
  skyColors: {
    top: '#1e0638',
    bottom: '#f43f5e',
    fog: '#f9a8d4',
    sun: '#fde047',
  },
  features: ['Rotating Daily Titan', 'Guild Raid Damage Sync', 'Mythic Relic Drops'],
};

export interface BossArchetypeSpec {
  element: BossElement;
  title: string;
  bodyHex: number;
  emissiveHex: number;
  coreHex: number;
  shockwaveHex: number;
  skyTopHex: number;
  skyHorizonHex: number;
}

export const BOSS_ARCHETYPES: BossArchetypeSpec[] = [
  {
    element: 'aether',
    title: 'Aether Sky Colossus',
    bodyHex: 0x0f172a,
    emissiveHex: 0x0284c7,
    coreHex: 0x38bdf8,
    shockwaveHex: 0x22d3ee,
    skyTopHex: 0x0c4a6e,
    skyHorizonHex: 0x38bdf8,
  },
  {
    element: 'inferno',
    title: 'Inferno Forge Titan',
    bodyHex: 0x450a0a,
    emissiveHex: 0xea580c,
    coreHex: 0xfb923c,
    shockwaveHex: 0xef4444,
    skyTopHex: 0x450a0a,
    skyHorizonHex: 0xf97316,
  },
  {
    element: 'tempest',
    title: 'Tempest Prism Sentinel',
    bodyHex: 0x064e3b,
    emissiveHex: 0x10b981,
    coreHex: 0x34d399,
    shockwaveHex: 0x2dd4bf,
    skyTopHex: 0x022c22,
    skyHorizonHex: 0x10b981,
  },
  {
    element: 'void',
    title: 'Abyssal Void Monarch',
    bodyHex: 0x2e1065,
    emissiveHex: 0xa855f7,
    coreHex: 0xe879f9,
    shockwaveHex: 0xd946ef,
    skyTopHex: 0x1e1b4b,
    skyHorizonHex: 0xa855f7,
  },
  {
    element: 'omega',
    title: 'Omega Rift Zenith',
    bodyHex: 0x18181b,
    emissiveHex: 0xd97706,
    coreHex: 0xfde047,
    shockwaveHex: 0xf59e0b,
    skyTopHex: 0x090d16,
    skyHorizonHex: 0xfbbf24,
  },
  {
    element: 'celestial',
    title: 'Astral Seraph Sovereign',
    bodyHex: 0x090d2e,
    emissiveHex: 0x06b6d4,
    coreHex: 0xfde047,
    shockwaveHex: 0xe879f9,
    skyTopHex: 0x090d2e,
    skyHorizonHex: 0xe879f9,
  },
];

export function getBossArchetype(index: number): BossArchetypeSpec {
  const safeIdx = Math.abs(Math.floor(index)) % BOSS_ARCHETYPES.length;
  return BOSS_ARCHETYPES[safeIdx];
}

export function isBossLevel(levelId: number): boolean {
  return levelId === 8 || (levelId >= 10 && levelId % 5 === 0);
}

export type LevelDifficultyTier = 'easy' | 'hard' | 'extreme';

export function getLevelDifficultyTier(levelId: number): LevelDifficultyTier {
  if (levelId >= 1 && levelId <= 5) return 'easy';
  if (isBossLevel(levelId) || levelId >= 15) return 'extreme';
  return 'hard';
}

export const GAME_LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Sky Bridge Ascent',
    subtitle: 'Easy Stage · Coin & Magnet Run',
    description:
      'Relaxed starting skyway with smooth coin lanes, Coin Magnet power-ups, and steady non-shaking bridges.',
    trackLength: 180,
    crystalTarget: 12,
    parTime: 24,
    theme: 'sky_bridge',
    skyColors: {
      top: '#0284c7',
      bottom: '#38bdf8',
      fog: '#bae6fd',
      sun: '#fef08a',
    },
    features: ['Easy Pace (13 m/s)', 'Smooth Coin Lines', 'Magnet Power-Ups', 'Finish Portal'],
  },
  {
    id: 2,
    name: 'Sunlit Temple Runway',
    subtitle: 'Easy Stage · Golden Coin Trail',
    description:
      'Cruise effortlessly across sunlit sandstone skybridges collecting rich coin ribbons with Coin Magnets.',
    trackLength: 240,
    crystalTarget: 20,
    parTime: 30,
    theme: 'ancient_temple',
    skyColors: {
      top: '#b45309',
      bottom: '#fbbf24',
      fog: '#fde68a',
      sun: '#fffbeb',
    },
    features: ['Easy Pace (13 m/s)', 'Golden Coin Lanes', 'Magnet Power-Ups', 'Stable Bridges'],
  },
  {
    id: 3,
    name: 'Starfall Archipelago',
    subtitle: 'Easy Stage · Aerial Coin Glide',
    description:
      'Switch lanes smoothly across scenic purple sky islands packed with generous Coin Magnets and gold trails.',
    trackLength: 310,
    crystalTarget: 28,
    parTime: 38,
    theme: 'broken_island',
    skyColors: {
      top: '#4c1d95',
      bottom: '#a855f7',
      fog: '#e9d5ff',
      sun: '#fbcfe8',
    },
    features: ['Easy Pace (13 m/s)', 'Scenic Skyway', 'Magnet Power-Ups', 'Coin Treasury Lines'],
  },
  {
    id: 4,
    name: 'Emerald Breeze Haven',
    subtitle: 'Easy Stage · Magnet Treasury',
    description:
      'Gather big coin streaks along wide emerald sky decks with zero trap hazards before the difficult stages.',
    trackLength: 380,
    crystalTarget: 35,
    parTime: 46,
    theme: 'crystal_cave',
    skyColors: {
      top: '#047857',
      bottom: '#10b981',
      fog: '#a7f3d0',
      sun: '#ecfdf5',
    },
    features: ['Easy Pace (13 m/s)', 'Wide Safe Track', 'Magnet Surge', 'Zero Heavy Barriers'],
  },
  {
    id: 5,
    name: 'Windcrest Finale',
    subtitle: 'Easy Stage · Pre-Gauntlet Sprint',
    description:
      'Final relaxed coin-and-magnet warmup sprint to stock up Coins before entering Difficult Stage 6+!',
    trackLength: 440,
    crystalTarget: 42,
    parTime: 54,
    theme: 'sky_bridge',
    skyColors: {
      top: '#0369a1',
      bottom: '#22d3ee',
      fog: '#cffafe',
      sun: '#fef08a',
    },
    features: ['Easy Warmup Finale', 'Rich Coin Lines', 'Magnet Boosts', 'Unlocks Hard Tier'],
  },
  {
    id: 6,
    name: 'Neon Citadel Overdrive',
    subtitle: 'Difficult · Red Glass & Laser Gates',
    description:
      'High-speed Difficult Tier entry! Cross shattering red glass platforms, dual laser grids, and turbo corridors.',
    trackLength: 580,
    crystalTarget: 58,
    parTime: 68,
    theme: 'neon_citadel',
    skyColors: {
      top: '#090d2e',
      bottom: '#22d3ee',
      fog: '#67e8f9',
      sun: '#f0abfc',
    },
    features: ['Red Glass Platforms', 'High Speed (19+ m/s)', 'Dual Laser Gates', 'Turbo Gauntlet'],
  },
  {
    id: 7,
    name: 'Inferno Skyforge',
    subtitle: 'Difficult · Volcanic Ember Citadel',
    description:
      'Cross shattering red glass basalt bridges bathed in volcanic embers, dodging crusher pistons and drones.',
    trackLength: 660,
    crystalTarget: 68,
    parTime: 76,
    theme: 'volcanic_forge',
    skyColors: {
      top: '#450a0a',
      bottom: '#f97316',
      fog: '#fdba74',
      sun: '#fef08a',
    },
    features: ['Red Glass Bridges', 'Crusher Pistons', 'Sweeper Drones', 'Overcharge Rift Gates'],
  },
  {
    id: 8,
    name: 'Omega Rift Zenith',
    subtitle: 'Throne of the Omega Titan',
    description:
      'Conquer the ultimate 8D celestial sky track and defeat the Omega Rift Titan to master the campaign.',
    trackLength: 750,
    crystalTarget: 80,
    parTime: 88,
    theme: 'omega_zenith',
    skyColors: {
      top: '#020617',
      bottom: '#a855f7',
      fog: '#ddd6fe',
      sun: '#fde047',
    },
    features: ['Omega Titan Boss', '8D Aurora Skyway', 'Hyper-Speed Chasms', 'Mythic Crystal Gauntlet'],
  },
];

interface ProceduralBiomeSpec {
  theme: LevelConfig['theme'];
  worldTitle: string;
  prefixes: string[];
  suffixes: string[];
  subtitles: string[];
  skyColors: LevelConfig['skyColors'];
  features: string[];
}

const PROCEDURAL_BIOMES: ProceduralBiomeSpec[] = [
  {
    theme: 'sky_bridge',
    worldTitle: 'Sky Sanctuary',
    prefixes: ['Aero', 'Zephyr', 'Cloudcrest', 'Nimbus', 'Stratosphere', 'Tailwind'],
    suffixes: ['Causeway', 'Span', 'Ascent', 'Bridge', 'Horizon', 'Overpass'],
    subtitles: ['Winds of Eternity', 'High-Altitude Crossing', 'Galebound Sanctuary', 'Azure Cloudline'],
    skyColors: { top: '#0284c7', bottom: '#38bdf8', fog: '#bae6fd', sun: '#fef08a' },
    features: ['Floating Stone Islands', 'Coin Arcs', 'High-Speed Jumps'],
  },
  {
    theme: 'ancient_temple',
    worldTitle: 'Sun Temple',
    prefixes: ['Solaris', 'Monarch', 'Gilded', 'Obelisk', 'Sandstone', 'Pharaoh'],
    suffixes: ['Sanctum', 'Colonnade', 'Vault', 'Ruin', 'Promenade', 'Spire'],
    subtitles: ['Relics of the Dawn', 'Crumbling Sun Walkway', 'Sacred Blade Trial', 'Golden Ruins'],
    skyColors: { top: '#b45309', bottom: '#fbbf24', fog: '#fde68a', sun: '#fffbeb' },
    features: ['Collapsing Stone Tiles', 'Rotating Razor Blades', 'Speed Boost Pads'],
  },
  {
    theme: 'broken_island',
    worldTitle: 'Shattered Isles',
    prefixes: ['Amethyst', 'Drift', 'Starfall', 'Abyssal', 'Tempest', 'Astral'],
    suffixes: ['Archipelago', 'Reef', 'Shatterway', 'Isles', 'Gale', 'Crossing'],
    subtitles: ['Void Archipelago', 'Swaying Sky Fragments', 'Cyclone Horizon', 'Twilight Drift'],
    skyColors: { top: '#4c1d95', bottom: '#a855f7', fog: '#e9d5ff', sun: '#fbcfe8' },
    features: ['Oscillating Platforms', 'Laser Grid Barriers', 'Precision Double Jumps'],
  },
  {
    theme: 'crystal_cave',
    worldTitle: 'Crystal Cavern',
    prefixes: ['Emerald', 'Prism', 'Jade', 'Beryl', 'Geode', 'Luminous'],
    suffixes: ['Cavern', 'Grotto', 'Gallery', 'Conduit', 'Chasm', 'Vault'],
    subtitles: ['Subterranean Skyway', 'Refracting Rift Beams', 'Crystalline Gauntlet', 'Luminous Depths'],
    skyColors: { top: '#047857', bottom: '#10b981', fog: '#a7f3d0', sun: '#ecfdf5' },
    features: ['Spiked Rollers', 'Low Slide Traps', 'High-Altitude Jump Pads'],
  },
  {
    theme: 'guardian_arena',
    worldTitle: 'Crimson Bastion',
    prefixes: ['Crimson', 'Sentinel', 'Warlord', 'Bloodmoon', 'Valkyrie', 'Citadel'],
    suffixes: ['Bastion', 'Rampart', 'Gauntlet', 'Arena', 'Keep', 'Stronghold'],
    subtitles: ['Trial of the Guardian', 'Shockwave Perimeter', 'Iron Sky Defense', 'Titan Frontier'],
    skyColors: { top: '#881337', bottom: '#f43f5e', fog: '#fecdd3', sun: '#fff1f2' },
    features: ['High-Density Traps', 'Razor Laser Grids', 'Rift Dash Gates'],
  },
  {
    theme: 'neon_citadel',
    worldTitle: 'Neon Citadel',
    prefixes: ['Cyber', 'Hypergrid', 'Pulse', 'Synth', 'Quantum', 'Overdrive'],
    suffixes: ['Skyway', 'Corridor', 'Matrix', 'Avenue', 'Express', 'Grid'],
    subtitles: ['Supersonic Metropolis', 'Neon Pulse Deck', 'Velocity Vector', 'Photon Expressway'],
    skyColors: { top: '#090d2e', bottom: '#22d3ee', fog: '#67e8f9', sun: '#f0abfc' },
    features: ['Turbo Speed Corridors', 'Dual Laser Gates', 'Overcharge Crystal Lines'],
  },
  {
    theme: 'volcanic_forge',
    worldTitle: 'Inferno Forge',
    prefixes: ['Molten', 'Basalt', 'Cinder', 'Ember', 'Pyro', 'Magma'],
    suffixes: ['Forge', 'Crucible', 'Foundry', 'Caldera', 'Bridge', 'Furnace'],
    subtitles: ['Volcanic Skybound Path', 'Blazing Ember Gale', 'Scorched Iron Spans', 'Ignis Trial'],
    skyColors: { top: '#450a0a', bottom: '#f97316', fog: '#fdba74', sun: '#fef08a' },
    features: ['Molten Basalt Bridges', 'Ember Storm Winds', 'Rapid Blade Gauntlets'],
  },
  {
    theme: 'omega_zenith',
    worldTitle: 'Omega Zenith',
    prefixes: ['Omega', 'Aurora', 'Celestial', 'Mythic', 'Eternal', 'Singularity'],
    suffixes: ['Zenith', 'Throne', 'Summit', 'Crown', 'Apex', 'Infinity'],
    subtitles: ['8D Celestial Mastery', 'Apex Rift Dimension', 'Astral Starbridge', 'Transcendent Run'],
    skyColors: { top: '#020617', bottom: '#a855f7', fog: '#ddd6fe', sun: '#fde047' },
    features: ['8D Aurora Skyway', 'Hyper-Speed Chasms', 'Mythic Crystal Gauntlet'],
  },
];

const generatedLevelCache = new Map<number, LevelConfig>();

export function getLevelConfig(levelId: number): LevelConfig {
  if (levelId === 0) return TUTORIAL_LEVEL;
  const clampedId = Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(levelId)));
  if (clampedId <= GAME_LEVELS.length) {
    return GAME_LEVELS[clampedId - 1];
  }

  const cached = generatedLevelCache.get(clampedId);
  if (cached) return cached;

  const chapterIndex = Math.floor((clampedId - 1) / 5);
  const sector = Math.ceil(clampedId / 10);
  const stageInSector = ((clampedId - 1) % 10) + 1;
  const biome = PROCEDURAL_BIOMES[chapterIndex % PROCEDURAL_BIOMES.length];
  const boss = isBossLevel(clampedId);
  const isOmegaTier = clampedId % 25 === 0;

  const prefix = biome.prefixes[(clampedId * 3 + chapterIndex) % biome.prefixes.length];
  const suffix = biome.suffixes[(clampedId * 5 + sector) % biome.suffixes.length];
  const subtitleBase = biome.subtitles[(clampedId + sector) % biome.subtitles.length];

  const tierWave = (clampedId - 1) % 10;
  const macroScale = Math.min(260, Math.floor((clampedId - 1) / 25) * 6);
  const trackLength = Math.round(270 + tierWave * 34 + macroScale + (boss ? 45 : 0));
  const crystalTarget = Math.max(18, Math.round(trackLength / 10.2));
  const parTime = Math.max(28, Math.round(trackLength / 8.4));

  const name = boss
    ? isOmegaTier
      ? `${prefix} Omega Citadel`
      : `${prefix} ${suffix} Citadel`
    : `${prefix} ${suffix}`;

  const subtitle = boss
    ? `Sector ${sector} · ${isOmegaTier ? 'Omega Titan Boss' : 'Guardian Boss Stage'}`
    : `Sector ${sector} · ${subtitleBase} (${stageInSector}/10)`;

  const description = boss
    ? `Conquer the ${biome.worldTitle} gauntlet on Stage ${clampedId} and defeat the ${
        isOmegaTier ? 'Omega Rift Titan' : 'Sector Sky Colossus'
      } guarding the Rift Portal.`
    : `Sprint ${trackLength}m through ${biome.worldTitle} Sector ${sector}, weaving past lethal traps and collecting ${crystalTarget}+ crystals to unlock Stage ${
        clampedId < TOTAL_CAMPAIGN_LEVELS ? clampedId + 1 : 'Final Glory'
      }.`;

  const features = boss
    ? [isOmegaTier ? 'Omega Titan Boss' : 'Sky Colossus Boss', ...biome.features.slice(0, 2), 'Sector Clear Portal']
    : [...biome.features, `Sector ${sector} Scaling`];

  const cfg: LevelConfig = {
    id: clampedId,
    name,
    subtitle,
    description,
    trackLength,
    crystalTarget,
    parTime,
    theme: biome.theme,
    skyColors: biome.skyColors,
    features,
  };

  generatedLevelCache.set(clampedId, cfg);
  return cfg;
}

export function getLevelsPage(page: number, pageSize: number = 20): LevelConfig[] {
  const safePage = Math.max(1, Math.floor(page));
  const startId = (safePage - 1) * pageSize + 1;
  const endId = Math.min(TOTAL_CAMPAIGN_LEVELS, startId + pageSize - 1);
  const result: LevelConfig[] = [];
  for (let id = startId; id <= endId; id++) {
    result.push(getLevelConfig(id));
  }
  return result;
}

export const HERO_CHARACTERS: HeroCharacterConfig[] = [
  {
    id: 'hero_kael',
    name: 'Kael · Vanguard',
    title: 'Sky Knight Commander',
    description: 'Balanced aerodynamic cyber-knight built for precision dashes, crisp sword arcs, and high-altitude stability.',
    archetype: 'vanguard',
    primaryColor: '#0f172a',
    accentColor: '#38bdf8',
    emissiveColor: '#38bdf8',
    bladeColor: '#38bdf8',
    perkLabel: 'Balanced +10% Dash Capacitor',
    dashRegenBonus: 1.1,
    damageBonus: 1.0,
    jumpBoost: 1.0,
    costCoins: 0,
    costCrystals: 0,
    unlocked: true,
    masteryTiers: [
      { level: 2, xpRequired: 350, title: 'Aegis Capacitor', perkSummary: 'Start every run with free Aegis Shield & +5% Dash Regen', badge: 'II' },
      { level: 3, xpRequired: 950, title: 'Vanguard Precision', perkSummary: '+15% Sword & Blade Wave damage', badge: 'III' },
      { level: 4, xpRequired: 2000, title: 'Sky Surge', perkSummary: 'Rift Dash refunds +22 Energy on obstacle smashes', badge: 'IV' },
      { level: 5, xpRequired: 3500, title: 'Grand Vanguard', perkSummary: '+20% Coin & Crystal value +18 HP heal per Boss Phase', badge: 'V' },
    ],
  },
  {
    id: 'hero_nyx',
    name: 'Nyx · Cyber Shadow',
    title: 'Phantom Stealth Runner',
    description: 'Sleek twin-fin stealth runner with twin plasma scarf ribbons, fox-crest visor, and rapid Dash recharge.',
    archetype: 'assassin',
    primaryColor: '#1e1b4b',
    accentColor: '#e879f9',
    emissiveColor: '#c084fc',
    bladeColor: '#e879f9',
    perkLabel: '+28% Faster Dash Recharge',
    dashRegenBonus: 1.28,
    damageBonus: 1.1,
    jumpBoost: 1.03,
    costCoins: 350,
    costCrystals: 45,
    unlocked: false,
    masteryTiers: [
      { level: 2, xpRequired: 350, title: 'Phantom Reflex', perkSummary: '+25% wider Counter-Orb Parry detection arc', badge: 'II' },
      { level: 3, xpRequired: 950, title: 'Shadow Dash', perkSummary: '+15% faster Dash Regen & -15% hazard hit damage', badge: 'III' },
      { level: 4, xpRequired: 2000, title: 'Void Magnet', perkSummary: '+2.5m passive Coin & Crystal pull radius', badge: 'IV' },
      { level: 5, xpRequired: 3500, title: 'Apex Assassin', perkSummary: '+35% Weak-Point & Parry Crit damage + +15% Coins', badge: 'V' },
    ],
  },
  {
    id: 'hero_valkyrie',
    name: 'Valkyrie-X · Seraph',
    title: 'Supersonic Winged Ace',
    description: 'Aerial seraph frame fitted with glowing thruster wings, crown halo, and enhanced Rift Jump lift.',
    archetype: 'seraph',
    primaryColor: '#042f2e',
    accentColor: '#2dd4bf',
    emissiveColor: '#5eead4',
    bladeColor: '#2dd4bf',
    perkLabel: '+8% Rift Jump Boost & Air Control',
    dashRegenBonus: 1.12,
    damageBonus: 1.15,
    jumpBoost: 1.08,
    costCoins: 600,
    costCrystals: 85,
    unlocked: false,
    masteryTiers: [
      { level: 2, xpRequired: 350, title: 'Solar Wings', perkSummary: '+35% longer Hover-Glide wing fuel capacity', badge: 'II' },
      { level: 3, xpRequired: 950, title: 'Thermal Lift', perkSummary: '+12 Energy regen per sec while Rail Grinding', badge: 'III' },
      { level: 4, xpRequired: 2000, title: 'Halo Aegis', perkSummary: '+20 Max HP & start every run with Aegis Shield', badge: 'IV' },
      { level: 5, xpRequired: 3500, title: 'Celestial Seraph', perkSummary: '+25% Crystal Score value & +20% Weak-Point Crits', badge: 'V' },
    ],
  },
  {
    id: 'hero_titan',
    name: 'Titan-09 · Nova Ronin',
    title: 'Pro Max Heavy Striker',
    description: 'Horned samurai-mech striker with dorsal reactor fins, heavy pauldrons, and devastating +35% Boss Blade Power.',
    archetype: 'ronin',
    primaryColor: '#450a0a',
    accentColor: '#fbbf24',
    emissiveColor: '#f59e0b',
    bladeColor: '#fbbf24',
    perkLabel: '+35% Blade & Boss Damage',
    dashRegenBonus: 1.15,
    damageBonus: 1.35,
    jumpBoost: 1.04,
    costCoins: 900,
    costCrystals: 120,
    unlocked: false,
    unlockHint: 'Unlock in Armory or reach Gold Combo Grandmaster',
    masteryTiers: [
      { level: 2, xpRequired: 350, title: 'Ronin Temper', perkSummary: '+20% Sword & Weak-Point Shatter damage', badge: 'II' },
      { level: 3, xpRequired: 950, title: 'Titan Plating', perkSummary: '+30 Max HP & -25% obstacle collision damage', badge: 'III' },
      { level: 4, xpRequired: 2000, title: 'Reactor Overdrive', perkSummary: '+12 Energy/s on Sky Rails & +20 Dash on Gate smash', badge: 'IV' },
      { level: 5, xpRequired: 3500, title: 'Nova Warlord', perkSummary: '+45% Weak-Point & Parry Crits + +20% Coins', badge: 'V' },
    ],
  },
];

export const TRAIL_COSMETICS: TrailCosmetic[] = [
  {
    id: 'trail_astral',
    name: 'Astral Cyan Stream',
    description: 'Crisp electric-sky energy wake and luminous dash streaks.',
    style: 'stream',
    colors: [0x38bdf8, 0x22d3ee, 0xe0f2fe],
    hexPreview: ['#38bdf8', '#22d3ee', '#e0f2fe'],
    ringColor: 0x38bdf8,
    costCoins: 0,
    costCrystals: 0,
    unlocked: true,
  },
  {
    id: 'trail_solar',
    name: 'Solar Nova Flame',
    description: 'Blazing golden embers and fiery sunburst rings behind every dash and jump.',
    style: 'flame',
    colors: [0xf59e0b, 0xf97316, 0xfef08a],
    hexPreview: ['#f59e0b', '#f97316', '#fef08a'],
    ringColor: 0xfbbf24,
    costCoins: 240,
    costCrystals: 30,
    unlocked: false,
  },
  {
    id: 'trail_nebula',
    name: 'Nebula Void Prism',
    description: 'Deep amethyst rift shards and cosmic magenta sparkles.',
    style: 'prism',
    colors: [0xa855f7, 0xe879f9, 0x818cf8],
    hexPreview: ['#a855f7', '#e879f9', '#818cf8'],
    ringColor: 0xe879f9,
    costCoins: 360,
    costCrystals: 50,
    unlocked: false,
  },
  {
    id: 'trail_hypervolt',
    name: 'Hyper-Volt Arc',
    description: 'High-voltage lime and cyan lightning crackles during supersonic sprints.',
    style: 'volt',
    colors: [0x4ade80, 0x22d3ee, 0xfef9c3],
    hexPreview: ['#4ade80', '#22d3ee', '#fef9c3'],
    ringColor: 0x4ade80,
    costCoins: 480,
    costCrystals: 65,
    unlocked: false,
  },
  {
    id: 'trail_aurora',
    name: 'Emerald Aurora Ribbon',
    description: 'Shimmering polar-teal ribbons unlocked via Coin Tycoon or Armory.',
    style: 'aurora',
    colors: [0x10b981, 0x2dd4bf, 0xa7f3d0],
    hexPreview: ['#10b981', '#2dd4bf', '#a7f3d0'],
    ringColor: 0x2dd4bf,
    costCoins: 550,
    costCrystals: 75,
    unlocked: false,
    unlockHint: 'Unlock in Armory or reach Coin Tycoon Silver',
  },
  {
    id: 'trail_rainbow',
    name: 'Omega 8D Spectrum',
    description: 'Dazzling 8-spectrum prismatic overdrive trail with radiant halo shock-rings.',
    style: 'rainbow',
    colors: [0xf43f5e, 0xf59e0b, 0x4ade80, 0x38bdf8, 0xa855f7, 0xf0abfc],
    hexPreview: ['#f43f5e', '#f59e0b', '#4ade80', '#38bdf8', '#a855f7'],
    ringColor: 0xf472b6,
    costCoins: 850,
    costCrystals: 110,
    unlocked: false,
    unlockHint: 'Unlock in Armory or reach Distance Voyager Gold',
  },
];

export const ARMOR_COSMETICS: ArmorCosmetic[] = [
  {
    id: 'armor_azure',
    name: 'Sky Runner Azure',
    description: 'Standard issue aerodynamic light alloy armor attuned to sky currents.',
    primaryColor: '#0f172a',
    accentColor: '#38bdf8',
    emissiveColor: '#38bdf8',
    cost: 0,
    unlocked: true,
  },
  {
    id: 'armor_void',
    name: 'Void Knight Amethyst',
    description: 'Forged from fallen meteors in the deep void beyond the sky islands.',
    primaryColor: '#1e1b4b',
    accentColor: '#c084fc',
    emissiveColor: '#e879f9',
    cost: 150,
    unlocked: false,
  },
  {
    id: 'armor_solar',
    name: 'Solar Flare Gold',
    description: 'Infused with raw solar radiation for radiant aerial presence.',
    primaryColor: '#451a03',
    accentColor: '#fbbf24',
    emissiveColor: '#f59e0b',
    cost: 300,
    unlocked: false,
  },
  {
    id: 'armor_cyber',
    name: 'Cyber Overdrive',
    description: 'High-tech composite polymer with active neon cooling conduits.',
    primaryColor: '#052e16',
    accentColor: '#22c55e',
    emissiveColor: '#4ade80',
    cost: 500,
    unlocked: false,
  },
  {
    id: 'armor_celestial_valkyrie',
    name: 'Celestial Valkyrie',
    description: 'Mythic winged plates forged only for Weekly Bounty champions. Cannot be bought with crystals.',
    primaryColor: '#311042',
    accentColor: '#f472b6',
    emissiveColor: '#fda4af',
    cost: 0,
    unlocked: false,
    weeklyExclusive: true,
    unlockHint: 'Complete Weekly Bounty: Shatter 60 Obstacles',
  },
  {
    id: 'armor_obsidian_sovereign',
    name: 'Obsidian Sovereign',
    description: 'Abyssal titanium battle-suit crowned with crimson Rift circuitry. Weekly Bounty exclusive.',
    primaryColor: '#09090b',
    accentColor: '#f43f5e',
    emissiveColor: '#fb7185',
    cost: 0,
    unlocked: false,
    weeklyExclusive: true,
    unlockHint: 'Complete Weekly Bounty: Travel 5,000m Total',
  },
  {
    id: 'armor_aether_seraph',
    name: 'Aether Seraph',
    description: 'Radiant prismatic armor woven from pure sky lightning. Weekly Bounty exclusive.',
    primaryColor: '#042f2e',
    accentColor: '#2dd4bf',
    emissiveColor: '#99f6e4',
    cost: 0,
    unlocked: false,
    weeklyExclusive: true,
    unlockHint: 'Complete Weekly Bounty: Gather 450 Coins',
  },
];

export const SWORD_COSMETICS: SwordCosmetic[] = [
  {
    id: 'sword_astral',
    name: 'Astral Edge',
    description: 'A crystalline energy blade tuned to harmonic frequencies.',
    bladeColor: '#0284c7',
    glowColor: '#38bdf8',
    trailColor: '#7dd3fc',
    damageMultiplier: 1.0,
    cost: 0,
    unlocked: true,
  },
  {
    id: 'sword_plasma',
    name: 'Plasma Saber',
    description: 'Superheated ionized gas blade that slices through solid stone.',
    bladeColor: '#9333ea',
    glowColor: '#c084fc',
    trailColor: '#e879f9',
    damageMultiplier: 1.25,
    cost: 200,
    unlocked: false,
  },
  {
    id: 'sword_sunfire',
    name: 'Sunfire Claymore',
    description: 'Pulsing with incandescent solar fire, devastating in combat.',
    bladeColor: '#d97706',
    glowColor: '#fbbf24',
    trailColor: '#fef08a',
    damageMultiplier: 1.5,
    cost: 450,
    unlocked: false,
  },
];

export const UPGRADES: UpgradeItem[] = [
  {
    id: 'upgrade_health',
    name: 'Max Hull Integrity',
    description: 'Increases maximum warrior health by +25 HP per rank.',
    level: 1,
    maxLevel: 5,
    baseCost: 50,
    costMultiplier: 1.8,
  },
  {
    id: 'upgrade_energy',
    name: 'Rift Capacitor',
    description: 'Accelerates Rift Dash energy recharge rate by +25% per rank.',
    level: 1,
    maxLevel: 5,
    baseCost: 60,
    costMultiplier: 1.9,
  },
  {
    id: 'upgrade_magnet',
    name: 'Crystal Magnet',
    description: 'Extends Magnet Power-Up duration (+2.5s) and magnetic pull radius when active.',
    level: 1,
    maxLevel: 5,
    baseCost: 75,
    costMultiplier: 2.0,
  },
];

export const VANITY_AURAS: VanityAuraOption[] = [
  {
    id: 'aura_sky_spark',
    name: 'Skyward Halo',
    color: '#38bdf8',
    requiredStreak: 3,
    badgeName: '3-Day Sky Scout',
  },
  {
    id: 'aura_solar_pulse',
    name: 'Solar Flare Ring',
    color: '#fbbf24',
    requiredStreak: 5,
    badgeName: '5-Day Horizon Keeper',
  },
  {
    id: 'aura_void_prism',
    name: 'Nebula Amethyst Aura',
    color: '#e879f9',
    requiredStreak: 7,
    badgeName: '7-Day Rift Champion',
  },
  {
    id: 'aura_emerald_storm',
    name: 'Tempest Sovereign Aura',
    color: '#34d399',
    requiredStreak: 14,
    badgeName: '14-Day Eternal Legend',
  },
];
