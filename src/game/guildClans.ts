/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RaidGuildId, RAID_GUILDS, getGuildInfo } from './dailyRaid';
import { getLocalDateKey } from './leaderboard';

export interface ClanCoopMission {
  id: string;
  title: string;
  description: string;
  metric: 'distance' | 'coins' | 'crystals' | 'obstacles';
  target: number;
  playerContribution: number;
  clanmateBaseContribution: number;
  claimed: boolean;
  rewardCoins: number;
  rewardCrystals: number;
  rewardPassXp: number;
  rewardTokens?: number;
}

export interface ClanMemberSummary {
  id: string;
  name: string;
  role: 'Commander' | 'Vanguard' | 'Runner';
  weeklyPoints: number;
  isCurrentUser?: boolean;
}

export interface GuildClanState {
  weekKey: string;
  guildId: RaidGuildId;
  clanTag: string;
  missions: ClanCoopMission[];
  lastSyncedDateKey: string;
}

const STORAGE_KEY = 'rift_runner_3d_guild_clans_v1';

export function getCurrentWeekKey(now: Date = new Date()): string {
  const utc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getTimeUntilNextWeekReset(now: Date = new Date()): string {
  const utcDay = now.getUTCDay(); // 0=Sun..6=Sat
  const daysUntilMonday = utcDay === 0 ? 1 : 8 - utcDay;
  const nextMonday = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysUntilMonday,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextMonday - now.getTime()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  return `${days}d ${String(hours).padStart(2, '0')}h`;
}

export function getClanTag(guildId: RaidGuildId): string {
  if (guildId === 'solaris') return 'SOL';
  if (guildId === 'nebula') return 'NEB';
  if (guildId === 'tempest') return 'TMP';
  return 'APX';
}

export function getClanPerkLabel(guildId: RaidGuildId): string {
  if (guildId === 'solaris') return '+15% Weekly Coin Co-Op Bonus';
  if (guildId === 'nebula') return '+20% Battle Pass XP Boost';
  if (guildId === 'tempest') return '+15% Crystal Harvest Synergy';
  return '+1 Bonus Multiplier Token on Vaults';
}

function getClanBaseFactor(guildId: RaidGuildId, now: Date = new Date()): number {
  const dayProgress = ((now.getUTCDay() + 6) % 7) + 1; // 1..7 Mon..Sun
  const baseScale = Math.min(0.88, 0.24 + dayProgress * 0.09);
  const offset =
    guildId === 'solaris' ? 0.05 : guildId === 'nebula' ? 0.03 : guildId === 'tempest' ? 0.04 : 0.02;
  return Math.min(0.92, baseScale + offset);
}

export function createWeeklyClanMissions(
  guildId: RaidGuildId,
  now: Date = new Date()
): ClanCoopMission[] {
  const factor = getClanBaseFactor(guildId, now);
  return [
    {
      id: 'clan_dist',
      title: 'Skyline Relay Marathon',
      description: 'Combine clan sprint distance across all Sky Islands.',
      metric: 'distance',
      target: 12000,
      playerContribution: 0,
      clanmateBaseContribution: Math.round(12000 * factor),
      claimed: false,
      rewardCoins: 450,
      rewardCrystals: 20,
      rewardPassXp: 120,
    },
    {
      id: 'clan_coins',
      title: 'Astral Vault Plunder',
      description: 'Pool Sky Coins gathered across daily and endless runs.',
      metric: 'coins',
      target: 3500,
      playerContribution: 0,
      clanmateBaseContribution: Math.round(3500 * factor),
      claimed: false,
      rewardCoins: 600,
      rewardCrystals: 30,
      rewardPassXp: 150,
    },
    {
      id: 'clan_crystals',
      title: 'Crystal Convergence',
      description: 'Harvest Rift Crystals together to empower the clan beacon.',
      metric: 'crystals',
      target: 240,
      playerContribution: 0,
      clanmateBaseContribution: Math.round(240 * (factor * 0.94)),
      claimed: false,
      rewardCoins: 750,
      rewardCrystals: 45,
      rewardPassXp: 180,
      rewardTokens: 1,
    },
    {
      id: 'clan_obstacles',
      title: 'Stormbreaker Defense',
      description: 'Smash gates, clear hazards, and defeat bosses with your clan.',
      metric: 'obstacles',
      target: 400,
      playerContribution: 0,
      clanmateBaseContribution: Math.round(400 * (factor * 0.9)),
      claimed: false,
      rewardCoins: 950,
      rewardCrystals: 60,
      rewardPassXp: 240,
      rewardTokens: 2,
    },
  ];
}

export function loadGuildClanState(preferredGuildId: RaidGuildId = 'solaris'): GuildClanState {
  const weekKey = getCurrentWeekKey();
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        weekKey,
        guildId: preferredGuildId,
        clanTag: getClanTag(preferredGuildId),
        missions: createWeeklyClanMissions(preferredGuildId),
        lastSyncedDateKey: todayKey,
      };
    }
    const parsed = JSON.parse(raw) as Partial<GuildClanState>;
    const validGuild: RaidGuildId = RAID_GUILDS.some((g) => g.id === parsed.guildId)
      ? (parsed.guildId as RaidGuildId)
      : preferredGuildId;

    if (parsed.weekKey !== weekKey || !Array.isArray(parsed.missions) || parsed.missions.length !== 4) {
      return {
        weekKey,
        guildId: validGuild,
        clanTag: getClanTag(validGuild),
        missions: createWeeklyClanMissions(validGuild),
        lastSyncedDateKey: todayKey,
      };
    }

    const factor = getClanBaseFactor(validGuild);
    const refreshedMissions = parsed.missions.map((m) => ({
      ...m,
      clanmateBaseContribution: Math.max(
        m.clanmateBaseContribution || 0,
        Math.round(m.target * factor * 0.92)
      ),
    }));

    return {
      weekKey,
      guildId: validGuild,
      clanTag: getClanTag(validGuild),
      missions: refreshedMissions,
      lastSyncedDateKey: todayKey,
    };
  } catch {
    return {
      weekKey,
      guildId: preferredGuildId,
      clanTag: getClanTag(preferredGuildId),
      missions: createWeeklyClanMissions(preferredGuildId),
      lastSyncedDateKey: todayKey,
    };
  }
}

