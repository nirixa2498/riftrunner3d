/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { BossElement, LevelConfig } from '../types/game';
import { DAILY_RAID_LEVEL } from './levels';

export type RaidGuildId = 'solaris' | 'nebula' | 'tempest' | 'apex';

export interface RaidGuildInfo {
  id: RaidGuildId;
  name: string;
  tagline: string;
  accentHex: string;
  badgeClass: string;
  borderClass: string;
  barClass: string;
  targetDamage: number;
}

export const RAID_GUILDS: RaidGuildInfo[] = [
  {
    id: 'solaris',
    name: 'Solaris Vanguard',
    tagline: 'Blazing shield-breakers & speed champions',
    accentHex: '#f59e0b',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/70',
    borderClass: 'border-amber-400/65',
    barClass: 'from-amber-500 via-yellow-300 to-orange-400',
    targetDamage: 50000,
  },
  {
    id: 'nebula',
    name: 'Nebula Phantoms',
    tagline: 'Ghost-line masters & high-combo specialists',
    accentHex: '#e879f9',
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/70',
    borderClass: 'border-fuchsia-400/65',
    barClass: 'from-fuchsia-500 via-purple-400 to-cyan-300',
    targetDamage: 50000,
  },
  {
    id: 'tempest',
    name: 'Tempest Wardens',
    tagline: 'Sky-rail aerialists & precision parriers',
    accentHex: '#22d3ee',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/70',
    borderClass: 'border-cyan-400/65',
    barClass: 'from-cyan-400 via-emerald-300 to-sky-400',
    targetDamage: 50000,
  },
  {
    id: 'apex',
    name: 'Apex Sovereigns',
    tagline: 'Relentless elite titan hunters',
    accentHex: '#fb7185',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/70',
    borderClass: 'border-rose-400/65',
    barClass: 'from-rose-500 via-orange-400 to-amber-300',
    targetDamage: 50000,
  },
];

export interface DailyRaidBossRotation {
  dayIndex: number;
  archetypeIndex: number;
  element: BossElement;
  title: string;
  subtitle: string;
  modifierLabel: string;
  mythicRelicId: string;
  mythicRelicName: string;
  mythicRelicTag: string;
  accentHex: string;
  skyTop: string;
  skyBottom: string;
  skyFog: string;
  skySun: string;
  recommendedDamage: number;
}

