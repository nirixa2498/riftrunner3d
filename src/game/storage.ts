/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  DailyChallengesState,
  LevelProgress,
  RunJitterRecord,
  RunPerformanceSample,
  UserSettings,
} from '../types/game';
import { GAME_LEVELS } from './levels';
import { syncDailyStateWithToday } from './dailyChallenges';

const STORAGE_KEY = 'rift_runner_3d_save_v1';
const SETTINGS_KEY = 'rift_runner_3d_settings_v1';

export interface GameSaveData {
  version: number;
  coins: number;
  crystals: number;
  selectedHeroId: string;
  unlockedHeroes: string[];
  selectedTrailId: string;
  unlockedTrails: string[];
  selectedArmorId: string;
  selectedSwordId: string;
  unlockedArmors: string[];
  unlockedSwords: string[];
  upgrades: { [id: string]: number };
  levelProgress: LevelProgress[];
  dailyChallenges: DailyChallengesState;
  endlessHighScore: number;
  endlessBestDistance: number;
  totalRuns: number;
  totalCrystalsCollected: number;
  adsWatched: number;
  lastFreeSpinDateKey: string;
  bonusSpinsAvailable: number;
  recentPerformance?: RunPerformanceSample[];
  jitterHistory?: RunJitterRecord[];
  tutorialCompleted?: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  graphicsQuality: 'high',
  bgmVolume: 0.45,
  sfxVolume: 0.8,
  isMuted: false,
  spatial8dAudio: true,
  vibrationEnabled: true,
  hapticIntensity: 'medium',
  joystickSensitivity: 1.0,
  cameraFOV: 65,
  showFPS: true,
};

function createDefaultSaveData(): GameSaveData {
  return {
    version: 1,
    coins: 40,
    crystals: 15,
    selectedHeroId: 'hero_kael',
    unlockedHeroes: ['hero_kael'],
    selectedTrailId: 'trail_astral',
    unlockedTrails: ['trail_astral'],
    selectedArmorId: 'armor_azure',
    selectedSwordId: 'sword_astral',
    unlockedArmors: ['armor_azure'],
    unlockedSwords: ['sword_astral'],
    upgrades: {
      upgrade_health: 1,
      upgrade_energy: 1,
      upgrade_magnet: 1,
    },
    levelProgress: GAME_LEVELS.map((lvl) => ({
      levelId: lvl.id,
      unlocked: lvl.id === 1,
      completed: false,
      highScore: 0,
      bestTime: 999,
      crystalsCollected: 0,
      stars: 0,
    })),
    dailyChallenges: syncDailyStateWithToday(),
    endlessHighScore: 0,
    endlessBestDistance: 0,
    totalRuns: 0,
    totalCrystalsCollected: 0,
    adsWatched: 0,
    lastFreeSpinDateKey: '',
    bonusSpinsAvailable: 0,
    recentPerformance: [],
    jitterHistory: [],
    tutorialCompleted: false,
  };
}

export function appendJitterRecord(
  existing: RunJitterRecord[] | undefined,
  record: RunJitterRecord
): RunJitterRecord[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  list.unshift(record);
  return list.slice(0, 12);
}

/**
 * Computes an adaptive obstacle density multiplier [0.78 .. 1.28]
 * from average comboMultiplier and reaction times over the last 3 runs.
 */
export function computeAdaptiveDifficultyFactor(samples?: RunPerformanceSample[]): number {
  if (!samples || samples.length === 0) return 1.0;
  const recent = samples.slice(-3);
  const avgCombo =
    recent.reduce((sum, s) => sum + (Number.isFinite(s.comboMultiplier) ? s.comboMultiplier : 1), 0) /
    recent.length;
  const avgReaction =
    recent.reduce((sum, s) => sum + (Number.isFinite(s.avgReactionMs) ? s.avgReactionMs : 420), 0) /
    recent.length;

  // Higher combo -> player is thriving -> gently step up obstacle density
  const comboBoost = Math.max(-0.1, Math.min(0.18, (avgCombo - 1.8) * 0.08));
  // Faster reaction (<360ms) -> higher density; slower (>520ms) -> slightly gentler density
  const reactionAdjust = Math.max(-0.14, Math.min(0.12, (420 - avgReaction) / 950));

  return Number(Math.max(0.78, Math.min(1.28, 1.0 + comboBoost + reactionAdjust)).toFixed(2));
}

