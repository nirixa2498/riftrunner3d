/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Clock, Compass, Swords, Target } from 'lucide-react';
import {
  DailyChallengesState,
  HudButtonsPosition,
  HudMinimapPosition,
  PlayerStats,
} from '../types/game';
import {
  getLiveMetricValue,
  getTimeUntilNextDailyReset,
  getTimeUntilNextWeeklyReset,
} from '../game/dailyChallenges';

interface DailyMissionsHUDProps {
  dailyState: DailyChallengesState;
  playerStats: PlayerStats;
  position?: HudMinimapPosition;
  hudButtonsPosition?: HudButtonsPosition;
  trackLength?: number;
  isEndless?: boolean;
  isBossRush?: boolean;
  bossActive?: boolean;
}

export const DailyMissionsHUD: React.FC<DailyMissionsHUDProps> = React.memo(({
  dailyState,
  playerStats,
  position = 'top-right',
  hudButtonsPosition = 'right',
  trackLength = 500,
  isEndless = false,
  isBossRush = false,
  bossActive = false,
}) => {
  const [collapsed, setCollapsed] = useState(true);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  // Pick up to 3 active missions (preferring incomplete ones)
  const allMissions = [...dailyState.challenges, ...(dailyState.miniMissions || [])];
  const sorted = [...allMissions].sort((a, b) => {
    const aDone = a.claimed || a.progress >= a.target ? 1 : 0;
    const bDone = b.claimed || b.progress >= b.target ? 1 : 0;
    return aDone - bDone;
  });
  const topMissions = sorted.slice(0, 3);

  const completedCount = topMissions.filter((m) => {
    const liveVal = getLiveMetricValue(m.metric, playerStats);
    const isSingle = Boolean(m.singleRun) || m.metric === 'max_combo';
    const effective = isSingle ? Math.max(m.progress, liveVal) : m.progress + liveVal;
    return effective >= m.target;
  }).length;

  const prevCompletedRef = useRef(completedCount);
  useEffect(() => {
    if (completedCount > prevCompletedRef.current) {
      setPulseKey((k) => k + 1);
    }
    prevCompletedRef.current = completedCount;
  }, [completedCount]);

  if (position === 'hidden') return null;

  const nowDate = new Date(nowTick);
  const dailyReset = getTimeUntilNextDailyReset(nowDate);
  const weeklyReset = getTimeUntilNextWeeklyReset(nowDate);

  const routeProgressPct =
    isEndless || isBossRush
      ? Math.min(100, Math.round(((playerStats.distance % 500) / 500) * 100))
      : Math.min(100, Math.round((playerStats.distance / Math.max(1, trackLength)) * 100));

  const leftHasButtons = hudButtonsPosition === 'left' || hudButtonsPosition === 'split';
  const positionClass =
    position === 'top-left'
      ? 'top-[max(6.8rem,env(safe-area-inset-top))] [@media(max-height:460px)]:top-[max(5.2rem,env(safe-area-inset-top))] left-[max(0.6rem,env(safe-area-inset-left))]'
      : position === 'bottom-left'
      ? leftHasButtons
        ? 'bottom-[max(6.2rem,calc(env(safe-area-inset-bottom)+5.2rem))] left-[max(0.6rem,env(safe-area-inset-left))]'
        : 'bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.6rem,env(safe-area-inset-left))]'
      : 'top-[max(4.4rem,env(safe-area-inset-top))] [@media(max-height:460px)]:top-[max(3.45rem,env(safe-area-inset-top))] right-[max(0.6rem,env(safe-area-inset-right))]';

  const handleToggleCollapse = () => {
    setCollapsed((c) => !c);
    setPulseKey((k) => k + 1);
  };

  return (
    <div
      className={`fixed ${positionClass} z-30 pointer-events-auto select-none w-36 sm:w-52 [@media(max-height:460px)]:w-34 animate-hud-slide-in`}
    >
      <div
        key={pulseKey}
        className={`rounded-xl bg-slate-950/88 border px-2 py-1 sm:px-2.5 sm:py-1.5 [@media(max-height:460px)]:px-2 [@media(max-height:460px)]:py-0.5 shadow-xl transition-all duration-300 ${
          pulseKey > 0
            ? 'border-emerald-400/70 animate-hud-complete-pulse'
            : 'border-slate-800/90'
        }`}
      >
        {/* Compact Route Minimap Radar Strip (hidden on very short landscape phones where top HUD already shows route bar) */}
        <div className="mb-1.5 pb-1.5 [@media(max-height:460px)]:hidden border-b border-slate-800/75">
          <div className="flex items-center justify-between text-[9px] font-cyber font-bold text-slate-300 mb-1">
            <span className="flex items-center gap-1 text-cyan-300 uppercase">
              {bossActive ? (
                <Swords className="w-2.5 h-2.5 text-rose-400" />
              ) : (
                <Compass className="w-2.5 h-2.5 text-cyan-400" />
              )}
              {bossActive ? 'Boss Zone' : isEndless ? 'Sector Map' : 'Route Radar'}
            </span>
            <span className="tabular-nums text-white">{routeProgressPct}%</span>
          </div>
          <div className="relative w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-700/80">
            <div
              style={{ width: `${routeProgressPct}%` }}
              className={`h-full transition-all duration-150 rounded-full ${
                bossActive
                  ? 'bg-gradient-to-r from-rose-500 to-amber-400'
                  : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
              }`}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleCollapse}
          aria-expanded={!collapsed}
          className="w-full flex items-center justify-between gap-2 text-[10px] font-cyber font-bold text-cyan-300 uppercase tracking-wider active:scale-95 transition-transform"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Target className="w-3 h-3 text-amber-400 shrink-0" />
            <span>
              Quests {completedCount}/{topMissions.length}
            </span>
          </span>
          <span className="flex items-center gap-1 text-[9px] text-amber-300 tabular-nums shrink-0">
            <Clock className="w-2.5 h-2.5 text-amber-400" />
            <span>{dailyReset.formattedHm}</span>
            {collapsed ? (
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" />
            ) : (
              <ChevronUp className="w-3 h-3 text-slate-400 shrink-0 transition-transform duration-200" />
            )}
          </span>
        </button>

        {/* Smooth Spring Entrance & Exit Details Container */}
        <div
          className={`grid transition-[grid-template-rows,opacity,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] origin-top ${
            !collapsed && topMissions.length > 0
              ? 'grid-rows-[1fr] opacity-100 translate-y-0 scale-y-100 mt-1.5'
              : 'grid-rows-[0fr] opacity-0 -translate-y-1 scale-y-95 pointer-events-none'
          }`}
        >
          <div className="overflow-hidden [@media(max-height:460px)]:max-h-[76px] [@media(max-height:460px)]:overflow-y-auto">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-[9px] font-cyber text-slate-400 pb-1 border-b border-slate-800/80 tabular-nums">
                <span>Rotation: {dailyReset.formattedHm}</span>
                <span>Bounty: {weeklyReset.formattedDhm}</span>
              </div>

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
                    className={`rounded-lg px-2 py-1 border transition-colors duration-200 ${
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
          </div>
        </div>
      </div>
    </div>
  );
});

DailyMissionsHUD.displayName = 'DailyMissionsHUD';
