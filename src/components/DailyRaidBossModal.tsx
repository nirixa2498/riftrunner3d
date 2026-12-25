/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cloud,
  Coins,
  Crown,
  Flame,
  Gem,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
  RefreshCw,
} from 'lucide-react';
import {
  DAILY_RAID_ROTATION,
  LocalRaidState,
  RAID_GUILDS,
  RAID_REWARD_MILESTONES,
  RaidContributionEntry,
  RaidGuildId,
  fetchRaidGuildLeaderboard,
  getGuildInfo,
  getTimeUntilNextRaidReset,
  getTodayRaidBoss,
} from '../game/dailyRaid';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface DailyRaidBossModalProps {
  raidState: LocalRaidState;
  playerName: string;
  selectedHeroId: string;
  cloudConnected: boolean;
  onSelectGuild: (guildId: RaidGuildId) => void;
  onClaimMilestone: (milestoneId: string) => void;
  onLaunchRaid: () => void;
  onBack: () => void;
}

export const DailyRaidBossModal: React.FC<DailyRaidBossModalProps> = ({
  raidState,
  playerName,
  selectedHeroId,
  cloudConnected,
  onSelectGuild,
  onClaimMilestone,
  onLaunchRaid,
  onBack,
}) => {
  const [tab, setTab] = useState<'overview' | 'guilds' | 'rewards' | 'rotation'>('overview');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isLoadingBoard, setIsLoadingBoard] = useState(true);
  const [boardSource, setBoardSource] = useState<'cloud' | 'local'>('local');
  const [entries, setEntries] = useState<RaidContributionEntry[]>([]);
  const [guildTotals, setGuildTotals] = useState<Record<RaidGuildId, number>>({
    solaris: 0,
    nebula: 0,
    tempest: 0,
    apex: 0,
  });

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadBoard = async () => {
    setIsLoadingBoard(true);
    const res = await fetchRaidGuildLeaderboard(raidState, playerName, selectedHeroId);
    setEntries(res.entries);
    setGuildTotals(res.guildTotals);
    setBoardSource(res.source);
    setIsLoadingBoard(false);
  };

  useEffect(() => {
    void loadBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raidState.todayDamage, raidState.guildId, cloudConnected]);

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const todayBoss = useMemo(() => getTodayRaidBoss(nowDate), [nowDate]);
  const countdown = useMemo(() => getTimeUntilNextRaidReset(nowDate), [nowDate]);
  const activeGuild = useMemo(() => getGuildInfo(raidState.guildId), [raidState.guildId]);

  const rankedGuilds = useMemo(() => {
    return [...RAID_GUILDS]
      .map((g) => ({
        ...g,
        totalDamage: guildTotals[g.id] || 0,
      }))
      .sort((a, b) => b.totalDamage - a.totalDamage);
  }, [guildTotals]);

  const maxGuildDamage = Math.max(
    activeGuild.targetDamage,
    ...rankedGuilds.map((g) => g.totalDamage),
    1
  );

  const playerRank = useMemo(() => {
    const idx = entries.findIndex((e) => e.isCurrentUser);
    return idx >= 0 ? idx + 1 : null;
  }, [entries]);

  const unclaimedCount = useMemo(
    () =>
      RAID_REWARD_MILESTONES.filter(
        (m) =>
          raidState.todayDamage >= m.damageRequired &&
          !raidState.claimedMilestoneIds.includes(m.id)
      ).length,
    [raidState.todayDamage, raidState.claimedMilestoneIds]
  );

  const personalPct = Math.min(
    100,
    Math.round((raidState.todayDamage / Math.max(1, todayBoss.recommendedDamage)) * 100)
  );

  const handleClaimWithConfetti = (milestoneId: string, isMythic?: boolean) => {
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      confetti({
        particleCount: isMythic ? 110 : 65,
        spread: isMythic ? 90 : 70,
        origin: { y: 0.65 },
        colors: ['#fb7185', '#fde047', '#22d3ee', '#e879f9', '#34d399'],
      });
    }
    onClaimMilestone(milestoneId);
  };

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 flex flex-col bg-slate-950/95 text-white overflow-hidden select-none">
      <NeonAuraOverlay variant="raid" intensity={0.75} />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-rose-500/40 bg-slate-950/90 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white font-cyber font-bold text-xs uppercase active:scale-95 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/70 text-[9px] font-cyber font-black uppercase tracking-wider text-rose-200">
                Live Event
              </span>
              <span className="text-[10px] font-cyber text-amber-300 flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                Resets {countdown.formatted}
              </span>
            </div>
            <h1 className="font-game font-black text-base sm:text-2xl tracking-wider uppercase bg-gradient-to-r from-amber-200 via-rose-300 to-fuchsia-300 bg-clip-text text-transparent truncate">
              Daily Raid Boss &amp; Guilds
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[10px] font-cyber font-bold uppercase ${
              boardSource === 'cloud'
                ? 'bg-emerald-950/75 border-emerald-400/65 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{boardSource === 'cloud' ? 'Cloud Live' : 'Local Mode'}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadBoard()}
            disabled={isLoadingBoard}
            className="p-2 min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white active:scale-95 transition"
            aria-label="Refresh Raid Leaderboard"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingBoard ? 'animate-spin text-cyan-300' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-4 max-w-5xl w-full mx-auto">
        {/* Hero Today's Rotating Raid Boss Banner */}
        <section
          className="relative rounded-3xl p-4 sm:p-5 border-2 overflow-hidden shadow-2xl animate-raid-banner-pulse"
          style={{
            borderColor: `${todayBoss.accentHex}cc`,
            background: `linear-gradient(135deg, ${todayBoss.skyTop}f2 0%, rgba(15,23,42,0.96) 58%, ${todayBoss.skyBottom}55 100%)`,
          }}
        >
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-2.5 py-0.5 rounded-lg border text-[10px] font-cyber font-black uppercase tracking-widest text-white"
                  style={{
                    borderColor: todayBoss.accentHex,
                    backgroundColor: `${todayBoss.accentHex}33`,
                  }}
                >
                  {todayBoss.element} Titan
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/70 text-amber-200 text-[10px] font-cyber font-bold">
                  {todayBoss.modifierLabel}
                </span>
              </div>

              <h2 className="font-game font-black text-2xl sm:text-3xl tracking-wide uppercase text-white leading-none">
                {todayBoss.title}
              </h2>
              <p className="text-xs sm:text-sm font-cyber text-slate-200/95">
                {todayBoss.subtitle} · Unlock Mythic Relic:{' '}
                <strong className="text-amber-300">{todayBoss.mythicRelicName}</strong>
              </p>

              {/* Personal Today Damage Progress Bar */}
              <div className="max-w-md pt-1 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-cyber font-bold">
                  <span className="text-rose-200 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    Your Raid DMG Today
                  </span>
                  <span className="tabular-nums text-white">
                    {raidState.todayDamage.toLocaleString()} /{' '}
                    {todayBoss.recommendedDamage.toLocaleString()} ({personalPct}%)
                  </span>
                </div>
                <div className="relative h-2.5 w-full bg-slate-950/90 rounded-full overflow-hidden border border-rose-400/50">
                  <div
                    style={{ width: `${personalPct}%` }}
                    className="relative h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-yellow-200 transition-all duration-300 overflow-hidden"
                  >
                    <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onLaunchRaid}
                className="px-6 py-3 min-h-[48px] rounded-2xl bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 text-slate-950 font-game font-black text-sm sm:text-base tracking-wider uppercase flex items-center justify-center gap-2 border-2 border-amber-100 shadow-[0_0_28px_rgba(244,63,94,0.65)] hover:brightness-110 active:scale-95 transition whitespace-nowrap"
              >
                <Swords className="w-5 h-5" />
                <span>Launch Raid Boss</span>
              </button>
              <div className="flex items-center justify-center sm:justify-end gap-2 text-[11px] font-cyber text-slate-200 tabular-nums">
                <span>Runs: {raidState.todayRuns}</span>
                <span>·</span>
                <span>Defeats: {raidState.todayDefeats}</span>
                {playerRank && (
                  <>
                    <span>·</span>
                    <span className="text-amber-300 font-bold">Rank #{playerRank}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {(
            [
              { id: 'overview', label: 'Leaderboard', icon: <Trophy className="w-3.5 h-3.5" /> },
              { id: 'guilds', label: 'Guild War', icon: <Users className="w-3.5 h-3.5" /> },
              {
                id: 'rewards',
                label: 'Mythic Loot',
                icon: <Sparkles className="w-3.5 h-3.5" />,
                badge: unclaimedCount,
              },
              { id: 'rotation', label: '7-Day Boss', icon: <Clock className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative py-2 px-2 rounded-xl border font-game font-black text-[10px] sm:text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition active:scale-95 ${
                tab === t.id
                  ? 'bg-gradient-to-r from-rose-500/90 to-amber-500/90 border-amber-200 text-slate-950 shadow-lg shadow-rose-500/30'
                  : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-cyan-400 hover:text-white'
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
              {'badge' in t && t.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 text-[9px] font-black leading-none tabular-nums">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab 1: Guild Contribution Leaderboard */}
        {tab === 'overview' && (
          <section className="rounded-2xl bg-slate-950/90 border border-cyan-500/40 p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-game font-black text-sm uppercase tracking-wider text-white flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>Top Guild Contributors Today</span>
                </h3>
                <p className="text-[11px] font-cyber text-slate-400">
                  {boardSource === 'cloud'
                    ? 'Synced live with Firestore Guild Raid rankings.'
                    : 'Sign in with Google in Cloud Sync to publish your raid damage globally.'}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-xl border text-[10px] font-cyber font-bold uppercase ${activeGuild.badgeClass}`}
              >
                Your Guild: {activeGuild.name}
              </span>
            </div>

            {isLoadingBoard ? (
              <div className="py-8 text-center text-xs font-cyber text-slate-400">
                Loading live raid rankings...
              </div>
            ) : entries.length === 0 ? (
              <div className="py-8 text-center space-y-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-4">
                <Swords className="w-7 h-7 text-rose-300 mx-auto" />
                <div className="font-game font-bold text-sm text-white">
                  No Raid Strikes Logged Today Yet
                </div>
                <p className="text-xs font-cyber text-slate-400">
                  Launch a Raid Boss run to claim the #1 Guild Contributor spot!
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {entries.map((entry, idx) => {
                  const guild = getGuildInfo(entry.guildId);
                  const isTop3 = idx < 3;
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border transition ${
                        entry.isCurrentUser
                          ? 'bg-cyan-950/65 border-cyan-400/80 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                          : isTop3
                          ? 'bg-amber-950/35 border-amber-400/50'
                          : 'bg-slate-900/85 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-game font-black text-xs shrink-0 tabular-nums ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-950'
                              : idx === 2
                              ? 'bg-orange-400 text-slate-950'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-game font-bold text-xs sm:text-sm text-white truncate">
                              {entry.displayName}
                              {entry.isCurrentUser ? ' (You)' : ''}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-cyber font-bold uppercase ${guild.badgeClass}`}
                            >
                              {guild.name.split(' ')[0]}
                            </span>
                          </div>
                          <div className="text-[10px] font-cyber text-slate-400 tabular-nums">
                            {entry.runs} Run{entry.runs === 1 ? '' : 's'} · {entry.defeats} Defeat
                            {entry.defeats === 1 ? '' : 's'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-game font-black text-sm text-amber-300 tabular-nums">
                          {entry.damage.toLocaleString()}
                        </div>
                        <div className="text-[9px] font-cyber uppercase tracking-wider text-slate-400">
                          Raid DMG
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Join Guild & Guild War Bars */}
        {tab === 'guilds' && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rankedGuilds.map((guild, idx) => {
              const isSelected = raidState.guildId === guild.id;
              const pct = Math.min(
                100,
                Math.max(
                  guild.totalDamage > 0 ? 4 : 0,
                  Math.round((guild.totalDamage / maxGuildDamage) * 100)
                )
              );
              return (
                <div
                  key={guild.id}
                  className={`rounded-2xl p-4 border-2 bg-slate-950/90 space-y-2.5 transition ${
                    isSelected
                      ? `${guild.borderClass} shadow-[0_0_22px_rgba(34,211,238,0.22)]`
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-cyber font-black text-amber-300">
                          #{idx + 1}
                        </span>
                        <h4 className="font-game font-black text-base uppercase text-white truncate">
                          {guild.name}
                        </h4>
                      </div>
                      <p className="text-[11px] font-cyber text-slate-400">{guild.tagline}</p>
                    </div>
                    <Shield className="w-5 h-5 shrink-0" style={{ color: guild.accentHex }} />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-cyber font-bold tabular-nums">
                      <span className="text-slate-300">Guild Damage Today</span>
                      <span className="text-white">{guild.totalDamage.toLocaleString()}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-700/80">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full bg-gradient-to-r ${guild.barClass}`}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSelected}
                    onClick={() => onSelectGuild(guild.id)}
                    className={`w-full py-2 rounded-xl font-game font-black text-xs uppercase tracking-wider transition active:scale-95 ${
                      isSelected
                        ? 'bg-emerald-500/20 border border-emerald-400/70 text-emerald-200 cursor-default'
                        : 'bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white'
                    }`}
                  >
                    {isSelected ? 'Joined Guild' : `Join ${guild.name}`}
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {/* Tab 3: Mythic Reward Milestones & Unlocked Relics */}
        {tab === 'rewards' && (
          <section className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RAID_REWARD_MILESTONES.map((ms) => {
                const reached = raidState.todayDamage >= ms.damageRequired;
                const claimed = raidState.claimedMilestoneIds.includes(ms.id);
                const pct = Math.min(
                  100,
                  Math.round((raidState.todayDamage / Math.max(1, ms.damageRequired)) * 100)
                );
                return (
                  <div
                    key={ms.id}
                    className={`rounded-2xl p-3.5 border-2 space-y-2.5 transition ${
                      ms.grantsMythicRelic
                        ? 'bg-gradient-to-br from-rose-950/65 via-slate-950 to-amber-950/55 border-amber-400/80'
                        : 'bg-slate-950/90 border-slate-700/85'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-cyber font-black uppercase tracking-wider mb-1 ${
                            ms.grantsMythicRelic
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                          }`}
                        >
                          {ms.rarityLabel}
                        </span>
                        <h4 className="font-game font-black text-sm uppercase text-white">
                          {ms.title}
                        </h4>
                        <div className="text-[11px] font-cyber text-slate-300 tabular-nums">
                          Req: {ms.damageRequired.toLocaleString()} Raid DMG ({pct}%)
                        </div>
                      </div>
                      {claimed ? (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-[10px] font-cyber font-bold uppercase">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Claimed
                        </span>
                      ) : reached ? (
                        <button
                          type="button"
                          onClick={() => handleClaimWithConfetti(ms.id, ms.grantsMythicRelic)}
                          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-game font-black text-xs uppercase animate-unclaimed-pulse active:scale-95 transition"
                        >
                          Claim
                        </button>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-cyber font-bold">
                      <span className="flex items-center gap-1 text-amber-300 tabular-nums">
                        <Coins className="w-3.5 h-3.5" />+{ms.coins}
                      </span>
                      <span className="flex items-center gap-1 text-cyan-300 tabular-nums">
                        <Gem className="w-3.5 h-3.5" />+{ms.crystals}
                      </span>
                      {ms.spins > 0 && (
                        <span className="flex items-center gap-1 text-fuchsia-300 tabular-nums">
                          <Sparkles className="w-3.5 h-3.5" />+{ms.spins} Spin
                        </span>
                      )}
                      {ms.tokens > 0 && (
                        <span className="flex items-center gap-1 text-emerald-300 tabular-nums">
                          <Zap className="w-3.5 h-3.5" />+{ms.tokens}x Token
                        </span>
                      )}
                      {ms.grantsMythicRelic && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-300/70 text-rose-100 text-[10px]">
                          +{todayBoss.mythicRelicName}
                        </span>
                      )}
                    </div>

                    <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {raidState.unlockedRelics.length > 0 && (
              <div className="rounded-2xl bg-slate-950/90 border border-amber-400/50 p-3.5 space-y-2">
                <h4 className="font-game font-black text-xs uppercase tracking-wider text-amber-300">
                  Unlocked Mythic Relics ({raidState.unlockedRelics.length}/{DAILY_RAID_ROTATION.length})
                </h4>
                <div className="flex flex-wrap gap-2">
                  {raidState.unlockedRelics.map((relicId) => {
                    const boss = DAILY_RAID_ROTATION.find((b) => b.mythicRelicId === relicId);
                    return (
                      <span
                        key={relicId}
                        className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-300/70 text-amber-100 font-cyber font-bold text-xs flex items-center gap-1.5"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-300" />
                        {boss?.mythicRelicName || relicId}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Tab 4: 7-Day Rotating Boss Schedule */}
        {tab === 'rotation' && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {DAILY_RAID_ROTATION.map((boss) => {
              const isToday = boss.mythicRelicId === todayBoss.mythicRelicId;
              const unlocked = raidState.unlockedRelics.includes(boss.mythicRelicId);
              return (
                <div
                  key={boss.mythicRelicId}
                  className={`rounded-2xl p-3 border bg-slate-950/90 space-y-1.5 ${
                    isToday ? 'border-2 shadow-lg' : 'border-slate-800'
                  }`}
                  style={isToday ? { borderColor: boss.accentHex } : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-cyber font-black uppercase tracking-wider"
                      style={{ color: boss.accentHex }}
                    >
                      {boss.element}
                    </span>
                    {isToday && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-game font-black uppercase">
                        Today
                      </span>
                    )}
                    {!isToday && unlocked && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 text-[9px] font-cyber font-bold uppercase">
                        Relic Owned
                      </span>
                    )}
                  </div>
                  <div className="font-game font-black text-sm text-white uppercase leading-tight">
                    {boss.title}
                  </div>
                  <div className="text-[10px] font-cyber text-slate-400">{boss.modifierLabel}</div>
                  <div className="text-[10px] font-cyber font-bold text-amber-300">
                    Drop: {boss.mythicRelicName}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
};
