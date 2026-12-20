/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { WorldThemeId } from '../types/game';

const WORLD_THEME_STORAGE_KEY = 'rift_runner_3d_world_theme_v1';

export interface WorldThemePreset {
  id: WorldThemeId;
  name: string;
  subtitle: string;
  skyTopHex: number;
  skyHorizonHex: number;
  skyBottomHex: number;
  fogHex: number;
  sunHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  deckColorHex: number;
  curbColorHex: number;
  curbEmissiveHex: number;
  laneColorHex: number;
  spireColorHex: number;
  spireEmissiveHex: number;
  starOpacity: number;
  previewGradient: string;
  accentHex: string;
}

export const WORLD_THEME_PRESETS: WorldThemePreset[] = [
  {
    id: 'default',
    name: 'Stage Native',
    subtitle: 'Original dynamic sky & stage materials',
    skyTopHex: 0x0f172a,
    skyHorizonHex: 0x0284c7,
    skyBottomHex: 0x090d16,
    fogHex: 0x0369a1,
    sunHex: 0xfef08a,
    hemiSkyHex: 0xe0f2fe,
    hemiGroundHex: 0x0369a1,
    deckColorHex: 0xffffff,
    curbColorHex: 0x38bdf8,
    curbEmissiveHex: 0x0284c7,
    laneColorHex: 0x22d3ee,
    spireColorHex: 0x1e293b,
    spireEmissiveHex: 0x0ea5e9,
    starOpacity: 0.25,
    previewGradient: 'linear-gradient(135deg, #0284c7 0%, #0f172a 55%, #38bdf8 100%)',
    accentHex: '#38bdf8',
  },
  {
    id: 'cyber_city',
    name: 'Cyber City',
    subtitle: 'Neon skyline spires, obsidian deck & magenta rails',
    skyTopHex: 0x07041c,
    skyHorizonHex: 0x701a75,
    skyBottomHex: 0x020617,
    fogHex: 0x4c1d95,
    sunHex: 0x22d3ee,
    hemiSkyHex: 0xf0abfc,
    hemiGroundHex: 0x1e1b4b,
    deckColorHex: 0x94a3b8,
    curbColorHex: 0x22d3ee,
    curbEmissiveHex: 0xd946ef,
    laneColorHex: 0xf0abfc,
    spireColorHex: 0x0f172a,
    spireEmissiveHex: 0x22d3ee,
    starOpacity: 0.72,
    previewGradient: 'linear-gradient(135deg, #090624 0%, #a21caf 58%, #22d3ee 100%)',
    accentHex: '#e879f9',
  },
  {
    id: 'crystal_glacier',
    name: 'Crystal Glacier',
    subtitle: 'Frosted arctic horizon, ice deck & sapphire shards',
    skyTopHex: 0x0c4a6e,
    skyHorizonHex: 0x7dd3fc,
    skyBottomHex: 0xe0f2fe,
    fogHex: 0x7dd3fc,
    sunHex: 0xffffff,
    hemiSkyHex: 0xf0f9ff,
    hemiGroundHex: 0x0284c7,
    deckColorHex: 0xe2e8f0,
    curbColorHex: 0x7dd3fc,
    curbEmissiveHex: 0x0ea5e9,
    laneColorHex: 0xe0f2fe,
    spireColorHex: 0xbfe7ff,
    spireEmissiveHex: 0x38bdf8,
    starOpacity: 0.08,
    previewGradient: 'linear-gradient(135deg, #0284c7 0%, #bae6fd 65%, #f0f9ff 100%)',
    accentHex: '#7dd3fc',
  },
  {
    id: 'solar_mirage',
    name: 'Solar Mirage',
    subtitle: 'Golden canyon dusk, basalt road & ember trim',
    skyTopHex: 0x451a03,
    skyHorizonHex: 0xf97316,
    skyBottomHex: 0x1c1917,
    fogHex: 0xc2410c,
    sunHex: 0xfef08a,
    hemiSkyHex: 0xfed7aa,
    hemiGroundHex: 0x7c2d12,
    deckColorHex: 0xd6d3d1,
    curbColorHex: 0xfbbf24,
    curbEmissiveHex: 0xea580c,
    laneColorHex: 0xfde047,
    spireColorHex: 0x44403c,
    spireEmissiveHex: 0xf59e0b,
    starOpacity: 0.18,
    previewGradient: 'linear-gradient(135deg, #451a03 0%, #ea580c 55%, #fde047 100%)',
    accentHex: '#fbbf24',
  },
  {
    id: 'neon_void',
    name: 'Aurora Void',
    subtitle: 'Emerald aurora sky, carbon track & jade monoliths',
    skyTopHex: 0x020617,
    skyHorizonHex: 0x059669,
    skyBottomHex: 0x022c22,
    fogHex: 0x064e3b,
    sunHex: 0x6ee7b7,
    hemiSkyHex: 0xa7f3d0,
    hemiGroundHex: 0x064e3b,
    deckColorHex: 0x9ca3af,
    curbColorHex: 0x34d399,
    curbEmissiveHex: 0x059669,
    laneColorHex: 0x5eead4,
    spireColorHex: 0x064e3b,
    spireEmissiveHex: 0x10b981,
    starOpacity: 0.85,
    previewGradient: 'linear-gradient(135deg, #020617 0%, #065f46 58%, #34d399 100%)',
    accentHex: '#34d399',
  },
];

export function getWorldThemePreset(themeId: WorldThemeId): WorldThemePreset {
  return WORLD_THEME_PRESETS.find((t) => t.id === themeId) || WORLD_THEME_PRESETS[0];
}

export function loadSelectedWorldTheme(): WorldThemeId {
  try {
    const raw = localStorage.getItem(WORLD_THEME_STORAGE_KEY);
    if (
      raw === 'default' ||
      raw === 'cyber_city' ||
      raw === 'crystal_glacier' ||
      raw === 'solar_mirage' ||
      raw === 'neon_void'
    ) {
      return raw;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

export function saveSelectedWorldTheme(themeId: WorldThemeId): void {
  try {
    localStorage.setItem(WORLD_THEME_STORAGE_KEY, themeId);
  } catch (err) {
    console.warn('Failed to save world theme:', err);
  }
}
