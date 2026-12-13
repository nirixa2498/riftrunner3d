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
      className="w-full text-left bg-slate-950/92 border border-amber-500/50 hover:border-amber-300 rounded-2xl p-2.5 [@media(max-height:460px)]:p-2 shadow-lg transition active:scale-[0.99]"
      title="Open 7-Day Login Streak & Daily Challenges"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-1.5 [@media(max-height:460px)]:mb-1">
        <div className="flex items-center gap-1.5">
          <span className="relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/20 border border-amber-400/70 animate-streak-aura shrink-0">
            <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-400 animate-streak-flame" />
            <span className="animate-streak-ember-0 absolute -top-0.5 left-1 w-1 h-1 rounded-full bg-amber-300" />
            <span className="animate-streak-ember-1 absolute -top-0.5 right-1 w-1 h-1 rounded-full bg-orange-400" />
          </span>
          <span className="font-game font-extrabold text-[11px] sm:text-xs tracking-wider uppercase text-amber-200">
            7-Day Streak
          </span>
          <span className="text-[11px] font-cyber font-semibold text-amber-300 tabular-nums">
            · Day {currentDayInCycle}/7
          </span>
        </div>

        <span
          className={`text-[10px] font-cyber font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border whitespace-nowrap ${
            !dailyBonusClaimed
              ? 'bg-amber-400 text-slate-950 border-amber-200'
              : 'bg-emerald-950/85 text-emerald-300 border-emerald-500/45'
          }`}
        >
          {!dailyBonusClaimed ? 'Claim Reward' : 'Checked In'}
        </span>
      </div>

      {/* 7 Day Tiles */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {STREAK_DAY_REWARDS.map((rewardCoins, idx) => {
          const dayNum = idx + 1;
          const isCompleted =
            dayNum < currentDayInCycle || (dayNum === currentDayInCycle && dailyBonusClaimed);
          const isCurrent = dayNum === currentDayInCycle;
          const isJackpot = dayNum === 7;

          return (
            <div
              key={dayNum}
              className={`relative flex flex-col items-center justify-center py-1 px-0.5 rounded-lg border transition ${
                isCurrent && !dailyBonusClaimed
                  ? 'bg-gradient-to-b from-amber-500/35 to-orange-950/90 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                  : isCurrent && dailyBonusClaimed
                  ? 'bg-gradient-to-b from-emerald-500/30 to-slate-900 border-emerald-400'
                  : isCompleted
                  ? 'bg-emerald-950/60 border-emerald-500/45'
                  : isJackpot
                  ? 'bg-purple-950/55 border-purple-500/45'
                  : 'bg-slate-900/85 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-center mb-0.5">
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : isJackpot ? (
                  <Crown
                    className={`w-3.5 h-3.5 ${
                      isCurrent ? 'text-amber-300' : 'text-purple-300'
                    }`}
                  />
                ) : isCurrent ? (
                  <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                ) : (
                  <Flame className="w-3.5 h-3.5 text-slate-500" />
                )}
              </div>

              <span
                className={`font-cyber font-bold text-[9px] leading-none tabular-nums ${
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
                className={`font-cyber text-[8px] leading-tight tabular-nums mt-0.5 [@media(max-height:460px)]:hidden ${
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
      <div className="mt-1.5 h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-500 rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </button>
  );
};