export function appendPerformanceSample(
  existing: RunPerformanceSample[] | undefined,
  sample: RunPerformanceSample
): RunPerformanceSample[] {
  const list = Array.isArray(existing) ? [...existing] : [];
  list.push(sample);
  return list.slice(-3);
}

function finiteNum(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

export function loadGameSave(): GameSaveData {
  const defaults = createDefaultSaveData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const rawProgress = Array.isArray(parsed.levelProgress) ? parsed.levelProgress : [];
    const safeProgress = defaults.levelProgress.map((defLvl) => {
      const found = rawProgress.find(
        (p: unknown) => p && typeof p === 'object' && (p as LevelProgress).levelId === defLvl.levelId
      ) as Partial<LevelProgress> | undefined;
      if (!found) return defLvl;
      return {
        levelId: defLvl.levelId,
        unlocked: typeof found.unlocked === 'boolean' ? found.unlocked : defLvl.unlocked,
        completed: typeof found.completed === 'boolean' ? found.completed : defLvl.completed,
        highScore: finiteNum(found.highScore, defLvl.highScore, 0, 100_000_000),
        bestTime: finiteNum(found.bestTime, defLvl.bestTime, 1, 9999),
        crystalsCollected: finiteNum(found.crystalsCollected, defLvl.crystalsCollected, 0, 100_000),
        stars: finiteNum(found.stars, defLvl.stars, 0, 3),
      };
    });

    // Migrate unlocks when campaign expands (e.g. Level 5 already completed -> unlock Level 6)
    for (let i = 0; i < safeProgress.length - 1; i++) {
      if (safeProgress[i].completed) {
        safeProgress[i + 1].unlocked = true;
      }
    }

    const safeUpgrades: { [id: string]: number } = { ...defaults.upgrades };
    if (parsed.upgrades && typeof parsed.upgrades === 'object') {
      for (const key of Object.keys(defaults.upgrades)) {
        safeUpgrades[key] = Math.round(finiteNum(parsed.upgrades[key], defaults.upgrades[key], 1, 5));
      }
    }

    const merged: GameSaveData = {
      ...defaults,
      ...parsed,
      coins: Math.round(finiteNum(parsed.coins, defaults.coins, 0, 100_000_000)),
      crystals: Math.round(finiteNum(parsed.crystals, defaults.crystals, 0, 100_000_000)),
      selectedHeroId:
        typeof parsed.selectedHeroId === 'string' && parsed.selectedHeroId
          ? parsed.selectedHeroId
          : defaults.selectedHeroId,
      unlockedHeroes:
        Array.isArray(parsed.unlockedHeroes) && parsed.unlockedHeroes.length > 0
          ? Array.from(
              new Set([
                'hero_kael',
                ...parsed.unlockedHeroes.filter((x: unknown): x is string => typeof x === 'string'),
              ])
            )
          : defaults.unlockedHeroes,
      selectedTrailId:
        typeof parsed.selectedTrailId === 'string' && parsed.selectedTrailId
          ? parsed.selectedTrailId
          : defaults.selectedTrailId,
      unlockedTrails:
        Array.isArray(parsed.unlockedTrails) && parsed.unlockedTrails.length > 0
          ? Array.from(
              new Set([
                'trail_astral',
                ...parsed.unlockedTrails.filter((x: unknown): x is string => typeof x === 'string'),
              ])
            )
          : defaults.unlockedTrails,
      selectedArmorId:
        typeof parsed.selectedArmorId === 'string' && parsed.selectedArmorId
          ? parsed.selectedArmorId
          : defaults.selectedArmorId,
      selectedSwordId:
        typeof parsed.selectedSwordId === 'string' && parsed.selectedSwordId
          ? parsed.selectedSwordId
          : defaults.selectedSwordId,
      unlockedArmors: Array.isArray(parsed.unlockedArmors) && parsed.unlockedArmors.length > 0
        ? parsed.unlockedArmors.filter((x: unknown): x is string => typeof x === 'string')
        : defaults.unlockedArmors,
      unlockedSwords: Array.isArray(parsed.unlockedSwords) && parsed.unlockedSwords.length > 0
        ? parsed.unlockedSwords.filter((x: unknown): x is string => typeof x === 'string')
        : defaults.unlockedSwords,
      upgrades: safeUpgrades,
      levelProgress: safeProgress,
      dailyChallenges: syncDailyStateWithToday(parsed.dailyChallenges),
      endlessHighScore: Math.round(finiteNum(parsed.endlessHighScore, 0, 0, 100_000_000)),
      endlessBestDistance: Math.round(finiteNum(parsed.endlessBestDistance, 0, 0, 100_000_000)),
      totalRuns: Math.round(finiteNum(parsed.totalRuns, 0, 0, 10_000_000)),
      totalCrystalsCollected: Math.round(finiteNum(parsed.totalCrystalsCollected, 0, 0, 10_000_000)),
      adsWatched: Math.round(finiteNum(parsed.adsWatched, 0, 0, 10_000_000)),
      lastFreeSpinDateKey: typeof parsed.lastFreeSpinDateKey === 'string' ? parsed.lastFreeSpinDateKey : '',
      bonusSpinsAvailable: Math.round(finiteNum(parsed.bonusSpinsAvailable, 0, 0, 9999)),
      recentPerformance: Array.isArray(parsed.recentPerformance) ? parsed.recentPerformance.slice(-3) : [],
      jitterHistory: Array.isArray(parsed.jitterHistory) ? parsed.jitterHistory.slice(0, 12) : [],
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
    };
    return merged;
  } catch (err) {
    console.warn('Failed to parse save data, falling back to default:', err);
    return defaults;
  }
}

