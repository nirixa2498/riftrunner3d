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
  Coins,
  Crown,
  Flame,
  Gem,
  Shield,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { RAID_GUILDS, RaidGuildId, getGuildInfo } from '../game/dailyRaid';
import {
  GuildClanState,
  getClanPerkLabel,
  getClanRosterPreview,
  getClanTag,
  getTimeUntilNextWeekReset,
} from '../game/guildClans';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface GuildClansModalProps {
  clanState: GuildClanState;
  playerName: string;
  onSwitchClan: (guildId: RaidGuildId) => void;
  onClaimMission: (missionId: string) => void;
  onPlayNow: () => void;
  onBack: () => void;
}

export const GuildClansModal: React.FC<GuildClansModalProps> = ({
  clanState,
  playerName,
  onSwitchClan,
  onClaimMission,
  onPlayNow,
  onBack,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState<'missions' | 'roster' | 'clans'>('missions');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const resetLabel = useMemo(() => getTimeUntilNextWeekReset(new Date(nowMs)), [nowMs]);
  const activeGuild = useMemo(() => getGuildInfo(clanState.guildId), [clanState.guildId]);
  const roster = useMemo(
    () => getClanRosterPreview(clanState, playerName),
    [clanState, playerName]
  );

  const readyMissionsCount = useMemo(
    () =>
      clanState.missions.filter(
        (m) => !m.claimed && m.playerContribution + m.clanmateBaseContribution >= m.target
      ).length,
    [clanState.missions]
  );

  const handleClaimWithConfetti = (missionId: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.65 },
        colors: ['#22d3ee', '#facc15', '#e879f9', '#34d399'],
      });
    }
    onClaimMission(missionId);
  };

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/96 backdrop-blur-none flex flex-col overflow-hidden select-none pointer-events-auto text-white">
      <NeonAuraOverlay variant="menu" intensity={0.55} />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 border-b border-cyan-500/35 bg-slate-950/95 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 min-h-[40px] rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white font-game font-bold text-xs uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="text-center min-w-0">
          <div className="text-[10px] font-cyber font-bold uppercase tracking-widest text-cyan-300 flex items-center justify-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>Weekly Co-Op Clans · {clanState.weekKey}</span>
          </div>
          <h2 className="font-game font-black text-base sm:text-xl uppercase tracking-wider text-white truncate">
            [{clanState.clanTag}] {activeGuild.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onPlayNow}
          className="px-3.5 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider active:scale-95 transition whitespace-nowrap shrink-0"
        >
          Contribute
        </button>
      </header>

      {/* Body */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-4 max-w-4xl w-full mx-auto">
        {/* Clan Banner */}
        <section
          className={`rounded-2xl border bg-slate-900/95 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${activeGuild.borderClass}`}
        >
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-cyber text-slate-300">
              <Shield className="w-4 h-4 text-cyan-300 shrink-0" />
              <span className="font-bold text-white">{activeGuild.name}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">{getClanPerkLabel(clanState.guildId)}</span>
            </div>
            <p className="text-xs font-cyber text-slate-400">{activeGuild.tagline}</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-cyber text-amber-200 tabular-nums shrink-0">
            <Clock className="w-4 h-4 text-amber-300" />
            <span>Week Resets in {resetLabel}</span>
          </div>
        </section>

        {/* Segmented Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
          {(
            [
              { id: 'missions', label: `Co-Op Missions${readyMissionsCount > 0 ? ` (${readyMissionsCount})` : ''}` },
              { id: 'roster', label: 'Clan Squad' },
              { id: 'clans', label: 'Switch Clan' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 py-2 px-3 rounded-lg font-game font-bold text-xs uppercase tracking-wider transition whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-cyan-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Weekly Co-Op Missions */}
        {activeTab === 'missions' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {clanState.missions.map((m) => {
              const total = m.playerContribution + m.clanmateBaseContribution;
              const pct = Math.min(100, Math.round((total / Math.max(1, m.target)) * 100));
              const isReady = total >= m.target && !m.claimed;

              return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    m.claimed
                      ? 'border-emerald-500/45 bg-emerald-950/20'
                      : isReady
                      ? 'border-amber-300 bg-amber-950/35'
                      : 'border-slate-800 bg-slate-900/90'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-game font-black text-sm uppercase text-white">
                          {m.title}
                        </h3>
                        <p className="text-xs font-cyber text-slate-300 mt-0.5">{m.description}</p>
                      </div>
                      <span className="font-cyber font-bold text-xs text-cyan-300 tabular-nums shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-300 bg-gradient-to-r ${activeGuild.barClass}`}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-cyber text-slate-400 tabular-nums">
                      <span>You: +{m.playerContribution.toLocaleString()}</span>
                      <span>
                        Team Total: {Math.min(m.target, total).toLocaleString()} /{' '}
                        {m.target.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-2.5 text-xs font-cyber font-bold tabular-nums">
                      <span className="flex items-center gap-1 text-amber-300">
                        <Coins className="w-3.5 h-3.5" />+{m.rewardCoins}
                      </span>
                      <span className="flex items-center gap-1 text-cyan-300">
                        <Gem className="w-3.5 h-3.5" />+{m.rewardCrystals}
                      </span>
                      <span className="text-fuchsia-300">+{m.rewardPassXp} XP</span>
                      {m.rewardTokens && m.rewardTokens > 0 && (
                        <span className="flex items-center gap-0.5 text-rose-300">
                          <Zap className="w-3.5 h-3.5" />+{m.rewardTokens}
                        </span>
                      )}
                    </div>

                    {m.claimed ? (
                      <span className="flex items-center gap-1 text-xs font-cyber font-bold text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        Claimed
                      </span>
                    ) : isReady ? (
                      <button
                        type="button"
                        onClick={() => handleClaimWithConfetti(m.id)}
                        className="px-3.5 py-2 min-h-[36px] rounded-xl bg-gradient-to-r from-amber-300 to-emerald-400 text-slate-950 font-game font-black text-xs uppercase active:scale-95 transition whitespace-nowrap"
                      >
                        Claim Loot
                      </button>
                    ) : (
                      <span className="text-[11px] font-cyber text-slate-400">In Progress</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Clan Squad Contributions */}
        {activeTab === 'roster' && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 divide-y divide-slate-800">
            {roster.map((member, idx) => (
              <div
                key={member.id}
                className={`flex items-center justify-between gap-3 px-4 py-3 ${
                  member.isCurrentUser ? 'bg-cyan-950/35' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 font-game font-black text-sm text-amber-300 tabular-nums shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-game font-bold text-sm text-white truncate">
                      {member.name}
                      {member.isCurrentUser && (
                        <span className="ml-2 text-xs font-cyber text-cyan-300">(You)</span>
                      )}
                    </div>
                    <div className="text-xs font-cyber text-slate-400 flex items-center gap-1.5">
                      {member.role === 'Commander' && <Crown className="w-3 h-3 text-amber-300" />}
                      <span>{member.role}</span>
                    </div>
                  </div>
                </div>
                <div className="font-game font-black text-sm text-cyan-200 tabular-nums shrink-0">
                  {member.weeklyPoints.toLocaleString()} pts
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Join or Switch Clan */}
        {activeTab === 'clans' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {RAID_GUILDS.map((g) => {
              const isCurrent = clanState.guildId === g.id;
              return (
                <div
                  key={g.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    isCurrent
                      ? `${g.borderClass} bg-slate-900`
                      : 'border-slate-800 bg-slate-900/80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-game font-black text-base text-white">
                        [{getClanTag(g.id)}] {g.name}
                      </h3>
                      {isCurrent && (
                        <span className="text-xs font-cyber font-bold text-emerald-300">
                          Joined
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-cyber text-slate-300">{g.tagline}</p>
                    <div className="text-xs font-cyber text-amber-300 flex items-center gap-1 pt-1">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      <span>{getClanPerkLabel(g.id)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => onSwitchClan(g.id)}
                    className={`w-full py-2 px-4 min-h-[40px] rounded-xl font-game font-black text-xs uppercase tracking-wider transition whitespace-nowrap ${
                      isCurrent
                        ? 'bg-slate-800 text-slate-400 cursor-default'
                        : 'bg-cyan-400 hover:brightness-110 text-slate-950 active:scale-95'
                    }`}
                  >
                    {isCurrent ? 'Current Clan' : `Join ${g.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-center gap-2 text-xs font-cyber text-slate-400 pt-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
          <span>Every run automatically contributes distance, coins, crystals, and clears to your Clan!</span>
        </div>
      </div>
    </div>
  );
};