export const DAILY_RAID_ROTATION: DailyRaidBossRotation[] = [
  {
    dayIndex: 0,
    archetypeIndex: 1,
    element: 'inferno',
    title: 'Solaris Inferno Wyrm',
    subtitle: 'Sunfire Rift Calamity',
    modifierLabel: 'Parry Orbs deal 3x Raid DMG',
    mythicRelicId: 'relic_solar_fang',
    mythicRelicName: 'Solar Fang Crest',
    mythicRelicTag: 'Mythic · Flame',
    accentHex: '#fb923c',
    skyTop: '#3b0712',
    skyBottom: '#f97316',
    skyFog: '#fdba74',
    skySun: '#fef08a',
    recommendedDamage: 4500,
  },
  {
    dayIndex: 1,
    archetypeIndex: 2,
    element: 'tempest',
    title: 'Astral Tempest Archon',
    subtitle: 'Cyclone Prism Overlord',
    modifierLabel: 'Rail Grind boosts Blade Power +40%',
    mythicRelicId: 'relic_gale_prism',
    mythicRelicName: 'Gale Prism Core',
    mythicRelicTag: 'Mythic · Storm',
    accentHex: '#34d399',
    skyTop: '#022c22',
    skyBottom: '#06b6d4',
    skyFog: '#99f6e4',
    skySun: '#fde047',
    recommendedDamage: 4500,
  },
  {
    dayIndex: 2,
    archetypeIndex: 3,
    element: 'void',
    title: 'Abyssal Void Leviathan',
    subtitle: 'Singularity Crown Sovereign',
    modifierLabel: 'Speed-Gates charge +2x Overdrive',
    mythicRelicId: 'relic_singularity_crown',
    mythicRelicName: 'Singularity Crown',
    mythicRelicTag: 'Mythic · Void',
    accentHex: '#e879f9',
    skyTop: '#1e0a3c',
    skyBottom: '#a855f7',
    skyFog: '#d8b4fe',
    skySun: '#f472b6',
    recommendedDamage: 4500,
  },
  {
    dayIndex: 3,
    archetypeIndex: 4,
    element: 'omega',
    title: 'Omega Chronos Sovereign',
    subtitle: 'Golden Epoch Architect',
    modifierLabel: 'Weak-Point Hits trigger Bonus Drops',
    mythicRelicId: 'relic_chronos_halo',
    mythicRelicName: 'Chronos Halo Shard',
    mythicRelicTag: 'Mythic · Chrono',
    accentHex: '#fde047',
    skyTop: '#18181b',
    skyBottom: '#d97706',
    skyFog: '#fde68a',
    skySun: '#ffffff',
    recommendedDamage: 4500,
  },
  {
    dayIndex: 4,
    archetypeIndex: 0,
    element: 'aether',
    title: 'Prism Aether Valkyrie',
    subtitle: 'Starlit Sky Citadel Warden',
    modifierLabel: 'Hover-Glide extends Dash Window',
    mythicRelicId: 'relic_skyforge_pinion',
    mythicRelicName: 'Skyforge Pinion',
    mythicRelicTag: 'Mythic · Aether',
    accentHex: '#38bdf8',
    skyTop: '#082f49',
    skyBottom: '#0ea5e9',
    skyFog: '#bae6fd',
    skySun: '#fef08a',
    recommendedDamage: 4500,
  },
  {
    dayIndex: 5,
    archetypeIndex: 5,
    element: 'celestial',
    title: 'Celestial Seraph Titan',
    subtitle: 'Astral Aurora Ascendant',
    modifierLabel: 'Mythic Double-Crystal Victory',
    mythicRelicId: 'relic_seraphic_veil',
    mythicRelicName: 'Seraphic Sun Veil',
    mythicRelicTag: 'Mythic · Celestial',
    accentHex: '#c084fc',
    skyTop: '#090d2e',
    skyBottom: '#e879f9',
    skyFog: '#c4b5fd',
    skySun: '#fde047',
    recommendedDamage: 4500,
  },
  {
    dayIndex: 6,
    archetypeIndex: 3,
    element: 'void',
    title: 'Eclipse Dragon Monarch',
    subtitle: 'Weekend Mythic Surge Boss',
    modifierLabel: 'All Raid Rewards +50% Mythic Surge',
    mythicRelicId: 'relic_eclipse_emblem',
    mythicRelicName: 'Eclipse Rift Emblem',
    mythicRelicTag: 'Mythic · Eclipse',
    accentHex: '#fb7185',
    skyTop: '#2e0619',
    skyBottom: '#e11d48',
    skyFog: '#fda4af',
    skySun: '#fde047',
    recommendedDamage: 4500,
  },
];

export interface RaidRewardMilestone {
  id: string;
  title: string;
  damageRequired: number;
  coins: number;
  crystals: number;
  spins: number;
  tokens: number;
  grantsMythicRelic?: boolean;
  rarityLabel: string;
}

export const RAID_REWARD_MILESTONES: RaidRewardMilestone[] = [
  {
    id: 'raid_tier_1',
    title: 'Vanguard Spark Cache',
    damageRequired: 400,
    coins: 250,
    crystals: 15,
    spins: 0,
    tokens: 0,
    rarityLabel: 'Rare',
  },
  {
    id: 'raid_tier_2',
    title: 'Titan Breaker Chest',
    damageRequired: 1200,
    coins: 500,
    crystals: 35,
    spins: 1,
    tokens: 0,
    rarityLabel: 'Epic',
  },
  {
    id: 'raid_tier_3',
    title: 'Astral Raid Vault',
    damageRequired: 2600,
    coins: 900,
    crystals: 65,
    spins: 0,
    tokens: 2,
    rarityLabel: 'Legendary',
  },
  {
    id: 'raid_tier_4',
    title: 'Mythic Relic Sanctum',
    damageRequired: 4500,
    coins: 1500,
    crystals: 100,
    spins: 2,
    tokens: 2,
    grantsMythicRelic: true,
    rarityLabel: 'Mythic',
  },
];

export interface RaidContributionEntry {
  id: string;
  ownerId: string;
  dateKey: string;
  guildId: RaidGuildId;
  displayName: string;
  heroId: string;
  damage: number;
  runs: number;
  defeats: number;
  isCurrentUser?: boolean;
  updatedAtMs: number;
}

export interface LocalRaidState {
  dateKey: string;
  guildId: RaidGuildId;
  todayDamage: number;
  todayRuns: number;
  todayDefeats: number;
  claimedMilestoneIds: string[];
  unlockedRelics: string[];
  lifetimeDamage: number;
  lifetimeDefeats: number;
}

const RAID_STATE_KEY = 'rift_runner_3d_daily_raid_v1';