export function saveGameSave(data: GameSaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to write save data to localStorage:', err);
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;

    const quality =
      parsed.graphicsQuality === 'low' ||
      parsed.graphicsQuality === 'medium' ||
      parsed.graphicsQuality === 'high'
        ? parsed.graphicsQuality
        : DEFAULT_SETTINGS.graphicsQuality;

    const hapticIntensity =
      parsed.hapticIntensity === 'low' ||
      parsed.hapticIntensity === 'medium' ||
      parsed.hapticIntensity === 'high'
        ? parsed.hapticIntensity
        : DEFAULT_SETTINGS.hapticIntensity;

    return {
      graphicsQuality: quality,
      bgmVolume: finiteNum(parsed.bgmVolume, DEFAULT_SETTINGS.bgmVolume, 0, 1),
      sfxVolume: finiteNum(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume, 0, 1),
      isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : DEFAULT_SETTINGS.isMuted,
      spatial8dAudio:
        typeof parsed.spatial8dAudio === 'boolean'
          ? parsed.spatial8dAudio
          : DEFAULT_SETTINGS.spatial8dAudio,
      vibrationEnabled:
        typeof parsed.vibrationEnabled === 'boolean'
          ? parsed.vibrationEnabled
          : DEFAULT_SETTINGS.vibrationEnabled,
      hapticIntensity,
      joystickSensitivity: finiteNum(parsed.joystickSensitivity, DEFAULT_SETTINGS.joystickSensitivity, 0.6, 1.8),
      cameraFOV: finiteNum(parsed.cameraFOV, DEFAULT_SETTINGS.cameraFOV, 50, 90),
      showFPS: typeof parsed.showFPS === 'boolean' ? parsed.showFPS : DEFAULT_SETTINGS.showFPS,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to write settings to localStorage:', err);
  }
}
