/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TrailCosmetic } from '../types/game';

export interface CustomNeonColors {
  enabled: boolean;
  heroAccentHex: string;
  heroGlowHex: string;
  trailColorHex: string;
}

export const NEON_STUDIO_SWATCHES = [
  { name: 'Astral Cyan', hex: '#22d3ee' },
  { name: 'Hyper Magenta', hex: '#e879f9' },
  { name: 'Solar Gold', hex: '#facc15' },
  { name: 'Emerald Flux', hex: '#34d399' },
  { name: 'Crimson Nova', hex: '#fb7185' },
  { name: 'Cobalt Pulse', hex: '#60a5fa' },
  { name: 'Volcanic Amber', hex: '#fb923c' },
  { name: 'Ice White', hex: '#f8fafc' },
];

const STORAGE_KEY = 'rift_runner_3d_neon_studio_v1';

export function getDefaultNeonColors(): CustomNeonColors {
  return {
    enabled: false,
    heroAccentHex: '#22d3ee',
    heroGlowHex: '#e879f9',
    trailColorHex: '#38bdf8',
  };
}

export function loadCustomNeonColors(): CustomNeonColors {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultNeonColors();
    const parsed = JSON.parse(raw) as Partial<CustomNeonColors>;
    const validHex = (val: unknown, fallback: string) =>
      typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
    return {
      enabled: Boolean(parsed.enabled),
      heroAccentHex: validHex(parsed.heroAccentHex, '#22d3ee'),
      heroGlowHex: validHex(parsed.heroGlowHex, '#e879f9'),
      trailColorHex: validHex(parsed.trailColorHex, '#38bdf8'),
    };
  } catch {
    return getDefaultNeonColors();
  }
}

export function saveCustomNeonColors(colors: CustomNeonColors): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // Ignore storage quota errors
  }
}

export function hexToNumber(hex: string, fallback = 0x22d3ee): number {
  const cleaned = hex.replace('#', '');
  const parsed = parseInt(cleaned, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function applyNeonOverrideToTrail(
  baseTrail: TrailCosmetic,
  neon: CustomNeonColors
): TrailCosmetic {
  if (!neon.enabled) return baseTrail;
  const primary = hexToNumber(neon.trailColorHex, 0x38bdf8);
  const secondary = hexToNumber(neon.heroGlowHex, 0xe879f9);
  return {
    ...baseTrail,
    colors: [primary, secondary, primary],
    ringColor: primary,
  };
}
