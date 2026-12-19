/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AudioEqualizerPreset,
  AudioEqualizerSettings,
  CustomHudLayout,
  DailyChallengesState,
  DifficultyMode,
  HeroMasteryModifiers,
  HeroMasterySnapshot,
  LevelProgress,
  NotificationReminderSettings,
  ParticleLodLevel,
  PlayerStats,
  PreRunBoosterId,
  RunJitterRecord,
  RunPerformanceSample,
  SkillAcademyStats,
  TouchButtonTransform,
  UserSettings,
} from '../types/game';
import { HERO_CHARACTERS, TOTAL_CAMPAIGN_LEVELS } from './levels';
import { syncDailyStateWithToday } from './dailyChallenges';

export const PRE_RUN_BOOSTERS: Array<{
  id: PreRunBoosterId;
  label: string;
  shortDesc: string;
  costCoins: number;
}> = [
  { id: 'shield', label: 'Aegis Shield', shortDesc: '1-Hit Armor', costCoins: 40 },
  { id: 'magnet', label: 'Coin Magnet', shortDesc: '12s Pull', costCoins: 50 },
  { id: 'multiplier', label: '2x Score', shortDesc: '12s Surge', costCoins: 65 },
];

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
  highestUnlockedLevel: number;
  levelProgress: LevelProgress[];
  dailyChallenges: DailyChallengesState;
  endlessHighScore: number;
  endlessBestDistance: number;
  bossRushHighScore?: number;
  bossRushBestCount?: number;
  totalRuns: number;
  totalCrystalsCollected: number;
  adsWatched: number;
  lastFreeSpinDateKey: string;
  bonusSpinsAvailable: number;
  multiplierTokens?: number;
  recentPerformance?: RunPerformanceSample[];
  jitterHistory?: RunJitterRecord[];
  tutorialCompleted?: boolean;
  lastPassiveClaimAt?: number;
  boosterInventory?: Record<PreRunBoosterId, number>;
  academyStats?: SkillAcademyStats;
  heroMasteryXp?: Record<string, number>;
}

export const DEFAULT_AUDIO_EQUALIZER: AudioEqualizerSettings = {
  preset: 'balanced',
  bassDb: 0,
  lowMidDb: 0,
  highMidDb: 0,
  trebleDb: 0,
  reverbDepth: 0.25,
};

export const DEFAULT_CUSTOM_HUD_LAYOUT: CustomHudLayout = {
  enabled: false,
  opacity: 0.95,
  jump: { xPct: 90, yPct: 68, scale: 1.0, opacity: 0.95 },
  dash: { xPct: 90, yPct: 84, scale: 1.05, opacity: 0.95 },
  slash: { xPct: 79, yPct: 84, scale: 1.0, opacity: 0.95 },
};

export const DEFAULT_REMINDER_SETTINGS: NotificationReminderSettings = {
  enabled: false,
  reminderHour: 20,
  leadHoursBeforeReset: 4,
  lastNotifiedDateKey: '',
};

