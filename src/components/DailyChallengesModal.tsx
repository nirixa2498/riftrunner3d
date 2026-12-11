/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flag,
  Flame,
  Gem,
  Gift,
  History,
  Lock,
  Medal,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { DailyChallenge, DailyChallengesState, WeeklyBounty } from '../types/game';
import {
  ACHIEVEMENT_DEFINITIONS,
  DAILY_LOGIN_REWARDS,
  DAILY_MILESTONE_CHEST_T1,
  DAILY_MILESTONE_CHEST_T2,
  STREAK_SCORE_TIERS,
  createDailyCheckpointForDate,
  createDailyQuestMilestones,
  formatCheckpointWindowRange,
  getCheckpointRemainingMinutes,
  getLocalDateKey,
  getRewardForLoginStreak,
  getStreakScoreMultiplier,
  isWithinDailyCheckpointWindow,
  syncAchievementsList,
} from '../game/dailyChallenges';
import { VANITY_AURAS } from '../game/levels';

interface DailyChallengesModalProps {
  dailyState: DailyChallengesState;
  unlockedArmors: string[];
  onClaimDailyBonus: () => void;
  onClaimDailyCheckpoint: () => void;
  onClaimChallengeReward: (challengeId: string) => void;
  onClaimDailyQuestMilestone: (tier: 1 | 2) => void;
  onClaimAchievementTier: (achievementId: string, tierNumber: number) => void;
  onClaimWeeklyBounty: (bountyId: string) => void;
  onSelectVanityAura: (auraId: string | undefined) => void;
  onRefreshMiniMissions: () => void;
  onBack: () => void;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function buildMonthCalendarCells(loginDates: string[] = []): Array<{
  dateKey: string | null;
  dayNum: number | null;
  loggedIn: boolean;
  isToday: boolean;
}> {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = getLocalDateKey(now);
  const loginSet = new Set(loginDates);

  const cells: Array<{
    dateKey: string | null;
    dayNum: number | null;
    loggedIn: boolean;
    isToday: boolean;
  }> = [];

  for (let i = 0; i < firstDay; i++) {
    cells.push({ dateKey: null, dayNum: null, loggedIn: false, isToday: false });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({
      dateKey: key,
      dayNum: d,
      loggedIn: loginSet.has(key),
      isToday: key === todayKey,
    });
  }

  return cells;
}

const MissionCard: React.FC<{
  challenge: DailyChallenge;
  accent: 'cyan' | 'fuchsia';
  onClaim: (id: string) => void;
}> = ({ challenge: ch, accent, onClaim }) => {
  const pct = Math.min(100, Math.floor((ch.progress / ch.target) * 100));
  const isReady = ch.progress >= ch.target && !ch.claimed;

  const progressGradient =
    ch.claimed || isReady
      ? 'bg-gradient-to-r from-emerald-500 to-amber-400'
      : accent === 'fuchsia'
      ? 'bg-gradient-to-r from-fuchsia-500 to-cyan-400'
      : 'bg-gradient-to-r from-cyan-500 to-sky-400';

  const modeLabel = ch.singleRun ? 'Single Run' : 'Cumulative';
  const metricLabel =
    ch.metric === 'obstacles_cleared'
      ? 'Obstacles'
      : ch.metric === 'max_combo'
      ? 'Combo'
      : ch.metric === 'slides'
      ? 'Slides'
      : ch.metric === 'crystals'
      ? 'Crystals'
      : ch.metric === 'distance'
      ? 'Distance'
      : 'Coins';

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
        ch.claimed
          ? 'bg-slate-950/60 border-emerald-800/50 opacity-80'
          : isReady
          ? 'bg-slate-900 border-amber-400/70 shadow-lg shadow-amber-950/30'
          : 'bg-slate-900/75 border-slate-800'
      }`}
    >
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h4 className="font-game font-bold text-base text-white">{ch.title}</h4>
            <span className="text-[11px] font-cyber text-slate-400">
              {modeLabel} · {metricLabel}
            </span>
          </div>
          <span
            className={`text-xs font-cyber font-bold tabular-nums shrink-0 ${
              accent === 'fuchsia' ? 'text-fuchsia-300' : 'text-cyan-300'
            }`}
          >
            {ch.progress.toLocaleString()} / {ch.target.toLocaleString()}
          </span>
        </div>

        <p className="text-xs text-slate-400 font-cyber">{ch.description}</p>

        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            style={{ width: `${pct}%` }}
            className={`h-full rounded-full transition-all duration-300 ${progressGradient}`}
          />
        </div>
      </div>

      {/* Reward & Claim Action */}
      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 min-w-[150px]">
        <div className="flex items-center gap-3 text-xs font-cyber font-bold tabular-nums">
          <span className="flex items-center gap-1 text-amber-300">
            <Coins className="w-3.5 h-3.5" />
            +{ch.rewardCoins}
          </span>
          <span className="flex items-center gap-1 text-cyan-300">
            <Gem className="w-3.5 h-3.5" />
            +{ch.rewardCrystals}
          </span>
        </div>

        {ch.claimed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-cyber font-bold text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            Claimed
          </span>
        ) : isReady ? (
          <button
            type="button"
            onClick={() => onClaim(ch.id)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
          >
            Claim Reward
          </button>
        ) : (
          <span className="text-xs font-cyber text-slate-500 tabular-nums">
            {pct}% Complete
          </span>
        )}
      </div>
    </div>
  );
};

const WeeklyBountyCard: React.FC<{
  bounty: WeeklyBounty;
  armorAlreadyOwned: boolean;
  onClaim: (id: string) => void;
}> = ({ bounty, armorAlreadyOwned, onClaim }) => {
  const pct = Math.min(100, Math.floor((bounty.progress / bounty.target) * 100));
  const isReady = bounty.progress >= bounty.target && !bounty.claimed;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
        bounty.claimed
          ? 'bg-slate-950/60 border-emerald-700/50'
          : isReady
          ? 'bg-gradient-to-r from-purple-950/90 to-slate-900 border-amber-400 shadow-lg shadow-amber-950/30'
          : 'bg-slate-900/80 border-purple-800/50'
      }`}
    >
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            <h4 className="font-game font-bold text-base text-white">{bounty.title}</h4>
          </div>
          <span className="text-xs font-cyber font-bold tabular-nums text-amber-300 shrink-0">
            {bounty.progress.toLocaleString()} / {bounty.target.toLocaleString()}
          </span>
        </div>

        <p className="text-xs text-slate-300 font-cyber">{bounty.description}</p>

        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            style={{ width: `${pct}%` }}
            className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-amber-400 via-pink-500 to-purple-500"
          />
        </div>
      </div>

      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 min-w-[180px]">
        <div className="flex flex-col items-start sm:items-end text-xs font-cyber font-bold gap-0.5">
          <span className="flex items-center gap-1 text-pink-300">
            <Shield className="w-3.5 h-3.5 text-pink-400" />
            Skin: {bounty.rewardArmorName}
          </span>
          <span className="text-[11px] text-amber-300 tabular-nums">
            +{bounty.rewardCoins}c · +{bounty.rewardCrystals}g
          </span>
        </div>

        {bounty.claimed || armorAlreadyOwned ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-cyber font-bold text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            Skin Unlocked
          </span>
        ) : isReady ? (
          <button
            type="button"
            onClick={() => onClaim(bounty.id)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 via-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
          >
            Claim Exclusive Skin
          </button>
        ) : (
          <span className="text-xs font-cyber text-purple-300 tabular-nums">
            {pct}% Complete
          </span>
        )}
      </div>
    </div>
  );
};

