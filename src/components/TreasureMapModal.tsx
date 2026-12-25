/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Gem,
  Lock,
  MapPin,
  PlayCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  DailyTreasureMapState,
  TreasureNode,
  getUnclaimedTreasureCount,
} from '../game/treasureMap';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface TreasureMapModalProps {
  state: DailyTreasureMapState;
  onClaimNode: (nodeId: string) => void;
  onWatchHintAd: () => void;
  onPlayNow: () => void;
  onBack: () => void;
}

export const TreasureMapModal: React.FC<TreasureMapModalProps> = ({
  state,
  onClaimNode,
  onWatchHintAd,
  onPlayNow,
  onBack,
}) => {
  const unclaimed = getUnclaimedTreasureCount(state);
  const completedCount = state.nodes.filter((n) => n.progress >= n.target).length;
  const hasLockedNode = state.nodes.some((n) => n.progress < n.target && !n.claimed);

  const handleClaim = (node: TreasureNode) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      confetti({
        particleCount: node.isFinalChest ? 95 : 45,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#facc15', '#22d3ee', '#e879f9', '#34d399'],
      });
    }
    onClaimNode(node.id);
  };

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/96 backdrop-blur-none flex flex-col overflow-hidden select-none pointer-events-auto">
      <NeonAuraOverlay variant="menu" intensity={0.55} />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 border-b border-amber-400/40 bg-slate-950/95">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-300 text-slate-200 hover:text-white font-game font-bold text-xs uppercase flex items-center gap-1.5 active:scale-95 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="text-center min-w-0">
          <div className="text-[9px] font-cyber font-bold uppercase tracking-[0.22em] text-amber-300">
            Daily Secret Sky Expedition · {completedCount}/4 Seals Broken
          </div>
          <h2 className="font-game font-black text-lg sm:text-2xl text-white uppercase tracking-wider truncate flex items-center justify-center gap-1.5">
            <Compass className="w-5 h-5 text-cyan-300 shrink-0" />
            <span>Treasure Map</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={onPlayNow}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-game font-black text-xs uppercase active:scale-95 transition shrink-0"
        >
          Run
        </button>
      </div>

      <div className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6 max-w-4xl w-full mx-auto space-y-4">
        {/* Ad Shortcut to Unlock Next Clue */}
        {hasLockedNode && (
          <div className="rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-950/75 via-slate-900 to-fuchsia-950/70 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-game font-black text-sm uppercase text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Instant Compass Reveal
              </div>
              <p className="text-[11px] font-cyber text-slate-300">
                Watch a short sponsor ad to immediately crack the next locked island clue!
              </p>
            </div>
            <button
              type="button"
              onClick={onWatchHintAd}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-xs uppercase flex items-center gap-1.5 active:scale-95 transition shrink-0"
            >
              <PlayCircle className="w-4 h-4" />
              Watch Ad · Unlock Clue
            </button>
          </div>
        )}

        {unclaimed > 0 && (
          <div className="text-xs font-cyber font-bold text-emerald-300 uppercase tracking-wider text-center">
            {unclaimed} Secret Sky Chest{unclaimed > 1 ? 's' : ''} Ready to Claim!
          </div>
        )}

        {/* Map Route Nodes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {state.nodes.map((node) => {
            const pct = Math.min(100, Math.round((node.progress / Math.max(1, node.target)) * 100));
            const ready = node.progress >= node.target && !node.claimed;
            return (
              <div
                key={node.id}
                className={`rounded-3xl border-2 p-4 flex flex-col justify-between gap-3 transition ${
                  node.isFinalChest
                    ? ready
                      ? 'border-amber-300 bg-gradient-to-br from-amber-950/85 via-fuchsia-950/75 to-slate-950 shadow-[0_0_28px_rgba(250,204,21,0.35)]'
                      : 'border-fuchsia-500/60 bg-gradient-to-br from-fuchsia-950/50 to-slate-950'
                    : ready
                    ? 'border-emerald-400 bg-emerald-950/45 shadow-[0_0_20px_rgba(52,211,153,0.28)]'
                    : 'border-slate-700/80 bg-slate-900/90'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-2xl flex items-center justify-center border shrink-0 ${
                          node.isFinalChest
                            ? 'bg-amber-400/20 border-amber-300 text-amber-300'
                            : 'bg-cyan-500/15 border-cyan-400/60 text-cyan-300'
                        }`}
                      >
                        {node.isFinalChest ? (
                          <Crown className="w-5 h-5" />
                        ) : (
                          <MapPin className="w-5 h-5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[9px] font-cyber font-bold uppercase tracking-widest text-slate-400">
                          Island {node.order}/4 {node.isFinalChest ? '· Mythic Chest' : ''}
                        </div>
                        <div className="font-game font-black text-base uppercase text-white truncate">
                          {node.title}
                        </div>
                      </div>
                    </div>

                    {node.claimed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : !ready ? (
                      <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : null}
                  </div>

                  <p className="text-xs font-cyber text-slate-300">{node.clue}</p>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-cyber font-bold text-slate-300 tabular-nums">
                      <span>Progress</span>
                      <span>
                        {node.progress}/{node.target} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          node.isFinalChest
                            ? 'bg-gradient-to-r from-amber-400 via-fuchsia-400 to-cyan-400'
                            : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Loot Preview */}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-cyber font-bold">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/90 border border-amber-500/40 text-amber-200 flex items-center gap-1 tabular-nums">
                      <Coins className="w-3 h-3 text-amber-300" />+{node.rewardCoins}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/90 border border-cyan-500/40 text-cyan-200 flex items-center gap-1 tabular-nums">
                      <Gem className="w-3 h-3 text-cyan-300" />+{node.rewardCrystals}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/90 border border-fuchsia-500/40 text-fuchsia-200 flex items-center gap-1 tabular-nums">
                      <Zap className="w-3 h-3 text-fuchsia-300" />+{node.rewardPassXp} XP
                    </span>
                    {node.rewardSpins ? (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-950/90 border border-purple-500/40 text-purple-200 tabular-nums">
                        +{node.rewardSpins} Spin
                      </span>
                    ) : null}
                    {node.rewardTokens ? (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-950/90 border border-emerald-500/40 text-emerald-200 tabular-nums">
                        +{node.rewardTokens}x Token
                      </span>
                    ) : null}
                  </div>
                </div>

                {node.claimed ? (
                  <div className="py-2 rounded-xl bg-slate-950/70 border border-emerald-500/30 text-emerald-300 text-center text-xs font-game font-black uppercase">
                    Chest Opened
                  </div>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => handleClaim(node)}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition"
                  >
                    Open Secret Chest!
                  </button>
                ) : (
                  <div className="py-2 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-400 text-center text-[11px] font-cyber font-bold uppercase">
                    Complete Clue in Runs
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
