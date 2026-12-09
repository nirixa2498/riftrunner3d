/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Target } from 'lucide-react';
import { DailyChallengesState, PlayerStats } from '../types/game';
import { getLiveMetricValue } from '../game/dailyChallenges';

interface DailyMissionsHUDProps {
  dailyState: DailyChallengesState;
  playerStats: PlayerStats;
}

export const DailyMissionsHUD: React.FC<DailyMissionsHUDProps> = ({
  dailyState,
  playerStats,
}) => {
  const [collapsed, setCollapsed] = useState(true);

  // Pick up to 3 active missions (preferring incomplete ones)
  const allMissions = [...dailyState.challenges, ...(dailyState.miniMissions || [])];
  const sorted = [...allMissions].sort((a, b) => {
    const aDone = a.claimed || a.progress >= a.target ? 1 : 0;
    const bDone = b.claimed || b.progress >= b.target ? 1 : 0;
    return aDone - bDone;
  });
  const topMissions = sorted.slice(0, 3);

  if (topMissions.length === 0) return null;

  const completedCount = topMissions.filter((m) => {
    const liveVal = getLiveMetricValue(m.metric, playerStats);
    const isSingle = Boolean(m.singleRun) || m.metric === 'max_combo';
    const effective = isSingle ? Math.max(m.progress, liveVal) : m.progress + liveVal;
    return effective >= m.target;
  }).length;

  return (
    <div className="fixed top-[max(5.2rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-30 pointer-events-auto select-none w-48 sm:w-56">
      <div className="rounded-xl bg-slate-950/85 border border-slate-800/90 px-2.5 py-1 shadow-xl">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="w-full flex items-center justify-between gap-2 text-[10px] font-cyber font-bold text-cyan-300 uppercase tracking-wider"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Target className="w-3 h-3 text-amber-400 shrink-0" />
            <span>Missions {completedCount}/{topMissions.length}</span>
          </span>
          {collapsed ? (
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          ) : (
            <ChevronUp className="w-3 h-3 text-slate-400 shrink-0" />
          )}
        </button>

        {!collapsed && (
          <div className="mt-1.5 flex flex-col gap-1">
            {topMissions.map((m) => {
              const liveVal = getLiveMetricValue(m.metric, playerStats);
              const isSingle = Boolean(m.singleRun) || m.metric === 'max_combo';
              const effective = Math.min(
                m.target,
                isSingle ? Math.max(m.progress, liveVal) : m.progress + liveVal
              );
              const pct = Math.min(100, Math.floor((effective / m.target) * 100));
              const done = effective >= m.target;

              return (
                <div
                  key={m.id}
                  className={`rounded-lg px-2 py-1 border ${
                    done
                      ? 'bg-emerald-950/50 border-emerald-500/50'
                      : 'bg-slate-900/80 border-slate-800/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[9px] font-cyber font-bold">
                    <span className="truncate text-slate-200">{m.title}</span>
                    <span
                      className={`tabular-nums shrink-0 flex items-center gap-0.5 ${
                        done ? 'text-emerald-300' : 'text-cyan-300'
                      }`}
                    >
                      {done && <CheckCircle2 className="w-2.5 h-2.5" />}
                      {effective}/{m.target}
                    </span>
                  </div>
                  <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden mt-1">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-150 ${
                        done
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-cyan-400 to-amber-400'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