const DEFAULT_SETTINGS: UserSettings = {
  difficulty: 'medium',
  graphicsQuality: 'high',
  particleLod: 'auto',
  bgmVolume: 0.45,
  sfxVolume: 0.8,
  isMuted: false,
  coinSfxEnabled: true,
  jumpSfxEnabled: true,
  spatial8dAudio: true,
  vibrationEnabled: true,
  hapticIntensity: 'medium',
  screenShakeIntensity: 'medium',
  joystickSensitivity: 1.0,
  invertTouchControls: false,
  cameraFOV: 65,
  showFPS: true,
  hudButtonsPosition: 'right',
  hudButtonsElevation: 'standard',
  hudMinimapPosition: 'top-right',
  customHudLayout: {
    enabled: DEFAULT_CUSTOM_HUD_LAYOUT.enabled,
    opacity: DEFAULT_CUSTOM_HUD_LAYOUT.opacity,
    jump: { ...DEFAULT_CUSTOM_HUD_LAYOUT.jump },
    dash: { ...DEFAULT_CUSTOM_HUD_LAYOUT.dash },
    slash: { ...DEFAULT_CUSTOM_HUD_LAYOUT.slash },
  },
  audioEqualizer: { ...DEFAULT_AUDIO_EQUALIZER },
  reminders: { ...DEFAULT_REMINDER_SETTINGS },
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
    highestUnlockedLevel: 1,
    levelProgress: [],
    dailyChallenges: syncDailyStateWithToday(),
    endlessHighScore: 0,
    endlessBestDistance: 0,
    bossRushHighScore: 0,
    bossRushBestCount: 0,
    totalRuns: 0,
    totalCrystalsCollected: 0,
    adsWatched: 0,
    lastFreeSpinDateKey: '',
    bonusSpinsAvailable: 0,
    multiplierTokens: 1,
    recentPerformance: [],
    jitterHistory: [],
    tutorialCompleted: false,
    lastPassiveClaimAt: Date.now() - 10 * 60 * 1000,
    boosterInventory: {
      shield: 0,
      magnet: 0,
      multiplier: 0,
    },
    academyStats: {
      bestReactionMs: null,
      reactionSessionsCompleted: 0,
      decoderBestStreak: 0,
      decoderCorrectTotal: 0,
      rhythmBestScore: 0,
      drillsCompleted: 0,
    },
    heroMasteryXp: {
      hero_kael: 0,
      hero_nyx: 0,
      hero_valkyrie: 0,
      hero_titan: 0,
    },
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

export function normalizeGameSaveData(parsedInput: unknown): GameSaveData {
  const defaults = createDefaultSaveData();
  if (!parsedInput || typeof parsedInput !== 'object') return defaults;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const parsed = parsedInput as any;

    const rawProgress = Array.isArray(parsed.levelProgress) ? parsed.levelProgress : [];
    const progressById = new Map<number, LevelProgress>();
    let migratedMaxUnlocked = 1;

    for (const item of rawProgress) {
      if (!item || typeof item !== 'object') continue;
      const found = item as Partial<LevelProgress>;
      const levelId = Math.round(finiteNum(found.levelId, 0, 0, TOTAL_CAMPAIGN_LEVELS));
      if (levelId < 1 || levelId > TOTAL_CAMPAIGN_LEVELS) continue;

      const completed = Boolean(found.completed);
      const unlocked = Boolean(found.unlocked) || completed || levelId === 1;
      const highScore = finiteNum(found.highScore, 0, 0, 100_000_000);
      const bestTime = finiteNum(found.bestTime, 999, 1, 9999);
      const crystalsCollected = finiteNum(found.crystalsCollected, 0, 0, 100_000);
      const stars = finiteNum(found.stars, 0, 0, 3);

      if (unlocked) {
        migratedMaxUnlocked = Math.max(migratedMaxUnlocked, levelId);
      }
      if (completed) {
        migratedMaxUnlocked = Math.max(
          migratedMaxUnlocked,
          Math.min(TOTAL_CAMPAIGN_LEVELS, levelId + 1)
        );
      }

      const bestSplitTimes = Array.isArray(found.bestSplitTimes)
        ? found.bestSplitTimes
            .slice(0, 4)
            .map((t) => finiteNum(t, 999, 0.5, 9999))
        : undefined;

      // Sparse retention: keep played/completed levels so 1,050 levels never bloat storage
      if (completed || highScore > 0 || stars > 0 || crystalsCollected > 0) {
        progressById.set(levelId, {
          levelId,
          unlocked: true,
          completed,
          highScore,
          bestTime,
          crystalsCollected,
          stars,
          bestSplitTimes: bestSplitTimes && bestSplitTimes.length > 0 ? bestSplitTimes : undefined,
        });
      }
    }

    const safeHighestUnlocked = Math.round(
      finiteNum(
        parsed.highestUnlockedLevel,
        migratedMaxUnlocked,
        1,
        TOTAL_CAMPAIGN_LEVELS
      )
    );
    const finalHighestUnlocked = Math.max(safeHighestUnlocked, migratedMaxUnlocked);
    const safeProgress = Array.from(progressById.values()).sort((a, b) => a.levelId - b.levelId);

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
      highestUnlockedLevel: finalHighestUnlocked,
      levelProgress: safeProgress,
      dailyChallenges: syncDailyStateWithToday(parsed.dailyChallenges),
      endlessHighScore: Math.round(finiteNum(parsed.endlessHighScore, 0, 0, 100_000_000)),
      endlessBestDistance: Math.round(finiteNum(parsed.endlessBestDistance, 0, 0, 100_000_000)),
      bossRushHighScore: Math.round(finiteNum(parsed.bossRushHighScore, 0, 0, 100_000_000)),
      bossRushBestCount: Math.round(finiteNum(parsed.bossRushBestCount, 0, 0, 10_000)),
      totalRuns: Math.round(finiteNum(parsed.totalRuns, 0, 0, 10_000_000)),
      totalCrystalsCollected: Math.round(finiteNum(parsed.totalCrystalsCollected, 0, 0, 10_000_000)),
      adsWatched: Math.round(finiteNum(parsed.adsWatched, 0, 0, 10_000_000)),
      lastFreeSpinDateKey: typeof parsed.lastFreeSpinDateKey === 'string' ? parsed.lastFreeSpinDateKey : '',
      bonusSpinsAvailable: Math.round(finiteNum(parsed.bonusSpinsAvailable, 0, 0, 9999)),
      multiplierTokens: Math.round(finiteNum(parsed.multiplierTokens, defaults.multiplierTokens ?? 1, 0, 999)),
      recentPerformance: Array.isArray(parsed.recentPerformance) ? parsed.recentPerformance.slice(-3) : [],
      jitterHistory: Array.isArray(parsed.jitterHistory) ? parsed.jitterHistory.slice(0, 12) : [],
      tutorialCompleted: Boolean(parsed.tutorialCompleted),
      lastPassiveClaimAt:
        typeof parsed.lastPassiveClaimAt === 'number' && Number.isFinite(parsed.lastPassiveClaimAt)
          ? parsed.lastPassiveClaimAt
          : defaults.lastPassiveClaimAt,
      boosterInventory: {
        shield: Math.round(
          finiteNum(parsed.boosterInventory?.shield, 0, 0, 999)
        ),
        magnet: Math.round(
          finiteNum(parsed.boosterInventory?.magnet, 0, 0, 999)
        ),
        multiplier: Math.round(
          finiteNum(parsed.boosterInventory?.multiplier, 0, 0, 999)
        ),
      },
      academyStats: {
        bestReactionMs:
          typeof parsed.academyStats?.bestReactionMs === 'number' &&
          Number.isFinite(parsed.academyStats.bestReactionMs)
            ? Math.round(finiteNum(parsed.academyStats.bestReactionMs, 350, 90, 2000))
            : null,
        reactionSessionsCompleted: Math.round(
          finiteNum(parsed.academyStats?.reactionSessionsCompleted, 0, 0, 100_000)
        ),
        decoderBestStreak: Math.round(
          finiteNum(parsed.academyStats?.decoderBestStreak, 0, 0, 10_000)
        ),
        decoderCorrectTotal: Math.round(
          finiteNum(parsed.academyStats?.decoderCorrectTotal, 0, 0, 100_000)
        ),
        rhythmBestScore: Math.round(
          finiteNum(parsed.academyStats?.rhythmBestScore, 0, 0, 1_000_000)
        ),
        drillsCompleted: Math.round(
          finiteNum(parsed.academyStats?.drillsCompleted, 0, 0, 100_000)
        ),
      },
      heroMasteryXp: (() => {
        const out: Record<string, number> = {
          hero_kael: 0,
          hero_nyx: 0,
          hero_valkyrie: 0,
          hero_titan: 0,
        };
        if (parsed.heroMasteryXp && typeof parsed.heroMasteryXp === 'object') {
          for (const [k, v] of Object.entries(parsed.heroMasteryXp)) {
            if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v)) {
              out[k] = Math.max(0, Math.min(1_000_000, Math.round(v)));
            }
          }
        }
        return out;
      })(),
    };
    return merged;
}