export function getRaidDateKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayRaidBoss(now: Date = new Date()): DailyRaidBossRotation {
  const dayNum = Math.floor(now.getTime() / 86400000);
  const idx = ((dayNum % DAILY_RAID_ROTATION.length) + DAILY_RAID_ROTATION.length) % DAILY_RAID_ROTATION.length;
  return DAILY_RAID_ROTATION[idx];
}

export function getDailyRaidLevelConfig(now: Date = new Date()): LevelConfig {
  const boss = getTodayRaidBoss(now);
  return {
    ...DAILY_RAID_LEVEL,
    name: boss.title,
    subtitle: `Daily Guild Raid · ${boss.modifierLabel}`,
    description: `Confront ${boss.title} (${boss.subtitle}) to charge your Guild meter and unlock the ${boss.mythicRelicName}.`,
    skyColors: {
      top: boss.skyTop,
      bottom: boss.skyBottom,
      fog: boss.skyFog,
      sun: boss.skySun,
    },
  };
}

export function getTimeUntilNextRaidReset(now: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
} {
  const nextUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextUtcMidnight - now.getTime()) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  return {
    hours,
    minutes,
    seconds,
    formatted: `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`,
  };
}

export function getGuildInfo(guildId: RaidGuildId): RaidGuildInfo {
  return RAID_GUILDS.find((g) => g.id === guildId) || RAID_GUILDS[0];
}

export function createDefaultRaidState(now: Date = new Date()): LocalRaidState {
  return {
    dateKey: getRaidDateKey(now),
    guildId: 'solaris',
    todayDamage: 0,
    todayRuns: 0,
    todayDefeats: 0,
    claimedMilestoneIds: [],
    unlockedRelics: [],
    lifetimeDamage: 0,
    lifetimeDefeats: 0,
  };
}

export function loadLocalRaidState(now: Date = new Date()): LocalRaidState {
  const todayKey = getRaidDateKey(now);
  try {
    const raw = localStorage.getItem(RAID_STATE_KEY);
    if (!raw) return createDefaultRaidState(now);
    const parsed = JSON.parse(raw) as Partial<LocalRaidState>;
    const sameDay = parsed.dateKey === todayKey;
    const validGuild: RaidGuildId = RAID_GUILDS.some((g) => g.id === parsed.guildId)
      ? (parsed.guildId as RaidGuildId)
      : 'solaris';
    return {
      dateKey: todayKey,
      guildId: validGuild,
      todayDamage: sameDay ? Math.max(0, Math.round(Number(parsed.todayDamage) || 0)) : 0,
      todayRuns: sameDay ? Math.max(0, Math.round(Number(parsed.todayRuns) || 0)) : 0,
      todayDefeats: sameDay ? Math.max(0, Math.round(Number(parsed.todayDefeats) || 0)) : 0,
      claimedMilestoneIds:
        sameDay && Array.isArray(parsed.claimedMilestoneIds)
          ? parsed.claimedMilestoneIds.filter((id): id is string => typeof id === 'string')
          : [],
      unlockedRelics: Array.isArray(parsed.unlockedRelics)
        ? parsed.unlockedRelics.filter((id): id is string => typeof id === 'string')
        : [],
      lifetimeDamage: Math.max(0, Math.round(Number(parsed.lifetimeDamage) || 0)),
      lifetimeDefeats: Math.max(0, Math.round(Number(parsed.lifetimeDefeats) || 0)),
    };
  } catch {
    return createDefaultRaidState(now);
  }
}

