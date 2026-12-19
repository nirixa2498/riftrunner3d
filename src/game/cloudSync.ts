/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Timestamp,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { AchievementProgress, DailyChallenge, LevelProgress } from '../types/game';
import { GameSaveData, getTotalStarsEarned, normalizeGameSaveData } from './storage';

const CLOUD_META_STORAGE_KEY = 'rift_runner_3d_cloud_meta_v1';

export interface CloudSyncMeta {
  autoSyncEnabled: boolean;
  lastSyncedAtMs: number | null;
  lastSyncedDevice: string;
}

export interface CloudSaveSnapshot {
  saveData: GameSaveData;
  deviceName: string;
  updatedAtMs: number;
}

export interface SaveSummaryStats {
  coins: number;
  crystals: number;
  highestUnlockedLevel: number;
  starsEarned: number;
  totalRuns: number;
  loginStreak: number;
}

export function getSaveSummaryStats(save: GameSaveData): SaveSummaryStats {
  return {
    coins: save.coins,
    crystals: save.crystals,
    highestUnlockedLevel: save.highestUnlockedLevel || 1,
    starsEarned: getTotalStarsEarned(save.levelProgress || []),
    totalRuns: save.totalRuns || 0,
    loginStreak: save.dailyChallenges?.loginStreak || 1,
  };
}

export function loadCloudSyncMeta(): CloudSyncMeta {
  try {
    const raw = localStorage.getItem(CLOUD_META_STORAGE_KEY);
    if (!raw) {
      return { autoSyncEnabled: true, lastSyncedAtMs: null, lastSyncedDevice: '' };
    }
    const parsed = JSON.parse(raw) as Partial<CloudSyncMeta>;
    return {
      autoSyncEnabled: parsed.autoSyncEnabled !== false,
      lastSyncedAtMs:
        typeof parsed.lastSyncedAtMs === 'number' && Number.isFinite(parsed.lastSyncedAtMs)
          ? parsed.lastSyncedAtMs
          : null,
      lastSyncedDevice: typeof parsed.lastSyncedDevice === 'string' ? parsed.lastSyncedDevice : '',
    };
  } catch {
    return { autoSyncEnabled: true, lastSyncedAtMs: null, lastSyncedDevice: '' };
  }
}