export function loadGameSave(): GameSaveData {
  const defaults = createDefaultSaveData();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return normalizeGameSaveData(JSON.parse(raw));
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

export function getLevelProgressEntry(
  progressList: LevelProgress[],
  highestUnlockedLevel: number,
  levelId: number
): LevelProgress {
  const existing = progressList.find((p) => p.levelId === levelId);
  const unlocked = levelId <= highestUnlockedLevel || Boolean(existing?.unlocked);
  if (existing) {
    return existing.unlocked === unlocked ? existing : { ...existing, unlocked };
  }
  return {
    levelId,
    unlocked,
    completed: false,
    highScore: 0,
    bestTime: 999,
    crystalsCollected: 0,
    stars: 0,
  };
}

export function getTotalStarsEarned(progressList: LevelProgress[]): number {
  return progressList.reduce((sum, entry) => sum + (entry.stars || 0), 0);
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SETTINGS;

    const difficulty: DifficultyMode =
      parsed.difficulty === 'easy' ||
      parsed.difficulty === 'medium' ||
      parsed.difficulty === 'hard' ||
      parsed.difficulty === 'extreme'
        ? parsed.difficulty
        : DEFAULT_SETTINGS.difficulty!;

    const quality =
      parsed.graphicsQuality === 'low' ||
      parsed.graphicsQuality === 'medium' ||
      parsed.graphicsQuality === 'high'
        ? parsed.graphicsQuality
        : DEFAULT_SETTINGS.graphicsQuality;

    const particleLod: ParticleLodLevel =
      parsed.particleLod === 'auto' ||
      parsed.particleLod === 'low' ||
      parsed.particleLod === 'medium' ||
      parsed.particleLod === 'high'
        ? parsed.particleLod
        : 'auto';

    const hapticIntensity =
      parsed.hapticIntensity === 'low' ||
      parsed.hapticIntensity === 'medium' ||
      parsed.hapticIntensity === 'high'
        ? parsed.hapticIntensity
        : DEFAULT_SETTINGS.hapticIntensity;

    const screenShakeIntensity =
      parsed.screenShakeIntensity === 'off' ||
      parsed.screenShakeIntensity === 'low' ||
      parsed.screenShakeIntensity === 'medium' ||
      parsed.screenShakeIntensity === 'high' ||
      parsed.screenShakeIntensity === 'cinematic'
        ? parsed.screenShakeIntensity
        : DEFAULT_SETTINGS.screenShakeIntensity;

    const hudButtonsPosition =
      parsed.hudButtonsPosition === 'right' ||
      parsed.hudButtonsPosition === 'left' ||
      parsed.hudButtonsPosition === 'split'
        ? parsed.hudButtonsPosition
        : DEFAULT_SETTINGS.hudButtonsPosition;

    const hudButtonsElevation =
      parsed.hudButtonsElevation === 'standard' || parsed.hudButtonsElevation === 'raised'
        ? parsed.hudButtonsElevation
        : DEFAULT_SETTINGS.hudButtonsElevation;

    const hudMinimapPosition =
      parsed.hudMinimapPosition === 'top-right' ||
      parsed.hudMinimapPosition === 'top-left' ||
      parsed.hudMinimapPosition === 'bottom-left' ||
      parsed.hudMinimapPosition === 'hidden'
        ? parsed.hudMinimapPosition
        : DEFAULT_SETTINGS.hudMinimapPosition;

    const rawEq =
      parsed.audioEqualizer && typeof parsed.audioEqualizer === 'object'
        ? (parsed.audioEqualizer as Partial<AudioEqualizerSettings>)
        : {};
    const validPresets: AudioEqualizerPreset[] = [
      'balanced',
      'bass_boost',
      'crystal_highs',
      'crystal_treble',
      'immersive_8d',
      'arcade_punch',
      'custom',
    ];
    const eqPreset: AudioEqualizerPreset =
      typeof rawEq.preset === 'string' && validPresets.includes(rawEq.preset as AudioEqualizerPreset)
        ? (rawEq.preset as AudioEqualizerPreset)
        : DEFAULT_AUDIO_EQUALIZER.preset;

    const audioEqualizer: AudioEqualizerSettings = {
      preset: eqPreset,
      bassDb: finiteNum(rawEq.bassDb, DEFAULT_AUDIO_EQUALIZER.bassDb, -12, 12),
      lowMidDb: finiteNum(rawEq.lowMidDb, DEFAULT_AUDIO_EQUALIZER.lowMidDb, -12, 12),
      highMidDb: finiteNum(rawEq.highMidDb, DEFAULT_AUDIO_EQUALIZER.highMidDb, -12, 12),
      trebleDb: finiteNum(rawEq.trebleDb, DEFAULT_AUDIO_EQUALIZER.trebleDb, -12, 12),
      reverbDepth: finiteNum(rawEq.reverbDepth, DEFAULT_AUDIO_EQUALIZER.reverbDepth, 0, 1),
    };

    const rawHud =
      parsed.customHudLayout && typeof parsed.customHudLayout === 'object'
        ? (parsed.customHudLayout as Partial<CustomHudLayout>)
        : {};

    const hudFallbackOpacity =
      Math.round(finiteNum(rawHud.opacity, DEFAULT_CUSTOM_HUD_LAYOUT.opacity, 0.35, 1.0) * 100) /
      100;

    const sanitizeBtnTransform = (
      rawBtn: unknown,
      fallback: TouchButtonTransform
    ): TouchButtonTransform => {
      const obj =
        rawBtn && typeof rawBtn === 'object'
          ? (rawBtn as Partial<TouchButtonTransform>)
          : {};
      return {
        xPct: Math.round(finiteNum(obj.xPct, fallback.xPct, 8, 92) * 10) / 10,
        yPct: Math.round(finiteNum(obj.yPct, fallback.yPct, 18, 92) * 10) / 10,
        scale: Math.round(finiteNum(obj.scale, fallback.scale, 0.75, 1.45) * 100) / 100,
        opacity:
          Math.round(finiteNum(obj.opacity, hudFallbackOpacity, 0.35, 1.0) * 100) / 100,
      };
    };

    const customHudLayout: CustomHudLayout = {
      enabled: Boolean(rawHud.enabled),
      opacity: hudFallbackOpacity,
      jump: sanitizeBtnTransform(rawHud.jump, DEFAULT_CUSTOM_HUD_LAYOUT.jump),
      dash: sanitizeBtnTransform(rawHud.dash, DEFAULT_CUSTOM_HUD_LAYOUT.dash),
      slash: sanitizeBtnTransform(rawHud.slash, DEFAULT_CUSTOM_HUD_LAYOUT.slash),
    };

    const rawReminders =
      parsed.reminders && typeof parsed.reminders === 'object'
        ? (parsed.reminders as Partial<NotificationReminderSettings>)
        : {};
    const reminders: NotificationReminderSettings = {
      enabled: Boolean(rawReminders.enabled),
      reminderHour: Math.round(finiteNum(rawReminders.reminderHour, DEFAULT_REMINDER_SETTINGS.reminderHour, 0, 23)),
      leadHoursBeforeReset: Math.round(
        finiteNum(rawReminders.leadHoursBeforeReset, DEFAULT_REMINDER_SETTINGS.leadHoursBeforeReset, 1, 12)
      ),
      lastNotifiedDateKey:
        typeof rawReminders.lastNotifiedDateKey === 'string'
          ? rawReminders.lastNotifiedDateKey
          : '',
    };

    return {
      difficulty,
      graphicsQuality: quality,
      particleLod,
      bgmVolume: finiteNum(parsed.bgmVolume, DEFAULT_SETTINGS.bgmVolume, 0, 1),
      sfxVolume: finiteNum(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume, 0, 1),
      isMuted: typeof parsed.isMuted === 'boolean' ? parsed.isMuted : DEFAULT_SETTINGS.isMuted,
      coinSfxEnabled:
        typeof parsed.coinSfxEnabled === 'boolean'
          ? parsed.coinSfxEnabled
          : DEFAULT_SETTINGS.coinSfxEnabled,
      jumpSfxEnabled:
        typeof parsed.jumpSfxEnabled === 'boolean'
          ? parsed.jumpSfxEnabled
          : DEFAULT_SETTINGS.jumpSfxEnabled,
      spatial8dAudio:
        typeof parsed.spatial8dAudio === 'boolean'
          ? parsed.spatial8dAudio
          : DEFAULT_SETTINGS.spatial8dAudio,
      vibrationEnabled:
        typeof parsed.vibrationEnabled === 'boolean'
          ? parsed.vibrationEnabled
          : DEFAULT_SETTINGS.vibrationEnabled,
      hapticIntensity,
      screenShakeIntensity,
      joystickSensitivity: finiteNum(parsed.joystickSensitivity, DEFAULT_SETTINGS.joystickSensitivity, 0.6, 1.8),
      invertTouchControls:
        typeof parsed.invertTouchControls === 'boolean'
          ? parsed.invertTouchControls
          : DEFAULT_SETTINGS.invertTouchControls,
      cameraFOV: finiteNum(parsed.cameraFOV, DEFAULT_SETTINGS.cameraFOV, 50, 90),
      showFPS: typeof parsed.showFPS === 'boolean' ? parsed.showFPS : DEFAULT_SETTINGS.showFPS,
      hudButtonsPosition,
      hudButtonsElevation,
      hudMinimapPosition,
      customHudLayout,
      audioEqualizer,
      reminders,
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

export function getHeroMasteryModifiers(
  heroId: string,
  level: number
): HeroMasteryModifiers {
  const mods: HeroMasteryModifiers = {
    level,
    maxHpBonus: 0,
    startShield: false,
    dashRegenBonusMult: 1,
    damageMult: 1,
    weakPointCritMult: 1,
    parryWindowBonus: 0,
    glideFuelMult: 1,
    magnetBonusRadius: 0,
    coinMult: 1,
    crystalMult: 1,
    grindEnergyRegenPerSec: 0,
    damageTakenMult: 1,
    dashSmashRefund: 0,
    bossPhaseHeal: 0,
  };

  if (heroId === 'hero_kael') {
    if (level >= 2) {
      mods.startShield = true;
      mods.dashRegenBonusMult *= 1.05;
    }
    if (level >= 3) mods.damageMult *= 1.15;
    if (level >= 4) mods.dashSmashRefund += 22;
    if (level >= 5) {
      mods.coinMult *= 1.2;
      mods.crystalMult *= 1.2;
      mods.bossPhaseHeal += 18;
    }
  } else if (heroId === 'hero_nyx') {
    if (level >= 2) mods.parryWindowBonus += 0.25;
    if (level >= 3) {
      mods.dashRegenBonusMult *= 1.15;
      mods.damageTakenMult *= 0.85;
    }
    if (level >= 4) mods.magnetBonusRadius += 2.5;
    if (level >= 5) {
      mods.weakPointCritMult *= 1.35;
      mods.coinMult *= 1.15;
    }
  } else if (heroId === 'hero_valkyrie') {
    if (level >= 2) mods.glideFuelMult *= 1.35;
    if (level >= 3) mods.grindEnergyRegenPerSec += 12;
    if (level >= 4) {
      mods.maxHpBonus += 20;
      mods.startShield = true;
    }
    if (level >= 5) {
      mods.crystalMult *= 1.25;
      mods.weakPointCritMult *= 1.2;
    }
  } else if (heroId === 'hero_titan') {
    if (level >= 2) {
      mods.damageMult *= 1.2;
      mods.weakPointCritMult *= 1.2;
    }
    if (level >= 3) {
      mods.maxHpBonus += 30;
      mods.damageTakenMult *= 0.75;
    }
    if (level >= 4) {
      mods.grindEnergyRegenPerSec += 12;
      mods.dashSmashRefund += 20;
    }
    if (level >= 5) {
      mods.weakPointCritMult *= 1.45;
      mods.coinMult *= 1.2;
    }
  }

  return mods;
}

export function getHeroMasterySnapshot(
  heroId: string,
  xpMap?: Record<string, number>
): HeroMasterySnapshot {
  const hero = HERO_CHARACTERS.find((h) => h.id === heroId) || HERO_CHARACTERS[0];
  const tiers = hero.masteryTiers || [];
  const xp = Math.max(0, Math.round(xpMap?.[hero.id] || 0));

  let level = 1;
  let currentTierXp = 0;
  for (const tier of tiers) {
    if (xp >= tier.xpRequired) {
      level = tier.level;
      currentTierXp = tier.xpRequired;
    }
  }

  const nextTier = tiers.find((t) => t.level === level + 1) || null;
  const nextLevelXp = nextTier ? nextTier.xpRequired : null;
  const progressPct =
    nextLevelXp !== null && nextLevelXp > currentTierXp
      ? Math.max(
          0,
          Math.min(100, Math.round(((xp - currentTierXp) / (nextLevelXp - currentTierXp)) * 100))
        )
      : 100;

  return {
    heroId: hero.id,
    level,
    xp,
    currentTierXp,
    nextLevelXp,
    progressPct,
    isMaxLevel: nextLevelXp === null,
    tiers,
    modifiers: getHeroMasteryModifiers(hero.id, level),
  };
}

export function calculateRunMasteryXp(stats: PlayerStats, reachedGoal: boolean): number {
  const distXp = Math.floor((stats.distance || 0) * 0.55);
  const scoreXp = Math.floor((stats.score || 0) / 140);
  const obstacleXp = (stats.obstaclesCleared || 0) * 4;
  const combatXp =
    (stats.bossesDefeated || 0) * 165 +
    (stats.weakPointsBroken || 0) * 45 +
    (stats.parriesLanded || 0) * 35;
  const finishBonus = reachedGoal ? 85 : 0;
  return Math.max(15, distXp + scoreXp + obstacleXp + combatXp + finishBonus);
}