export function saveGuildClanState(state: GuildClanState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyRunToGuildClan(
  state: GuildClanState,
  distance: number,
  coins: number,
  crystals: number,
  obstaclesAndBosses: number
): GuildClanState {
  const weekKey = getCurrentWeekKey();
  const base =
    state.weekKey === weekKey
      ? state
      : {
          weekKey,
          guildId: state.guildId,
          clanTag: getClanTag(state.guildId),
          missions: createWeeklyClanMissions(state.guildId),
          lastSyncedDateKey: getLocalDateKey(),
        };

  const missions = base.missions.map((m) => {
    let add = 0;
    if (m.metric === 'distance') add = Math.max(0, Math.round(distance));
    else if (m.metric === 'coins') add = Math.max(0, Math.round(coins));
    else if (m.metric === 'crystals') add = Math.max(0, Math.round(crystals));
    else if (m.metric === 'obstacles') add = Math.max(0, Math.round(obstaclesAndBosses));

    return {
      ...m,
      playerContribution: m.playerContribution + add,
    };
  });

  return {
    ...base,
    lastSyncedDateKey: getLocalDateKey(),
    missions,
  };
}

export function switchGuildClan(state: GuildClanState, nextGuildId: RaidGuildId): GuildClanState {
  if (state.guildId === nextGuildId) return state;
  const factor = getClanBaseFactor(nextGuildId);
  return {
    ...state,
    guildId: nextGuildId,
    clanTag: getClanTag(nextGuildId),
    missions: state.missions.map((m) => ({
      ...m,
      clanmateBaseContribution: Math.round(m.target * factor * 0.9),
    })),
  };
}

export function getUnclaimedClanMissionsCount(state: GuildClanState): number {
  return state.missions.filter(
    (m) => !m.claimed && m.playerContribution + m.clanmateBaseContribution >= m.target
  ).length;
}

export function getClanRosterPreview(
  state: GuildClanState,
  playerName: string
): ClanMemberSummary[] {
  const guild = getGuildInfo(state.guildId);
  const playerTotalPoints = state.missions.reduce(
    (sum, m) =>
      sum +
      (m.metric === 'distance'
        ? Math.round(m.playerContribution * 0.4)
        : m.metric === 'crystals'
        ? m.playerContribution * 12
        : m.metric === 'obstacles'
        ? m.playerContribution * 8
        : m.playerContribution),
    0
  );

  const prefix = guild.name.split(' ')[0];
  const roster: ClanMemberSummary[] = [
    { id: 'c_1', name: `${prefix} Aria`, role: 'Commander', weeklyPoints: 4820 },
    { id: 'c_2', name: `${prefix} Kaelen`, role: 'Vanguard', weeklyPoints: 3690 },
    { id: 'c_3', name: `${prefix} Lyra`, role: 'Vanguard', weeklyPoints: 2940 },
    { id: 'c_4', name: `${prefix} Nova`, role: 'Runner', weeklyPoints: 2180 },
    {
      id: 'you',
      name: playerName || 'YOU',
      role: playerTotalPoints >= 4000 ? 'Commander' : playerTotalPoints >= 1800 ? 'Vanguard' : 'Runner',
      weeklyPoints: playerTotalPoints,
      isCurrentUser: true,
    },
  ];

  return roster.sort((a, b) => b.weeklyPoints - a.weeklyPoints);
}
