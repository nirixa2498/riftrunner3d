/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Flame, CheckCircle2, Crown, Zap } from 'lucide-react';

interface SevenDayStreakBarProps {
  loginStreak: number;
  dailyBonusClaimed: boolean;
  onOpenDailyModal: () => void;
}

const STREAK_DAY_REWARDS = [100, 150, 220, 300, 420, 550, 1000];

export const SevenDayStreakBar: React.FC<SevenDayStreakBarProps> = ({
  loginStreak,
  dailyBonusClaimed,
  onOpenDailyModal,
}) => {
  const safeStreak = Math.max(1, Math.floor(loginStreak || 1));
  const currentDayInCycle = ((safeStreak - 1) % 7) + 1;
  const progressPct = Math.round((currentDayInCycle / 7) * 100);

  return (
    <button
      type="button"
      onClick={onOpenDailyModal}
      className="w-full text-left bg-slate-950/90 border border-amber-500/45 hover:border-amber-400/80 rounded-2xl p-2.5 sm:p-3 shadow-lg shadow-amber-950/30 transition group active:scale-[0.99]"
      title="Open 7-Day Login Streak & Daily Challenges"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
          <span className="font-game font-extrabold text-[11px] sm:text-xs tracking-wider uppercase text-amber-200">
            7-Day Streak
          </span>
          <span className="text-[11px] font-cyber font-bold text-slate-400 tabular-nums">
            · Day {currentDayInCycle}/7
          </span>
        </div>

        <span
          className={`text-[10px] font-cyber font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
            !dailyBonusClaimed
              ? 'bg-amber-400 text-slate-950 border-amber-300 animate-pulse'
              : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
          }`}
        >
          {!dailyBonusClaimed ? 'Claim Reward' : 'Checked In'}
        </span>
      </div>

      {/* 7 Glowing Day Tiles */}
      <div className="grid grid-cols-7 gap-1.5">
        {STREAK_DAY_REWARDS.map((rewardCoins, idx) => {
          const dayNum = idx + 1;
          const isCompleted = dayNum < currentDayInCycle || (dayNum === currentDayInCycle && dailyBonusClaimed);
          const isCurrent = dayNum === currentDayInCycle;
          const isJackpot = dayNum === 7;

          return (
            <div
              key={dayNum}
              className={`relative flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl border transition ${
                isCurrent && !dailyBonusClaimed
                  ? 'bg-gradient-to-b from-amber-500/35 to-orange-950/90 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                  : isCurrent && dailyBonusClaimed
                  ? 'bg-gradient-to-b from-emerald-500/30 to-slate-900 border-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.45)]'
                  : isCompleted
                  ? 'bg-emerald-950/60 border-emerald-500/45 shadow-[0_0_8px_rgba(16,185,129,0.25)]'
                  : isJackpot
                  ? 'bg-purple-950/55 border-purple-500/40'
                  : 'bg-slate-900/80 border-slate-800'
              }`}
            >
              {/* Active Day Progress Pulse Glow */}
              {isCurrent && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-xl pointer-events-none animate-pulse ${
                    !dailyBonusClaimed
                      ? 'ring-2 ring-amber-300/80 bg-amber-400/10'
                      : 'ring-1 ring-emerald-400/70 bg-emerald-400/10'
                  }`}
                />
              )}

              <div className="relative z-10 flex items-center justify-center mb-0.5">
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 drop-shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
                ) : isJackpot ? (
                  <Crown
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                      isCurrent
                        ? 'text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse'
                        : 'text-purple-300'
                    }`}
                  />
                ) : isCurrent ? (
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 fill-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)] animate-pulse" />
                ) : (
                  <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
                )}
              </div>

              <span
                className={`relative z-10 font-cyber font-bold text-[9px] leading-none tabular-nums ${
                  isCurrent
                    ? 'text-white'
                    : isCompleted
                    ? 'text-emerald-300'
                    : isJackpot
                    ? 'text-purple-200'
                    : 'text-slate-400'
                }`}
              >
                D{dayNum}
              </span>
              <span
                className={`relative z-10 font-cyber text-[8px] leading-tight tabular-nums mt-0.5 ${
                  isCurrent
                    ? 'text-amber-200'
                    : isCompleted
                    ? 'text-emerald-400/80'
                    : 'text-slate-500'
                }`}
              >
                +{rewardCoins}
              </span>
            </div>
          );
        })}
      </div>

      {/* Retention Progress Track */}
      <div className="mt-2 h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500 rounded-full transition-all duration-500 relative"
          style={{ width: `${progressPct}%` }}
        >
          <span className="absolute right-0 top-0 bottom-0 w-3 bg-white/70 blur-[2px] animate-pulse" />
        </div>
      </div>
    </button>
  );
};
