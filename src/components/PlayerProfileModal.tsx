/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  Award,
  Crown,
  Flame,
  Gem,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface PlayerProfileModalProps {
  callsign: string;
  heroName: string;
  droneName: string;
  highestUnlockedLevel: number;
  totalRuns: number;
  totalDistance: number;
  highScore: number;
  bossesDefeated: number;
  loginStreak: number;
  crystals: number;
  battlePassTier: number;
  mythicPassUnlocked: boolean;
  unlockedPassBadges: string[];
  unlockedRaidRelics: string[];
  unlockedDroneCount: number;
  totalDroneCount: number;
  onOpenBattlePass: () => void;
  onOpenArmory: () => void;
  onBack: () => void;
}

interface ShowcaseTrophy {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  tone: 'amber' | 'cyan' | 'fuchsia' | 'emerald' | 'rose';
  icon: React.ReactNode;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  callsign,
  heroName,
  droneName,
  highestUnlockedLevel,
  totalRuns,
  totalDistance,
  highScore,
  bossesDefeated,
  loginStreak,
  crystals,
  battlePassTier,
  mythicPassUnlocked,
  unlockedPassBadges,
  unlockedRaidRelics,
  unlockedDroneCount,
  totalDroneCount,
  onOpenBattlePass,
  onOpenArmory,
  onBack,
}) => {
  const trophies: ShowcaseTrophy[] = [
    {
      id: 't_runner',
      title: 'Sky Pioneer',
      desc: 'Complete 5+ runs across the islands',
      unlocked: totalRuns >= 5,
      tone: 'cyan',
      icon: <Zap className="w-5 h-5" />,
    },
    {
      id: 't_distance',
      title: 'Cloud Voyager',
      desc: 'Cover 2,500m+ total distance',
      unlocked: totalDistance >= 2500,
      tone: 'emerald',
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      id: 't_boss',
      title: 'Titan Slayer',
      desc: 'Defeat your first Sky Boss',
      unlocked: bossesDefeated >= 1,
      tone: 'rose',
      icon: <Swords className="w-5 h-5" />,
    },
    {
      id: 't_streak',
      title: 'Solar Devotee',
      desc: 'Reach a 3-day login streak',
      unlocked: loginStreak >= 3,
      tone: 'amber',
      icon: <Flame className="w-5 h-5" />,
    },
    {
      id: 't_pet',
      title: 'Sky Pet Tamer',
      desc: 'Hatch 2+ winged Sky Pet companions',
      unlocked: unlockedDroneCount >= 2,
      tone: 'emerald',
      icon: <Sparkles className="w-5 h-5" />,
    },
    {
      id: 't_mythic',
      title: 'Astral Sovereign',
      desc: 'Unlock the Mythic Pass or Tier 10+',
      unlocked: mythicPassUnlocked || battlePassTier >= 10,
      tone: 'fuchsia',
      icon: <Crown className="w-5 h-5" />,
    },
    {
      id: 't_stage',
      title: 'Apex Climber',
      desc: 'Reach Stage 5+ in Campaign',
      unlocked: highestUnlockedLevel >= 5,
      tone: 'amber',
      icon: <Trophy className="w-5 h-5" />,
    },
    {
      id: 't_relic',
      title: 'Raid Relic Holder',
      desc: 'Claim a Daily Raid Mythic Relic',
      unlocked: unlockedRaidRelics.length > 0,
      tone: 'rose',
      icon: <Shield className="w-5 h-5" />,
    },
  ];

  const unlockedCount = trophies.filter((t) => t.unlocked).length;

  const toneClasses: Record<ShowcaseTrophy['tone'], string> = {
    amber: 'border-amber-400/80 bg-amber-950/45 text-amber-200',
    cyan: 'border-cyan-400/80 bg-cyan-950/45 text-cyan-200',
    fuchsia: 'border-fuchsia-400/80 bg-fuchsia-950/45 text-fuchsia-200',
    emerald: 'border-emerald-400/80 bg-emerald-950/45 text-emerald-200',
    rose: 'border-rose-400/80 bg-rose-950/45 text-rose-200',
  };

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/96 backdrop-blur-none flex flex-col overflow-hidden select-none pointer-events-auto">
      <NeonAuraOverlay variant="menu" intensity={0.55} />

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 border-b border-cyan-500/35 bg-slate-950/95">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white font-game font-bold text-xs uppercase flex items-center gap-1.5 active:scale-95 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="text-center min-w-0">
          <div className="text-[9px] font-cyber font-bold uppercase tracking-[0.22em] text-cyan-300">
            Badge Wall &amp; Trophy Showcase
          </div>
          <h2 className="font-game font-black text-lg sm:text-2xl text-white uppercase tracking-wider truncate">
            {callsign}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-400/50 text-amber-200 text-xs font-cyber font-bold tabular-nums shrink-0">
          <Trophy className="w-3.5 h-3.5 text-amber-300" />
          <span>
            {unlockedCount}/{trophies.length}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
        {/* Hero Card + Quick Stats */}
        <div className="rounded-3xl border-2 border-cyan-400/55 bg-gradient-to-br from-slate-900/95 via-indigo-950/75 to-slate-950 p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-[0_0_32px_rgba(34,211,238,0.18)]">
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-[10px] font-cyber font-bold uppercase tracking-widest text-fuchsia-300">
              Active Loadout · Season Tier {battlePassTier}/20
            </div>
            <div className="font-game font-black text-xl sm:text-2xl text-white">{heroName}</div>
            <div className="text-xs font-cyber text-cyan-200 flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <span>Sky Pet: {droneName}</span>
              <span>·</span>
              <span className="tabular-nums">
                Pets {unlockedDroneCount}/{totalDroneCount}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenArmory}
              className="px-3.5 py-2 rounded-xl bg-slate-800 border border-cyan-400/60 hover:border-cyan-200 text-cyan-100 font-game font-black text-xs uppercase active:scale-95 transition"
            >
              Armory
            </button>
            <button
              type="button"
              onClick={onOpenBattlePass}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-slate-950 font-game font-black text-xs uppercase active:scale-95 transition"
            >
              Season Pass
            </button>
          </div>
        </div>

        {/* Career Telemetry Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'High Score', value: highScore.toLocaleString(), icon: <Trophy className="w-4 h-4 text-amber-300" /> },
            { label: 'Total Distance', value: `${Math.round(totalDistance).toLocaleString()}m`, icon: <Zap className="w-4 h-4 text-cyan-300" /> },
            { label: 'Bosses Slain', value: String(bossesDefeated), icon: <Swords className="w-4 h-4 text-rose-300" /> },
            { label: 'Rift Crystals', value: crystals.toLocaleString(), icon: <Gem className="w-4 h-4 text-fuchsia-300" /> },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-3 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between text-[10px] font-cyber font-bold uppercase text-slate-400">
                <span>{stat.label}</span>
                {stat.icon}
              </div>
              <div className="font-game font-black text-xl text-white tabular-nums">
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Trophy Showcase Grid */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 font-game font-black text-sm uppercase tracking-wider text-amber-300">
            <Award className="w-4 h-4" />
            <span>Trophy Showcase</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {trophies.map((t) => (
              <div
                key={t.id}
                className={`rounded-2xl border p-3.5 flex flex-col gap-2 transition ${
                  t.unlocked
                    ? toneClasses[t.tone]
                    : 'border-slate-800 bg-slate-900/55 text-slate-500 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-slate-950/80 border border-current/40 flex items-center justify-center">
                    {t.icon}
                  </div>
                  <span className="text-[9px] font-cyber font-bold uppercase px-2 py-0.5 rounded bg-slate-950/80 border border-current/30">
                    {t.unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <div>
                  <div className="font-game font-black text-sm uppercase text-white">
                    {t.title}
                  </div>
                  <div className="text-[11px] font-cyber opacity-85 mt-0.5">{t.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Mythic Badges & Raid Relics */}
        {(unlockedPassBadges.length > 0 || unlockedRaidRelics.length > 0) && (
          <section className="rounded-2xl border border-fuchsia-400/50 bg-slate-900/85 p-4 space-y-2.5">
            <h3 className="flex items-center gap-2 font-game font-black text-sm uppercase tracking-wider text-fuchsia-300">
              <Crown className="w-4 h-4 text-amber-300" />
              <span>Mythic Badges &amp; Raid Relics</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {unlockedPassBadges.map((b) => (
                <span
                  key={b}
                  className="px-3 py-1 rounded-xl bg-fuchsia-950/80 border border-fuchsia-400/70 text-fuchsia-100 text-xs font-cyber font-bold"
                >
                  {b}
                </span>
              ))}
              {unlockedRaidRelics.map((r) => (
                <span
                  key={r}
                  className="px-3 py-1 rounded-xl bg-rose-950/80 border border-amber-400/70 text-amber-200 text-xs font-cyber font-bold"
                >
                  Relic: {r.replace(/_/g, ' ')}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
