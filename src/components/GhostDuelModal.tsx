/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  Coins,
  Crown,
  Flame,
  Gem,
  Ghost,
  RotateCw,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  DUEL_RIVALS,
  DuelRivalProfile,
  GhostDuelState,
  getDuelRivalById,
} from '../game/ghostDuel';
import { soundManager } from '../game/audio';

interface GhostDuelModalProps {
  duelState: GhostDuelState;
  coins: number;
  crystals: number;
  onStartDuel: (rival: DuelRivalProfile) => void;
  onBack: () => void;
}

export const GhostDuelModal: React.FC<GhostDuelModalProps> = ({
  duelState,
  coins,
  crystals,
  onStartDuel,
  onBack,
}) => {
  const lastRival = getDuelRivalById(duelState.lastRivalId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-5 overflow-y-auto select-none pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden cartoon-card border-purple-300/80 bg-slate-900 text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-gradient-to-r from-purple-950 via-slate-900 to-cyan-950 border-b-2 border-purple-300/35">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundManager.playUiClick('back');
                onBack();
              }}
              className="cartoon-btn-secondary px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-black uppercase"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <h2 className="font-cartoon text-xl sm:text-2xl font-bold tracking-wide text-cyan-200 flex items-center gap-2">
                <Ghost className="w-6 h-6 text-fuchsia-300" />
                Live Ghost Duel Arena
              </h2>
              <p className="text-[11px] sm:text-xs font-cyber text-slate-200">
                Race rival holographic runners head-to-head with instant rematch!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black tabular-nums">
            <div className="cartoon-hud-chip px-3 py-1.5 border-amber-300/70 text-amber-200 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-300" />
              {coins.toLocaleString()}
            </div>
            <div className="cartoon-hud-chip px-3 py-1.5 border-cyan-300/70 text-cyan-200 flex items-center gap-1.5">
              <Gem className="w-4 h-4 text-cyan-300" />
              {crystals.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Player Duel Rank Banner + Instant Rematch */}
          <div className="cartoon-card border-cyan-300/65 bg-gradient-to-br from-indigo-950/90 via-slate-900 to-purple-950/80 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/25 border-2 border-purple-300 flex items-center justify-center shrink-0">
                <Trophy className="w-7 h-7 text-amber-300" />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-cyber font-bold uppercase tracking-widest text-fuchsia-300">
                  Duel Rank Rating
                </div>
                <div className="font-cartoon text-2xl font-bold text-white tabular-nums flex items-center gap-2">
                  <span>{duelState.rating} ELO</span>
                  {duelState.winStreak > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-game font-black text-xs flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      {duelState.winStreak} Streak
                    </span>
                  )}
                </div>
                <div className="text-xs font-cyber text-slate-200 tabular-nums">
                  Record: <strong className="text-emerald-300">{duelState.wins}W</strong> /{' '}
                  <strong className="text-rose-300">{duelState.losses}L</strong> · Best Streak:{' '}
                  <strong className="text-amber-300">{duelState.bestStreak}</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.playUiClick('tap');
                onStartDuel(lastRival);
              }}
              className="cartoon-btn-gold px-4 py-3 text-xs sm:text-sm font-game font-black uppercase flex items-center gap-2 shrink-0"
            >
              <RotateCw className="w-4 h-4" />
              Instant Rematch · {lastRival.name}
            </button>
          </div>

          {duelState.lastOutcome && (
            <div
              className={`rounded-2xl border-2 px-4 py-2.5 flex items-center justify-between text-xs font-cyber font-bold ${
                duelState.lastOutcome === 'win'
                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                  : 'bg-rose-950/70 border-rose-400 text-rose-200'
              }`}
            >
              <span>
                Last Duel vs <strong className="text-white">{lastRival.name}</strong>:{' '}
                {duelState.lastOutcome === 'win' ? 'VICTORY!' : 'DEFEAT — Run it back!'}
              </span>
              <span className="tabular-nums">
                {duelState.lastDeltaMeters >= 0 ? `+${duelState.lastDeltaMeters}m` : `${duelState.lastDeltaMeters}m`}
              </span>
            </div>
          )}

          {/* Rival Ladder Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {DUEL_RIVALS.map((rival) => (
              <div
                key={rival.id}
                className="cartoon-card bg-slate-950/90 border-slate-700/90 hover:border-cyan-300 p-4 flex flex-col justify-between gap-3 transition"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl border-2 flex items-center justify-center shrink-0"
                      style={{
                        borderColor: rival.accentHex,
                        background: `linear-gradient(135deg, ${rival.accentHex}44 0%, #0f172a 100%)`,
                      }}
                    >
                      {rival.rating >= 1600 ? (
                        <Crown className="w-6 h-6" style={{ color: rival.accentHex }} />
                      ) : (
                        <Swords className="w-6 h-6" style={{ color: rival.accentHex }} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-game font-black text-base text-white truncate">
                        {rival.name}
                      </div>
                      <div className="text-[11px] font-cyber text-slate-300">
                        {rival.title} · Stage {rival.targetLevelId} · {rival.avgPaceLabel}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 font-game font-black text-xs tabular-nums shrink-0">
                    {rival.rating}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 text-[11px] font-cyber font-bold tabular-nums">
                    <span className="text-amber-300 flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5" />+{rival.rewardCoins}
                    </span>
                    <span className="text-cyan-300 flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5" />+{rival.rewardCrystals}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playUiClick('tap');
                      onStartDuel(rival);
                    }}
                    className="cartoon-btn-primary px-4 py-2 text-xs font-game font-black uppercase flex items-center gap-1.5"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Duel Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