export const DailyChallengesModal: React.FC<DailyChallengesModalProps> = ({
  dailyState,
  unlockedArmors,
  onClaimDailyBonus,
  onClaimDailyCheckpoint,
  onClaimChallengeReward,
  onClaimDailyQuestMilestone,
  onClaimAchievementTier,
  onClaimWeeklyBounty,
  onSelectVanityAura,
  onRefreshMiniMissions,
  onBack,
}) => {
  const [activeTab, setActiveTab] = useState<'quests' | 'achievements' | 'streak'>('quests');

  const todayLoginReward = getRewardForLoginStreak(dailyState.loginStreak);
  const currentDayInCycle = ((Math.max(1, dailyState.loginStreak) - 1) % 7) + 1;
  const miniMissions = dailyState.miniMissions || [];
  const weeklyBounties = dailyState.weeklyBounties || [];
  const missionHistory = dailyState.missionHistory || [];
  const unclaimedHistoryCount = missionHistory.filter((h) => !h.claimed).length;
  const totalHistoryCoins = missionHistory
    .filter((h) => h.claimed)
    .reduce((sum, h) => sum + h.rewardCoins, 0);

  const activeStreakMult = getStreakScoreMultiplier(dailyState.loginStreak);
  const activeBonusPct = Math.round((activeStreakMult - 1) * 100);
  const nextStreakTier = STREAK_SCORE_TIERS.find((t) => dailyState.loginStreak < t.minStreak);

  const checkpoint =
    dailyState.dailyCheckpoint || createDailyCheckpointForDate(dailyState.currentDateKey);
  const checkpointWindowActive = isWithinDailyCheckpointWindow(checkpoint);
  const checkpointMinsLeft = getCheckpointRemainingMinutes(checkpoint);
  const checkpointHoursLeft = Math.floor(checkpointMinsLeft / 60);
  const checkpointRemMins = checkpointMinsLeft % 60;
  const checkpointProgress = Math.min(
    checkpoint.targetDistance,
    checkpoint.bestSingleRunDistance
  );
  const checkpointPct = Math.min(
    100,
    Math.floor((checkpointProgress / Math.max(1, checkpoint.targetDistance)) * 100)
  );
  const checkpointReadyToClaim = checkpoint.unlocked && !checkpoint.claimed;

  // Daily Quest Milestone Chests (2/4 and 4/4)
  const completedDailyQuestsCount = dailyState.challenges.filter(
    (c) => c.progress >= c.target
  ).length;
  const questMilestones =
    dailyState.dailyQuestMilestones || createDailyQuestMilestones(dailyState.currentDateKey);
  const t1Ready =
    completedDailyQuestsCount >= DAILY_MILESTONE_CHEST_T1.requiredCompleted &&
    !questMilestones.tier1Claimed;
  const t2Ready =
    completedDailyQuestsCount >= DAILY_MILESTONE_CHEST_T2.requiredCompleted &&
    !questMilestones.tier2Claimed;

  // Dynamic Multi-Tier Achievements
  const achievementProgressList = syncAchievementsList(dailyState.achievements);
  let totalTiersClaimed = 0;
  let totalAchievementsClaimable = 0;
  for (const ach of achievementProgressList) {
    totalTiersClaimed += ach.claimedTiers.length;
    const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === ach.id);
    if (!def) continue;
    for (const tier of def.tiers) {
      if (ach.progress >= tier.target && !ach.claimedTiers.includes(tier.tier)) {
        totalAchievementsClaimable++;
      }
    }
  }
  const totalTiersPossible = ACHIEVEMENT_DEFINITIONS.length * 4;

  const questsClaimableCount =
    dailyState.challenges.filter((c) => c.progress >= c.target && !c.claimed).length +
    miniMissions.filter((m) => m.progress >= m.target && !m.claimed).length +
    (checkpointReadyToClaim ? 1 : 0) +
    (t1Ready ? 1 : 0) +
    (t2Ready ? 1 : 0);

  const streakClaimableCount =
    (dailyState.dailyBonusClaimed ? 0 : 1) +
    weeklyBounties.filter((w) => w.progress >= w.target && !w.claimed).length +
    unclaimedHistoryCount;

  const monthLabel = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const calendarCells = buildMonthCalendarCells(dailyState.loginDates || []);
  const unlockedAuras = dailyState.unlockedAuras || [];

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800 max-w-4xl mx-auto w-full">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          Back
        </button>

        <h2 className="font-game font-extrabold text-xl sm:text-3xl tracking-wider uppercase text-amber-300 flex items-center gap-2">
          <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
          Quests, Achievements &amp; Streak
        </h2>

        <div className="text-xs font-cyber text-slate-400 tabular-nums hidden sm:block">
          {dailyState.currentDateKey}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto w-full pt-4">
        <button
          type="button"
          onClick={() => setActiveTab('quests')}
          className={`px-4 py-2 rounded-xl font-game font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'quests'
              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/25'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" />
          <span>Daily Quests</span>
          {questsClaimableCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none">
              {questsClaimableCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('achievements')}
          className={`px-4 py-2 rounded-xl font-game font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'achievements'
              ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Medal className="w-4 h-4 shrink-0" />
          <span>Achievements ({totalTiersClaimed}/{totalTiersPossible})</span>
          {totalAchievementsClaimable > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white font-game font-black text-[10px] leading-none">
              {totalAchievementsClaimable}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('streak')}
          className={`px-4 py-2 rounded-xl font-game font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'streak'
              ? 'bg-purple-500 text-white shadow-md shadow-purple-500/25'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4 shrink-0" />
          <span>Streak &amp; Weekly</span>
          {streakClaimableCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none">
              {streakClaimableCount}
            </span>
          )}
        </button>
      </div>

      <div className="max-w-4xl mx-auto w-full py-5 space-y-6">
        {/* TAB 1: DAILY QUESTS + MILESTONE CHESTS + CHECKPOINT + MINI-MISSIONS */}
        {activeTab === 'quests' && (
          <>
            {/* Daily Quest Milestone Chests Bar */}
            <div className="rounded-2xl border border-amber-500/50 bg-gradient-to-r from-slate-900 via-amber-950/35 to-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-game font-bold text-lg text-amber-300 flex items-center gap-2">
                    <Gift className="w-5 h-5 text-amber-400" />
                    Daily Quest Milestone Chests
                  </h3>
                  <p className="text-xs font-cyber text-slate-300 mt-0.5">
                    Complete today&apos;s 4 core quests to unlock Silver &amp; Epic Sky Wheel Chests.
                  </p>
                </div>
                <span className="font-cyber font-bold text-sm text-cyan-300 tabular-nums">
                  {completedDailyQuestsCount} / 4 Quests Completed
                </span>
              </div>

              <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  style={{ width: `${Math.min(100, (completedDailyQuestsCount / 4) * 100)}%` }}
                  className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-cyan-400 via-amber-400 to-orange-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Chest 1: 2/4 */}
                <div className="rounded-xl border border-slate-700 bg-slate-950/75 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-game font-bold text-sm text-white">
                      Silver Quest Chest (2/4)
                    </div>
                    <div className="text-xs font-cyber text-amber-300 tabular-nums">
                      +{DAILY_MILESTONE_CHEST_T1.rewardCoins}c · +
                      {DAILY_MILESTONE_CHEST_T1.rewardCrystals}g
                    </div>
                  </div>
                  {questMilestones.tier1Claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-cyber font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Opened
                    </span>
                  ) : t1Ready ? (
                    <button
                      type="button"
                      onClick={() => onClaimDailyQuestMilestone(1)}
                      className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-game font-black text-xs uppercase whitespace-nowrap hover:brightness-110 active:scale-95 transition"
                    >
                      Open Chest
                    </button>
                  ) : (
                    <span className="text-xs font-cyber text-slate-500 tabular-nums">
                      {Math.min(completedDailyQuestsCount, 2)}/2
                    </span>
                  )}
                </div>

                {/* Chest 2: 4/4 Epic */}
                <div className="rounded-xl border border-amber-500/45 bg-slate-950/75 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-game font-bold text-sm text-amber-200">
                      Epic Rift Chest (4/4)
                    </div>
                    <div className="text-xs font-cyber text-cyan-300 tabular-nums">
                      +{DAILY_MILESTONE_CHEST_T2.rewardCoins}c · +
                      {DAILY_MILESTONE_CHEST_T2.rewardCrystals}g · +
                      {DAILY_MILESTONE_CHEST_T2.rewardSpins} Wheel Spin
                    </div>
                  </div>
                  {questMilestones.tier2Claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-cyber font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Opened
                    </span>
                  ) : t2Ready ? (
                    <button
                      type="button"
                      onClick={() => onClaimDailyQuestMilestone(2)}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase whitespace-nowrap hover:brightness-110 active:scale-95 transition"
                    >
                      Open Epic Chest
                    </button>
                  ) : (
                    <span className="text-xs font-cyber text-slate-500 tabular-nums">
                      {completedDailyQuestsCount}/4
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Daily Checkpoint: 1000m Single-Session Currency Chest */}
            <div
              className={`rounded-2xl border p-5 space-y-3.5 transition ${
                checkpoint.claimed
                  ? 'border-emerald-700/50 bg-slate-900/65'
                  : checkpointReadyToClaim
                  ? 'border-amber-400 bg-gradient-to-r from-amber-950/75 via-slate-900 to-cyan-950/60 shadow-lg shadow-amber-950/40'
                  : 'border-cyan-500/45 bg-slate-900/80'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Flag className="w-5 h-5 text-cyan-400" />
                    <h3 className="font-game font-bold text-lg text-white">
                      Daily Checkpoint · {checkpoint.targetDistance.toLocaleString()}m Single Run
                    </h3>
                    <span
                      className={`text-[11px] font-cyber font-bold tabular-nums ${
                        checkpointWindowActive ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {checkpointWindowActive
                        ? `Window Open (${formatCheckpointWindowRange(checkpoint)} · ${checkpointHoursLeft}h ${checkpointRemMins}m left)`
                        : `Window Closed (${formatCheckpointWindowRange(checkpoint)})`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-cyber mt-1">
                    Reach {checkpoint.targetDistance.toLocaleString()}m in a single session during today&apos;s checkpoint window to unlock a Currency Chest.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 text-xs font-cyber font-bold tabular-nums bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Coins className="w-3.5 h-3.5" />
                      +{checkpoint.rewardCoins}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="flex items-center gap-1 text-cyan-300">
                      <Gem className="w-3.5 h-3.5" />
                      +{checkpoint.rewardCrystals}
                    </span>
                  </div>

                  {checkpoint.claimed ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs font-cyber font-bold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      Chest Claimed
                    </span>
                  ) : checkpointReadyToClaim ? (
                    <button
                      type="button"
                      onClick={onClaimDailyCheckpoint}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition shadow-lg shadow-amber-500/25 whitespace-nowrap"
                    >
                      <Gift className="w-4 h-4" />
                      Claim Currency Chest
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-cyber text-slate-400 tabular-nums whitespace-nowrap">
                      <Clock className="w-3.5 h-3.5 text-cyan-400" />
                      {checkpointWindowActive ? `${checkpointPct}% Ready` : 'Resets Tomorrow'}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-cyber tabular-nums">
                  <span className="text-slate-400">Best Single-Run Progress Today</span>
                  <span className="text-cyan-300 font-bold">
                    {checkpointProgress.toLocaleString()}m / {checkpoint.targetDistance.toLocaleString()}m
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    style={{ width: `${checkpoint.unlocked ? 100 : checkpointPct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${
                      checkpoint.unlocked
                        ? 'bg-gradient-to-r from-emerald-400 via-amber-400 to-orange-400'
                        : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Today's Real-Time Trackable Daily Challenges */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-game font-bold text-lg text-cyan-300 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-cyan-400" />
                  Today&apos;s Quests
                </h3>
                <span className="text-xs font-cyber text-slate-400">
                  Live progress displayed in-game HUD
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {dailyState.challenges.map((ch) => (
                  <MissionCard
                    key={ch.id}
                    challenge={ch}
                    accent="cyan"
                    onClaim={onClaimChallengeReward}
                  />
                ))}
              </div>
            </div>

            {/* Procedural Mini-Missions */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-game font-bold text-lg text-fuchsia-300 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-fuchsia-400" />
                    Procedural Mini-Missions
                  </h3>
                  <p className="text-xs font-cyber text-slate-400">
                    Dynamic skill trials generated on demand for extra coin and crystal payouts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRefreshMiniMissions}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-fuchsia-500/50 text-fuchsia-200 hover:text-white hover:border-fuchsia-400 active:scale-95 text-xs font-cyber font-bold transition whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  New Mini-Missions
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {miniMissions.map((mm) => (
                  <MissionCard
                    key={mm.id}
                    challenge={mm}
                    accent="fuchsia"
                    onClaim={onClaimChallengeReward}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {/* TAB 2: DYNAMIC MULTI-TIER ACHIEVEMENTS & EPIC REWARDS */}
        {activeTab === 'achievements' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-500/40 bg-slate-900/80 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-game font-bold text-lg text-amber-300 flex items-center gap-2">
                  <Medal className="w-5 h-5 text-amber-400" />
                  Dynamic Multi-Tier Achievements
                </h3>
                <p className="text-xs font-cyber text-slate-300">
                  Climb Bronze, Silver, Gold, and Mythic ranks to unlock Coins, Crystals, Wheel Spins, and Exclusive Heroes &amp; 8D Trails.
                </p>
              </div>
              <div className="text-right font-cyber">
                <div className="text-sm font-bold text-cyan-300 tabular-nums">
                  {totalTiersClaimed} / {totalTiersPossible} Tiers Claimed
                </div>
                <div className="text-[11px] text-slate-400">
                  {totalAchievementsClaimable} Ready to Claim
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {ACHIEVEMENT_DEFINITIONS.map((def) => {
                const prog = achievementProgressList.find((a) => a.id === def.id) || {
                  id: def.id,
                  progress: 0,
                  claimedTiers: [],
                };

                // Pick next unclaimed tier that is ready, or next uncompleted tier, or final tier
                const nextClaimableTier = def.tiers.find(
                  (t) => prog.progress >= t.target && !prog.claimedTiers.includes(t.tier)
                );
                const nextLockedTier = def.tiers.find((t) => !prog.claimedTiers.includes(t.tier));
                const activeTier = nextClaimableTier || nextLockedTier || def.tiers[def.tiers.length - 1];
                const allClaimed = prog.claimedTiers.length >= def.tiers.length;
                const pct = Math.min(100, Math.floor((prog.progress / activeTier.target) * 100));

                return (
                  <div
                    key={def.id}
                    className={`rounded-2xl border p-5 space-y-3.5 transition ${
                      allClaimed
                        ? 'border-emerald-700/60 bg-slate-950/70'
                        : nextClaimableTier
                        ? 'border-amber-400 bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 shadow-lg shadow-amber-950/30'
                        : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-game font-bold text-base sm:text-lg text-white">
                            {def.title}
                          </h4>
                          <span className="text-[11px] font-cyber font-bold text-amber-300 uppercase">
                            · {allClaimed ? 'Mythic Mastered' : `${activeTier.rankLabel} Tier`}
                          </span>
                        </div>
                        <p className="text-xs font-cyber text-slate-400">{def.description}</p>
                      </div>

                      {/* Tier Rank Ladder Pips */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {def.tiers.map((tier) => {
                          const isClaimed = prog.claimedTiers.includes(tier.tier);
                          const isUnlockedReady = prog.progress >= tier.target && !isClaimed;
                          return (
                            <span
                              key={tier.tier}
                              className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold ${
                                isClaimed
                                  ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                                  : isUnlockedReady
                                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-500'
                              }`}
                            >
                              {tier.rankLabel}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-cyber tabular-nums">
                        <span className="text-slate-400">
                          Next Target: {activeTier.target.toLocaleString()}
                        </span>
                        <span className="text-cyan-300 font-bold">
                          {prog.progress.toLocaleString()} / {activeTier.target.toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${
                            nextClaimableTier || allClaimed
                              ? 'bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400'
                              : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Active Tier Rewards & Claim Button */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
                      <div className="flex flex-wrap items-center gap-3 text-xs font-cyber font-bold tabular-nums">
                        <span className="flex items-center gap-1 text-amber-300">
                          <Coins className="w-3.5 h-3.5" />+{activeTier.rewardCoins}
                        </span>
                        <span className="flex items-center gap-1 text-cyan-300">
                          <Gem className="w-3.5 h-3.5" />+{activeTier.rewardCrystals}
                        </span>
                        {activeTier.rewardSpins && activeTier.rewardSpins > 0 && (
                          <span className="flex items-center gap-1 text-purple-300">
                            <Sparkles className="w-3.5 h-3.5" />+{activeTier.rewardSpins}{' '}
                            {activeTier.rewardSpins === 1 ? 'Spin' : 'Spins'}
                          </span>
                        )}
                        {activeTier.rewardHeroName && (
                          <span className="text-amber-200">
                            Unlocks Hero: {activeTier.rewardHeroName}
                          </span>
                        )}
                        {activeTier.rewardTrailName && (
                          <span className="text-emerald-300">
                            Unlocks Trail: {activeTier.rewardTrailName}
                          </span>
                        )}
                      </div>

                      {allClaimed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-cyber font-bold text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                          All 4 Tiers Claimed
                        </span>
                      ) : nextClaimableTier ? (
                        <button
                          type="button"
                          onClick={() => onClaimAchievementTier(def.id, nextClaimableTier.tier)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
                        >
                          Claim {nextClaimableTier.rankLabel} Reward
                        </button>
                      ) : (
                        <span className="text-xs font-cyber text-slate-500 tabular-nums">
                          {pct}% to {activeTier.rankLabel}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: STREAK, WEEKLY BOUNTIES & COMPLETED MISSION HISTORY */}
        {activeTab === 'streak' && (
          <>
            {/* 7-Day Login Calendar & Permanent Streak Score Multiplier Tracker */}
            <div className="rounded-2xl border border-amber-500/40 bg-slate-900/80 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-amber-300 font-game font-bold text-lg">
                    <Calendar className="w-5 h-5 text-amber-400" />
                    <span>
                      7-Day Login Calendar · Streak: {dailyState.loginStreak}{' '}
                      {dailyState.loginStreak === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-cyber mt-1">
                    Log in consecutively to earn escalating coin &amp; crystal rewards plus permanent Score Multipliers.
                  </p>
                </div>

                {dailyState.dailyBonusClaimed ? (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-cyber font-bold text-xs shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                    Today&apos;s Bonus Claimed
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onClaimDailyBonus}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:brightness-110 active:scale-95 transition shrink-0 shadow-lg shadow-amber-500/25 whitespace-nowrap"
                  >
                    <Gift className="w-4 h-4" />
                    Claim +{todayLoginReward.coins}c &amp; +{todayLoginReward.crystals}g
                  </button>
                )}
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 pt-1">
                {DAILY_LOGIN_REWARDS.map((tier) => {
                  const isPast = tier.day < currentDayInCycle;
                  const isToday = tier.day === currentDayInCycle;
                  const isClaimedToday = isToday && dailyState.dailyBonusClaimed;

                  return (
                    <div
                      key={tier.day}
                      className={`rounded-xl p-2 border text-center flex flex-col items-center justify-between gap-1 ${
                        isToday
                          ? 'bg-amber-950/60 border-amber-400 text-amber-200 ring-1 ring-amber-400/50'
                          : isPast
                          ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
                          : 'bg-slate-950/80 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-cyber font-bold">Day {tier.day}</span>
                      <div className="text-[10px] sm:text-xs font-game font-bold tabular-nums text-amber-300">
                        {tier.coins}c
                      </div>
                      <div className="text-[10px] font-cyber tabular-nums text-cyan-300">
                        {tier.crystals}g
                      </div>
                      <span className="text-[9px] font-cyber">
                        {isPast || isClaimedToday ? 'Claimed' : isToday ? 'Ready' : 'Locked'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-cyber font-bold text-cyan-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-400" />
                    Login Streak Score Multiplier Tracker:{' '}
                    <span className="text-amber-300">
                      {activeBonusPct > 0 ? `+${activeBonusPct}% Active` : 'Inactive (Reach 3 Days)'}
                    </span>
                  </div>
                  <p className="text-[11px] font-cyber text-slate-400 mt-0.5">
                    {nextStreakTier
                      ? `Play ${nextStreakTier.minStreak - dailyState.loginStreak} more consecutive day(s) to permanently boost run scores by +${nextStreakTier.bonusPercent}%.`
                      : 'Maximum +25% permanent streak score multiplier unlocked!'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {STREAK_SCORE_TIERS.map((tier) => {
                    const earned = dailyState.loginStreak >= tier.minStreak;
                    return (
                      <span
                        key={tier.minStreak}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold tabular-nums ${
                          earned
                            ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                            : 'bg-slate-900 border-slate-800 text-slate-500'
                        }`}
                      >
                        {tier.minStreak}d: +{tier.bonusPercent}%
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Visual Login History Calendar Grid & Streak Milestones (Badges + Vanity Auras) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-game font-bold text-base text-cyan-300 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    Login History · {monthLabel}
                  </h3>
                  <span className="text-[11px] font-cyber text-slate-400">
                    Highlighted = Active Days
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-cyber text-slate-500">
                  {WEEKDAY_HEADERS.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell, idx) => {
                    if (!cell.dayNum) {
                      return <div key={`empty_${idx}`} className="h-8 rounded-lg bg-transparent" />;
                    }
                    const isMilestone =
                      cell.dayNum === 3 ||
                      cell.dayNum === 5 ||
                      cell.dayNum === 7 ||
                      cell.dayNum === 14 ||
                      cell.dayNum === 21 ||
                      cell.dayNum === 28;
                    return (
                      <div
                        key={cell.dateKey}
                        className={`h-8 rounded-lg border flex items-center justify-center text-xs font-cyber font-bold tabular-nums relative ${
                          cell.isToday
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200 ring-1 ring-amber-400/60'
                            : cell.loggedIn
                            ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300'
                            : isMilestone
                            ? 'bg-purple-950/40 border-purple-700/50 text-purple-300'
                            : 'bg-slate-950/60 border-slate-800/80 text-slate-500'
                        }`}
                      >
                        {cell.dayNum}
                        {isMilestone && !cell.loggedIn && (
                          <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-purple-400" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-game font-bold text-base text-purple-300 flex items-center gap-2">
                    <Award className="w-4 h-4 text-purple-400" />
                    Streak Milestones · Badges &amp; Auras
                  </h3>
                  <span className="text-[11px] font-cyber text-slate-400">
                    Equippable 3D Hero Aura
                  </span>
                </div>

                <div className="space-y-2.5">
                  {VANITY_AURAS.map((aura) => {
                    const isUnlocked =
                      unlockedAuras.includes(aura.id) || dailyState.loginStreak >= aura.requiredStreak;
                    const isSelected = dailyState.selectedAuraId === aura.id;

                    return (
                      <div
                        key={aura.id}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-slate-950 border-cyan-400'
                            : isUnlocked
                            ? 'bg-slate-950/70 border-slate-700'
                            : 'bg-slate-950/40 border-slate-800/70 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            style={{
                              backgroundColor: aura.color,
                              boxShadow: isUnlocked ? `0 0 14px ${aura.color}` : 'none',
                            }}
                            className="w-7 h-7 rounded-full border-2 border-white/80 shrink-0"
                          />
                          <div>
                            <div className="text-xs font-game font-bold text-white flex items-center gap-2">
                              <span>{aura.badgeName}</span>
                            </div>
                            <div className="text-[11px] font-cyber text-slate-400">
                              Aura: {aura.name} · Requires {aura.requiredStreak}-Day Streak
                            </div>
                          </div>
                        </div>

                        {isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => onSelectVanityAura(isSelected ? undefined : aura.id)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-cyber font-bold transition whitespace-nowrap ${
                              isSelected
                                ? 'bg-cyan-400 text-slate-950'
                                : 'bg-slate-800 hover:bg-slate-700 text-cyan-300'
                            }`}
                          >
                            {isSelected ? 'Equipped' : 'Equip Aura'}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-cyber text-slate-500">
                            <Lock className="w-3 h-3" />
                            {aura.requiredStreak}d
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Weekly Bounties */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-game font-bold text-lg text-pink-300 flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-400" />
                    Weekly Bounties · Exclusive Skins
                  </h3>
                  <p className="text-xs font-cyber text-slate-400">
                    Multi-session challenges rewarding rare non-purchasable warrior armor suits.
                  </p>
                </div>
                <span className="text-xs font-cyber text-purple-300 tabular-nums">
                  Week: {dailyState.weeklyKey}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {weeklyBounties.map((wb) => (
                  <WeeklyBountyCard
                    key={wb.id}
                    bounty={wb}
                    armorAlreadyOwned={unlockedArmors.includes(wb.rewardArmorId)}
                    onClaim={onClaimWeeklyBounty}
                  />
                ))}
              </div>
            </div>

            {/* Completed Mission History */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-game font-bold text-lg text-emerald-300 flex items-center gap-2">
                    <History className="w-5 h-5 text-emerald-400" />
                    Completed Mission History
                  </h3>
                  <p className="text-xs font-cyber text-slate-400">
                    Track past completed missions and claim any unclaimed performance rewards.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-cyber tabular-nums text-slate-300">
                  <span>{missionHistory.length} Completed</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-amber-300">{totalHistoryCoins.toLocaleString()}c Earned</span>
                  {unclaimedHistoryCount > 0 && (
                    <>
                      <span className="text-slate-600">·</span>
                      <span className="text-emerald-300 font-bold">
                        {unclaimedHistoryCount} Unclaimed
                      </span>
                    </>
                  )}
                </div>
              </div>

              {missionHistory.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-center text-xs font-cyber text-slate-400">
                  Complete any daily, mini, or weekly mission to record it in your visual history log.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {missionHistory.map((entry) => {
                    const sourceLabel =
                      entry.source === 'weekly'
                        ? 'Weekly Bounty'
                        : entry.source === 'mini'
                        ? 'Mini-Mission'
                        : 'Daily Mission';
                    const canClaimPast = !entry.claimed && entry.progress >= entry.target;

                    return (
                      <div
                        key={entry.id}
                        className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                          canClaimPast
                            ? 'bg-slate-900 border-amber-400/75 shadow-lg shadow-amber-950/25'
                            : 'bg-slate-900/60 border-emerald-800/45'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-cyber text-slate-400 tabular-nums">
                              {entry.dateKey} · {sourceLabel}
                            </span>
                            <span
                              className={`text-[11px] font-cyber font-bold tabular-nums ${
                                canClaimPast ? 'text-amber-300' : 'text-emerald-400'
                              }`}
                            >
                              {entry.progress.toLocaleString()} / {entry.target.toLocaleString()}
                            </span>
                          </div>

                          <h4 className="font-game font-bold text-sm text-white">{entry.title}</h4>
                          <p className="text-xs font-cyber text-slate-400">{entry.description}</p>

                          <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                            <div
                              style={{ width: '100%' }}
                              className={`h-full rounded-full ${
                                canClaimPast
                                  ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                                  : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                              }`}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/70">
                          <div className="flex items-center gap-3 text-xs font-cyber font-bold tabular-nums">
                            <span className="flex items-center gap-1 text-amber-300">
                              <Coins className="w-3.5 h-3.5" />
                              +{entry.rewardCoins}
                            </span>
                            <span className="flex items-center gap-1 text-cyan-300">
                              <Gem className="w-3.5 h-3.5" />
                              +{entry.rewardCrystals}
                            </span>
                          </div>

                          {canClaimPast ? (
                            <button
                              type="button"
                              onClick={() => onClaimChallengeReward(entry.id)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-[11px] uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
                            >
                              Claim Past Reward
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-cyber font-bold text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Reward Claimed
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
