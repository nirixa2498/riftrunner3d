/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Crown,
  Flame,
  Gem,
  Infinity as InfinityIcon,
  Medal,
  Route,
  Trash2,
  Trophy,
  User,
  Swords,
  Clock,
  Coins,
  Gift,
} from 'lucide-react';
import { LeaderboardEntry } from '../types/game';
import {
  DAILY_LEADERBOARD_REWARD_TIERS,
  DailyLeaderboardPayoutRecord,
  getLocalDateKey,
  getModeRecordsSummary,
  getRankedLeaderboard,
  LeaderboardMetric,
  LeaderboardModeFilter,
  LeaderboardPeriod,
} from '../game/leaderboard';
import { getTimeUntilNextDailyReset } from '../game/dailyChallenges';
import { GameSaveData } from '../game/storage';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  saveData: GameSaveData;
  playerName: string;
  latestDailyPayout?: DailyLeaderboardPayoutRecord | null;
  onUpdatePlayerName: (name: string) => void;
  onClearLeaderboard: () => void;
  onBack: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  saveData,
  playerName,
  latestDailyPayout,
  onUpdatePlayerName,
  onClearLeaderboard,
  onBack,
}) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('daily');
  const [modeFilter, setModeFilter] = useState<LeaderboardModeFilter>('all');
  const [metric, setMetric] = useState<LeaderboardMetric>('score');
  const [nameInput, setNameInput] = useState<string>(playerName);
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  React.useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = useMemo(() => getLocalDateKey(new Date(nowMs)), [nowMs]);
  const resetCountdown = useMemo(() => getTimeUntilNextDailyReset(new Date(nowMs)), [nowMs]);

  const summary = useMemo(
    () => getModeRecordsSummary(entries, saveData),
    [entries, saveData]
  );

  const rankedList = useMemo(
    () => getRankedLeaderboard(entries, modeFilter, metric, 15, period, todayKey),
    [entries, modeFilter, metric, period, todayKey]
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePlayerName(nameInput);
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 max-w-4xl mx-auto w-full">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h2 className="font-game font-extrabold text-xl sm:text-3xl tracking-wider uppercase text-amber-300 flex items-center gap-2">
          <Crown className="w-6 h-6 text-amber-400" />
          Hall of Sky Legends
        </h2>

        <div className="text-xs font-cyber text-slate-400 tabular-nums hidden sm:block">
          {summary.totalEntries} Recorded Runs
        </div>
      </div>

      <div className="max-w-4xl mx-auto w-full py-6 space-y-6">
        {/* Player Callsign Bar */}
        <form
          onSubmit={handleSaveName}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm font-cyber text-slate-200">
            <User className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Runner Callsign</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              maxLength={18}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Sky Runner"
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-cyan-400 focus:outline-none text-sm font-cyber text-white w-44"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-game font-bold text-xs uppercase tracking-wider transition"
            >
              Save Tag
            </button>
          </div>
        </form>

        {/* All-Time Personal Records Grid: Adventure & Endless */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-cyan-500/35 bg-slate-900/75 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-cyber text-cyan-300 uppercase">
              <Compass className="w-3.5 h-3.5" />
              Adventure High Score
            </div>
            <div className="mt-1.5 text-2xl font-game font-black text-white tabular-nums">
              {summary.adventureBestScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/75 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-cyber text-emerald-300 uppercase">
              <Route className="w-3.5 h-3.5" />
              Adventure Best Dist
            </div>
            <div className="mt-1.5 text-2xl font-game font-black text-white tabular-nums">
              {summary.adventureBestDistance.toLocaleString()}m
            </div>
          </div>

          <div className="rounded-2xl border border-purple-500/35 bg-slate-900/75 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-cyber text-purple-300 uppercase">
              <InfinityIcon className="w-3.5 h-3.5" />
              Endless High Score
            </div>
            <div className="mt-1.5 text-2xl font-game font-black text-amber-300 tabular-nums">
              {summary.endlessBestScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/35 bg-slate-900/75 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-cyber text-amber-300 uppercase">
              <Flame className="w-3.5 h-3.5" />
              Endless Best Dist
            </div>
            <div className="mt-1.5 text-2xl font-game font-black text-cyan-300 tabular-nums">
              {summary.endlessBestDistance.toLocaleString()}m
            </div>
          </div>
        </div>

        {/* Boss Rush Record Highlight */}
        {(summary.bossRushBestScore > 0 || (saveData.bossRushBestCount || 0) > 0) && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-950/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs font-cyber">
            <span className="flex items-center gap-2 text-rose-300 font-bold uppercase tracking-wider">
              <Swords className="w-4 h-4 text-rose-400" />
              Boss Rush Arena Personal Best
            </span>
            <div className="flex items-center gap-4 tabular-nums">
              <span className="text-slate-300">
                Best Score: <strong className="text-amber-300">{summary.bossRushBestScore.toLocaleString()}</strong>
              </span>
              <span className="text-slate-300">
                Guardians Slain: <strong className="text-rose-300">{saveData.bossRushBestCount || 0}</strong>
              </span>
            </div>
          </div>
        )}

        {/* Daily Resetting Leaderboard vs All-Time Period Switcher + Payout Banner */}
        <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-amber-950/35 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setPeriod('daily')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-game font-black uppercase tracking-wider transition whitespace-nowrap ${
                  period === 'daily'
                    ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-md shadow-amber-500/30'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Today&apos;s Ranks (Daily Reset)
              </button>
              <button
                type="button"
                onClick={() => setPeriod('all_time')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-game font-black uppercase tracking-wider transition whitespace-nowrap ${
                  period === 'all_time'
                    ? 'bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/30'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                All-Time Legends
              </button>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-cyber text-amber-300 tabular-nums whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Resets in {resetCountdown.formattedHms}</span>
            </div>
          </div>

          {latestDailyPayout && (
            <div className="rounded-xl border border-emerald-400/60 bg-emerald-950/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-cyber">
              <div className="flex items-center gap-2 text-emerald-200 font-bold">
                <Gift className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  Daily Reset Payout ({latestDailyPayout.dateKey}) · Rank #{latestDailyPayout.rank}
                </span>
              </div>
              <div className="flex items-center gap-3 tabular-nums font-bold">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Coins className="w-3.5 h-3.5" />+{latestDailyPayout.rewardCoins}
                </span>
                <span className="inline-flex items-center gap-1 text-cyan-300">
                  <Gem className="w-3.5 h-3.5" />+{latestDailyPayout.rewardCrystals}
                </span>
              </div>
            </div>
          )}

          {period === 'daily' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DAILY_LEADERBOARD_REWARD_TIERS.map((tier) => (
                <div
                  key={tier.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/85 px-2.5 py-2 flex flex-col gap-0.5"
                >
                  <span className="text-[10px] font-game font-bold uppercase text-amber-300">
                    {tier.label}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-cyber font-bold tabular-nums">
                    <span className="text-amber-200">+{tier.rewardCoins}c</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-cyan-300">+{tier.rewardCrystals}g</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Filter & Metric Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1">
            {(
              [
                { id: 'all', label: 'All Modes' },
                { id: 'adventure', label: 'Adventure' },
                { id: 'endless', label: 'Endless' },
                { id: 'boss_rush', label: 'Boss Rush' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setModeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-cyber font-bold transition whitespace-nowrap ${
                  modeFilter === tab.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-xl p-1">
            <button
              onClick={() => setMetric('score')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-cyber font-bold transition ${
                metric === 'score'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              {period === 'daily' ? "Today's Top Scores" : 'All-Time High Scores'}
            </button>
            <button
              onClick={() => setMetric('distance')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-cyber font-bold transition ${
                metric === 'distance'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Route className="w-3.5 h-3.5" />
              Best Distances
            </button>
          </div>
        </div>

        {/* Ranked Entries */}
        {rankedList.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm font-cyber text-slate-300">
            {period === 'daily'
              ? `No runs recorded today (${todayKey}) yet. Complete a run now to claim Top 10 daily payout rewards!`
              : 'Complete a run in Adventure or Endless mode to claim your spot on the leaderboard.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {rankedList.map((entry, idx) => {
              const rank = idx + 1;
              const rankStyle =
                rank === 1
                  ? 'border-amber-400/70 bg-amber-950/25'
                  : rank === 2
                  ? 'border-slate-300/50 bg-slate-900/90'
                  : rank === 3
                  ? 'border-orange-500/50 bg-orange-950/20'
                  : 'border-slate-800 bg-slate-900/65';

              const rankBadgeColor =
                rank === 1
                  ? 'text-amber-300'
                  : rank === 2
                  ? 'text-slate-200'
                  : rank === 3
                  ? 'text-orange-300'
                  : 'text-slate-500';

              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl border px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${rankStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 text-center font-game font-black text-lg tabular-nums shrink-0 ${rankBadgeColor}`}
                    >
                      {rank <= 3 ? (
                        <Medal className="w-5 h-5 mx-auto" />
                      ) : (
                        `#${rank}`
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-game font-bold text-sm sm:text-base text-white truncate">
                          {entry.playerName}
                        </span>
                        <span className="text-[11px] font-cyber text-cyan-300">
                          {entry.mode === 'endless'
                            ? 'Endless'
                            : entry.mode === 'boss_rush'
                            ? 'Boss Rush'
                            : entry.levelName}
                        </span>
                        {entry.difficulty && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[9px] font-cyber uppercase text-amber-300 whitespace-nowrap">
                            {entry.difficulty}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-cyber text-slate-400 tabular-nums flex items-center gap-2.5">
                        <span>{entry.recordedAt.slice(0, 10)}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-cyan-300">
                          <Gem className="w-3 h-3" />
                          {entry.crystals}
                        </span>
                        {entry.maxCombo > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-amber-300">{entry.maxCombo}x Max Combo</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0 ml-auto">
                    <div className="text-right">
                      <span className="block text-[10px] font-cyber text-slate-400 uppercase">
                        Score
                      </span>
                      <span
                        className={`font-game font-black text-base tabular-nums ${
                          metric === 'score' ? 'text-amber-300' : 'text-slate-200'
                        }`}
                      >
                        {entry.score.toLocaleString()}
                      </span>
                    </div>

                    <div className="text-right min-w-[74px]">
                      <span className="block text-[10px] font-cyber text-slate-400 uppercase">
                        Distance
                      </span>
                      <span
                        className={`font-game font-black text-base tabular-nums ${
                          metric === 'distance' ? 'text-emerald-300' : 'text-cyan-300'
                        }`}
                      >
                        {entry.distance.toLocaleString()}m
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Reset Local Leaderboard Control */}
        {entries.length > 0 && (
          <div className="flex justify-end pt-2">
            {confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-cyber text-rose-300">Clear all local records?</span>
                <button
                  onClick={() => {
                    onClearLeaderboard();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-cyber font-bold hover:bg-rose-500 transition"
                >
                  Confirm Reset
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-cyber hover:text-white transition"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-500/50 text-xs font-cyber transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Reset Leaderboard
              </button>
            )}
          </div>
        )}
        <div className="h-14 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