export function saveCloudSyncMeta(meta: CloudSyncMeta): void {
  try {
    localStorage.setItem(CLOUD_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore localStorage quota errors
  }
}

export function detectDeviceLabel(): string {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'Web Browser';
  }
  const win = window as unknown as {
    AndroidAds?: unknown;
    AndroidBridge?: unknown;
    AndroidAdMob?: unknown;
  };
  const hasNativeBridge = Boolean(win.AndroidAds || win.AndroidBridge || win.AndroidAdMob);
  if (hasNativeBridge) return 'Android App';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android Mobile Web';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS Safari Web';
  if (/Mac/i.test(ua)) return 'macOS Desktop Web';
  if (/Windows/i.test(ua)) return 'Windows Desktop Web';
  if (/Linux/i.test(ua)) return 'Linux Desktop Web';
  return 'Web Browser';
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeId(id: string, fallback: string): string {
  const trimmed = (id || '').trim().slice(0, 64);
  return /^[a-zA-Z0-9_-]+$/.test(trimmed) ? trimmed : fallback;
}

function clampInt(val: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function buildCloudUpdateFields(saveData: GameSaveData, deviceName: string) {
  const safe = normalizeGameSaveData(saveData);
  const dailyClean = stripUndefinedDeep(safe.dailyChallenges);

  return {
    version: clampInt(safe.version, 1, 1, 10),
    deviceName: (deviceName || 'Web Browser').slice(0, 80),
    coins: clampInt(safe.coins, 0, 0, 100_000_000),
    crystals: clampInt(safe.crystals, 0, 0, 100_000_000),
    selectedHeroId: sanitizeId(safe.selectedHeroId, 'hero_kael'),
    unlockedHeroes: safe.unlockedHeroes.slice(0, 64).map((x) => sanitizeId(x, 'hero_kael')),
    selectedTrailId: sanitizeId(safe.selectedTrailId, 'trail_astral'),
    unlockedTrails: safe.unlockedTrails.slice(0, 64).map((x) => sanitizeId(x, 'trail_astral')),
    selectedArmorId: sanitizeId(safe.selectedArmorId, 'armor_azure'),
    selectedSwordId: sanitizeId(safe.selectedSwordId, 'sword_astral'),
    unlockedArmors: safe.unlockedArmors.slice(0, 64).map((x) => sanitizeId(x, 'armor_azure')),
    unlockedSwords: safe.unlockedSwords.slice(0, 64).map((x) => sanitizeId(x, 'sword_astral')),
    upgrades: stripUndefinedDeep(safe.upgrades),
    highestUnlockedLevel: clampInt(safe.highestUnlockedLevel, 1, 1, 2000),
    levelProgress: stripUndefinedDeep(safe.levelProgress).slice(0, 1100),
    dailyChallenges: dailyClean,
    endlessHighScore: clampInt(safe.endlessHighScore, 0, 0, 100_000_000),
    endlessBestDistance: clampInt(safe.endlessBestDistance, 0, 0, 100_000_000),
    bossRushHighScore: clampInt(safe.bossRushHighScore, 0, 0, 100_000_000),
    bossRushBestCount: clampInt(safe.bossRushBestCount, 0, 0, 10_000),
    totalRuns: clampInt(safe.totalRuns, 0, 0, 10_000_000),
    totalCrystalsCollected: clampInt(safe.totalCrystalsCollected, 0, 0, 10_000_000),
    adsWatched: clampInt(safe.adsWatched, 0, 0, 10_000_000),
    lastFreeSpinDateKey: (safe.lastFreeSpinDateKey || '').slice(0, 24),
    bonusSpinsAvailable: clampInt(safe.bonusSpinsAvailable, 0, 0, 9999),
    multiplierTokens: clampInt(safe.multiplierTokens, 1, 0, 999),
    recentPerformance: stripUndefinedDeep(safe.recentPerformance || []).slice(0, 10),
    jitterHistory: stripUndefinedDeep(safe.jitterHistory || []).slice(0, 20),
    tutorialCompleted: Boolean(safe.tutorialCompleted),
    lastPassiveClaimAt:
      typeof safe.lastPassiveClaimAt === 'number' && Number.isFinite(safe.lastPassiveClaimAt)
        ? Math.max(0, safe.lastPassiveClaimAt)
        : Date.now(),
    boosterInventory: stripUndefinedDeep(
      safe.boosterInventory || { shield: 0, magnet: 0, multiplier: 0 }
    ),
    academyStats: stripUndefinedDeep(
      safe.academyStats || {
        bestReactionMs: null,
        reactionSessionsCompleted: 0,
        decoderBestStreak: 0,
        decoderCorrectTotal: 0,
        rhythmBestScore: 0,
        drillsCompleted: 0,
      }
    ),
    heroMasteryXp: stripUndefinedDeep(safe.heroMasteryXp || { hero_kael: 0 }),
  };
}

export async function signInWithGoogleForCloud(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || 'Sky Runner').slice(0, 80);
  const email = (user.email || '').slice(0, 160);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  const existingData = snap.data();
  if (existingData.displayName !== displayName || existingData.email !== email) {
    try {
      await updateDoc(userRef, {
        displayName,
        email,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function fetchCloudSave(uid: string): Promise<CloudSaveSnapshot | null> {
  const path = `users/${uid}/cloudSaves/primary`;
  const saveRef = doc(db, 'users', uid, 'cloudSaves', 'primary');

  let snap;
  try {
    snap = await getDoc(saveRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    return null;
  }

  const raw = snap.data() as Record<string, unknown>;
  const updatedAtField = raw.updatedAt;
  let updatedAtMs = Date.now();
  if (updatedAtField instanceof Timestamp) {
    updatedAtMs = updatedAtField.toMillis();
  } else if (
    updatedAtField &&
    typeof (updatedAtField as { toMillis?: () => number }).toMillis === 'function'
  ) {
    updatedAtMs = (updatedAtField as { toMillis: () => number }).toMillis();
  }

  return {
    saveData: normalizeGameSaveData(raw),
    deviceName: typeof raw.deviceName === 'string' ? raw.deviceName : 'Cloud Device',
    updatedAtMs,
  };
}

export async function uploadCloudSave(
  user: User,
  saveData: GameSaveData
): Promise<CloudSaveSnapshot> {
  await ensureUserProfile(user);

  const path = `users/${user.uid}/cloudSaves/primary`;
  const saveRef = doc(db, 'users', user.uid, 'cloudSaves', 'primary');
  const deviceName = detectDeviceLabel();
  const payloadFields = buildCloudUpdateFields(saveData, deviceName);

  let existingSnap;
  try {
    existingSnap = await getDoc(saveRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(saveRef, {
        ownerId: user.uid,
        ...payloadFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(saveRef, {
        ...payloadFields,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    saveData: normalizeGameSaveData(saveData),
    deviceName,
    updatedAtMs: Date.now(),
  };
}

function mergeChallenges(a: DailyChallenge[], b: DailyChallenge[]): DailyChallenge[] {
  const byId = new Map<string, DailyChallenge>();
  for (const ch of a) {
    byId.set(ch.id, ch);
  }
  for (const ch of b) {
    const prev = byId.get(ch.id);
    if (!prev) {
      byId.set(ch.id, ch);
    } else {
      byId.set(ch.id, {
        ...prev,
        progress: Math.max(prev.progress, ch.progress),
        claimed: prev.claimed || ch.claimed,
      });
    }
  }
  return Array.from(byId.values());
}

function mergeAchievements(
  a: AchievementProgress[] = [],
  b: AchievementProgress[] = []
): AchievementProgress[] {
  const byId = new Map<string, AchievementProgress>();
  for (const item of a) byId.set(item.id, item);
  for (const item of b) {
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
    } else {
      byId.set(item.id, {
        id: prev.id,
        progress: Math.max(prev.progress, item.progress),
        claimedTiers: Array.from(new Set([...prev.claimedTiers, ...item.claimedTiers])).sort(
          (x, y) => x - y
        ),
      });
    }
  }
  return Array.from(byId.values());
}

export function mergeSavesSmart(local: GameSaveData, cloud: GameSaveData): GameSaveData {
  const progressMap = new Map<number, LevelProgress>();
  for (const entry of [...(cloud.levelProgress || []), ...(local.levelProgress || [])]) {
    const prev = progressMap.get(entry.levelId);
    if (!prev) {
      progressMap.set(entry.levelId, entry);
    } else {
      const mergedSplits =
        prev.bestSplitTimes && entry.bestSplitTimes
          ? prev.bestSplitTimes.map((t, idx) =>
              entry.bestSplitTimes?.[idx] !== undefined
                ? Math.min(t, entry.bestSplitTimes[idx])
                : t
            )
          : prev.bestSplitTimes || entry.bestSplitTimes;
      progressMap.set(entry.levelId, {
        levelId: entry.levelId,
        unlocked: prev.unlocked || entry.unlocked,
        completed: prev.completed || entry.completed,
        highScore: Math.max(prev.highScore, entry.highScore),
        bestTime: Math.min(prev.bestTime, entry.bestTime),
        crystalsCollected: Math.max(prev.crystalsCollected, entry.crystalsCollected),
        stars: Math.max(prev.stars, entry.stars),
        bestSplitTimes: mergedSplits,
      });
    }
  }

  const mergedUpgrades: { [id: string]: number } = { ...cloud.upgrades };
  for (const [k, v] of Object.entries(local.upgrades || {})) {
    mergedUpgrades[k] = Math.max(mergedUpgrades[k] || 1, v);
  }

  const sameDate =
    local.dailyChallenges.currentDateKey === cloud.dailyChallenges.currentDateKey;
  const localNewerDate =
    local.dailyChallenges.currentDateKey >= cloud.dailyChallenges.currentDateKey;
  const primaryDaily = localNewerDate ? local.dailyChallenges : cloud.dailyChallenges;
  const secondaryDaily = localNewerDate ? cloud.dailyChallenges : local.dailyChallenges;

  const mergedDaily = {
    ...primaryDaily,
    loginStreak: Math.max(
      local.dailyChallenges.loginStreak || 1,
      cloud.dailyChallenges.loginStreak || 1
    ),
    dailyBonusClaimed: sameDate
      ? local.dailyChallenges.dailyBonusClaimed || cloud.dailyChallenges.dailyBonusClaimed
      : primaryDaily.dailyBonusClaimed,
    loginDates: Array.from(
      new Set([
        ...(local.dailyChallenges.loginDates || []),
        ...(cloud.dailyChallenges.loginDates || []),
      ])
    ).slice(-90),
    challenges: sameDate
      ? mergeChallenges(primaryDaily.challenges, secondaryDaily.challenges)
      : primaryDaily.challenges,
    miniMissions: sameDate
      ? mergeChallenges(primaryDaily.miniMissions || [], secondaryDaily.miniMissions || [])
      : primaryDaily.miniMissions,
    unlockedBadges: Array.from(
      new Set([
        ...(local.dailyChallenges.unlockedBadges || []),
        ...(cloud.dailyChallenges.unlockedBadges || []),
      ])
    ),
    unlockedAuras: Array.from(
      new Set([
        ...(local.dailyChallenges.unlockedAuras || []),
        ...(cloud.dailyChallenges.unlockedAuras || []),
      ])
    ),
    claimedStreakMilestones: Array.from(
      new Set([
        ...(local.dailyChallenges.claimedStreakMilestones || []),
        ...(cloud.dailyChallenges.claimedStreakMilestones || []),
      ])
    ),
    dailyQuestStreak: Math.max(
      local.dailyChallenges.dailyQuestStreak || 0,
      cloud.dailyChallenges.dailyQuestStreak || 0
    ),
    weeklyCompletionStreak: Math.max(
      local.dailyChallenges.weeklyCompletionStreak || 0,
      cloud.dailyChallenges.weeklyCompletionStreak || 0
    ),
    achievements: mergeAchievements(
      local.dailyChallenges.achievements,
      cloud.dailyChallenges.achievements
    ),
  };

  const localReaction = local.academyStats?.bestReactionMs ?? null;
  const cloudReaction = cloud.academyStats?.bestReactionMs ?? null;
  const bestReactionMs =
    localReaction !== null && cloudReaction !== null
      ? Math.min(localReaction, cloudReaction)
      : localReaction ?? cloudReaction;

  return normalizeGameSaveData({
    ...cloud,
    ...local,
    coins: Math.max(local.coins, cloud.coins),
    crystals: Math.max(local.crystals, cloud.crystals),
    unlockedHeroes: Array.from(new Set([...local.unlockedHeroes, ...cloud.unlockedHeroes])),
    unlockedTrails: Array.from(new Set([...local.unlockedTrails, ...cloud.unlockedTrails])),
    unlockedArmors: Array.from(new Set([...local.unlockedArmors, ...cloud.unlockedArmors])),
    unlockedSwords: Array.from(new Set([...local.unlockedSwords, ...cloud.unlockedSwords])),
    upgrades: mergedUpgrades,
    highestUnlockedLevel: Math.max(
      local.highestUnlockedLevel || 1,
      cloud.highestUnlockedLevel || 1
    ),
    levelProgress: Array.from(progressMap.values()).sort((a, b) => a.levelId - b.levelId),
    dailyChallenges: mergedDaily,
    endlessHighScore: Math.max(local.endlessHighScore || 0, cloud.endlessHighScore || 0),
    endlessBestDistance: Math.max(local.endlessBestDistance || 0, cloud.endlessBestDistance || 0),
    bossRushHighScore: Math.max(local.bossRushHighScore || 0, cloud.bossRushHighScore || 0),
    bossRushBestCount: Math.max(local.bossRushBestCount || 0, cloud.bossRushBestCount || 0),
    totalRuns: Math.max(local.totalRuns || 0, cloud.totalRuns || 0),
    totalCrystalsCollected: Math.max(
      local.totalCrystalsCollected || 0,
      cloud.totalCrystalsCollected || 0
    ),
    adsWatched: Math.max(local.adsWatched || 0, cloud.adsWatched || 0),
    bonusSpinsAvailable: Math.max(
      local.bonusSpinsAvailable || 0,
      cloud.bonusSpinsAvailable || 0
    ),
    multiplierTokens: Math.max(
      local.multiplierTokens ?? 0,
      cloud.multiplierTokens ?? 0
    ),
    tutorialCompleted: Boolean(local.tutorialCompleted || cloud.tutorialCompleted),
    boosterInventory: {
      shield: Math.max(
        local.boosterInventory?.shield || 0,
        cloud.boosterInventory?.shield || 0
      ),
      magnet: Math.max(
        local.boosterInventory?.magnet || 0,
        cloud.boosterInventory?.magnet || 0
      ),
      multiplier: Math.max(
        local.boosterInventory?.multiplier || 0,
        cloud.boosterInventory?.multiplier || 0
      ),
    },
    academyStats: {
      bestReactionMs,
      reactionSessionsCompleted: Math.max(
        local.academyStats?.reactionSessionsCompleted || 0,
        cloud.academyStats?.reactionSessionsCompleted || 0
      ),
      decoderBestStreak: Math.max(
        local.academyStats?.decoderBestStreak || 0,
        cloud.academyStats?.decoderBestStreak || 0
      ),
      decoderCorrectTotal: Math.max(
        local.academyStats?.decoderCorrectTotal || 0,
        cloud.academyStats?.decoderCorrectTotal || 0
      ),
      rhythmBestScore: Math.max(
        local.academyStats?.rhythmBestScore || 0,
        cloud.academyStats?.rhythmBestScore || 0
      ),
      drillsCompleted: Math.max(
        local.academyStats?.drillsCompleted || 0,
        cloud.academyStats?.drillsCompleted || 0
      ),
    },
  });
}