export function saveLocalRaidState(state: LocalRaidState): void {
  try {
    localStorage.setItem(RAID_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Computes how much Raid Damage a run contributed to the Daily Raid Boss event.
 */
export function calculateRaidDamage(
  score: number,
  distance: number,
  crystals: number,
  bossesDefeated: number,
  maxCombo: number,
  isVictory: boolean
): number {
  const base = Math.round(score * 0.28 + distance * 0.65 + crystals * 18 + maxCombo * 14);
  const bossBonus = Math.max(0, bossesDefeated) * 650 + (isVictory ? 500 : 0);
  return Math.max(120, Math.min(25000, base + bossBonus));
}

export function getUnclaimedRaidMilestonesCount(state: LocalRaidState): number {
  return RAID_REWARD_MILESTONES.filter(
    (m) => state.todayDamage >= m.damageRequired && !state.claimedMilestoneIds.includes(m.id)
  ).length;
}

function sanitizeDocSegment(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned || 'runner';
}

/**
 * Publishes or updates the authenticated player's Daily Raid Boss contribution in Firestore.
 * Uses deterministic ID `${dateKey}_${uid}` so storage stays bounded to 1 doc per player per day.
 */
export async function syncRaidContributionToCloud(
  state: LocalRaidState,
  displayName: string,
  heroId: string
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || state.todayDamage <= 0) return false;

  const dateKey = getRaidDateKey();
  const docId = `${sanitizeDocSegment(dateKey)}_${sanitizeDocSegment(user.uid)}`;
  const path = `raidContributions/${docId}`;

  try {
    await setDoc(doc(db, 'raidContributions', docId), {
      ownerId: user.uid,
      dateKey,
      guildId: state.guildId,
      displayName: (displayName || user.displayName || 'RIFT RUNNER').trim().slice(0, 28) || 'RIFT RUNNER',
      heroId: sanitizeDocSegment(heroId || 'hero_kael').slice(0, 48),
      damage: Math.max(0, Math.min(10000000, Math.round(state.todayDamage))),
      runs: Math.max(0, Math.min(10000, Math.round(state.todayRuns))),
      defeats: Math.max(0, Math.min(10000, Math.round(state.todayDefeats))),
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

/**
 * Loads today's live Guild Contribution Leaderboard from Firestore (bounded to top 50),
 * merging the local player's latest progress so the board always reflects immediate runs.
 */
export async function fetchRaidGuildLeaderboard(
  localState: LocalRaidState,
  localDisplayName: string,
  localHeroId: string
): Promise<{
  entries: RaidContributionEntry[];
  guildTotals: Record<RaidGuildId, number>;
  source: 'cloud' | 'local';
}> {
  const dateKey = getRaidDateKey();
  const byOwner = new Map<string, RaidContributionEntry>();
  let source: 'cloud' | 'local' = 'local';

  if (auth.currentUser) {
    try {
      const q = query(
        collection(db, 'raidContributions'),
        where('dateKey', '==', dateKey),
        orderBy('damage', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      source = 'cloud';
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const guildRaw = String(d.guildId || 'solaris');
        const guildId: RaidGuildId = RAID_GUILDS.some((g) => g.id === guildRaw)
          ? (guildRaw as RaidGuildId)
          : 'solaris';
        const ownerId = String(d.ownerId || docSnap.id);
        const updatedMs = d.updatedAt instanceof Timestamp ? d.updatedAt.toMillis() : Date.now();
        byOwner.set(ownerId, {
          id: docSnap.id,
          ownerId,
          dateKey: String(d.dateKey || dateKey),
          guildId,
          displayName: String(d.displayName || 'RIFT RUNNER').slice(0, 28),
          heroId: String(d.heroId || 'hero_kael'),
          damage: Math.max(0, Math.round(Number(d.damage) || 0)),
          runs: Math.max(0, Math.round(Number(d.runs) || 0)),
          defeats: Math.max(0, Math.round(Number(d.defeats) || 0)),
          isCurrentUser: ownerId === auth.currentUser?.uid,
          updatedAtMs: updatedMs,
        });
      });
    } catch {
      // Fall back gracefully to local entry if offline or index pending
      source = 'local';
    }
  }

  const localOwnerId = auth.currentUser?.uid || 'local_player';
  const prevCloud = byOwner.get(localOwnerId);
  if (localState.todayDamage > 0 || !prevCloud) {
    byOwner.set(localOwnerId, {
      id: `${dateKey}_${localOwnerId}`,
      ownerId: localOwnerId,
      dateKey,
      guildId: localState.guildId,
      displayName: (localDisplayName || 'YOU').trim().slice(0, 28),
      heroId: localHeroId || 'hero_kael',
      damage: Math.max(localState.todayDamage, prevCloud?.damage || 0),
      runs: Math.max(localState.todayRuns, prevCloud?.runs || 0),
      defeats: Math.max(localState.todayDefeats, prevCloud?.defeats || 0),
      isCurrentUser: true,
      updatedAtMs: Date.now(),
    });
  }

  const entries = Array.from(byOwner.values())
    .filter((e) => e.damage > 0 || e.isCurrentUser)
    .sort((a, b) => b.damage - a.damage);

  const guildTotals: Record<RaidGuildId, number> = {
    solaris: 0,
    nebula: 0,
    tempest: 0,
    apex: 0,
  };
  for (const e of entries) {
    guildTotals[e.guildId] = (guildTotals[e.guildId] || 0) + e.damage;
  }

  return { entries, guildTotals, source };
}
