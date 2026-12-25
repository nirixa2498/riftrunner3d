/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Filter,
  Flag,
  Flame,
  Gem,
  Gift,
  History,
  Lock,
  Medal,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DailyChallenge, DailyChallengesState, WeeklyBounty } from '../types/game';
import {
  ACHIEVEMENT_DEFINITIONS,
  DAILY_CURRENCY_REROLL_COSTS,
  DAILY_LOGIN_REWARDS,
  DAILY_MILESTONE_CHEST_T1,
  DAILY_MILESTONE_CHEST_T2,
  DAILY_QUEST_STREAK_TIERS,
  LOGIN_STREAK_MILESTONES,
  STREAK_SCORE_TIERS,
  createDailyCheckpointForDate,
  createDailyQuestMilestones,
  formatCheckpointWindowRange,
  getCheckpointRemainingMinutes,
  getDailyQuestStreakBonus,
  getDailySupplyDropStatus,
  getLocalDateKey,
  getRewardForLoginStreak,
  getStreakScoreMultiplier,
  getTimeUntilNextDailyReset,
  getTimeUntilNextWeeklyReset,
  getWeeklyStreakMultiplier,
  hasCurrencyDailyQuestReroll,
  hasFreeDailyQuestRerollToken,
  isWithinDailyCheckpointWindow,
  syncAchievementsList,
} from '../game/dailyChallenges';
import { PRE_RUN_BOOSTERS } from '../game/storage';
import { VANITY_AURAS } from '../game/levels';
import { soundManager } from '../game/audio';

function fireStreakConfetti() {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  confetti({
    particleCount: 70,
    spread: 72,
    origin: { y: 0.72 },
    disableForReducedMotion: true,
    colors: ['#fde047', '#22d3ee', '#fb923c', '#e879f9', '#34d399'],
  });
}

interface DailyChallengesModalProps {
  dailyState: DailyChallengesState;
  unlockedArmors: string[];
  coins?: number;
  crystals?: number;
  onClaimDailyBonus: () => void;
  onClaimDailyCheckpoint: () => void;
  onClaimChallengeReward: (challengeId: string) => void;
  onClaimDailyQuestMilestone: (tier: 1 | 2) => void;
  onClaimQuestStreakTier?: (daysTier: 3 | 7) => void;
  onClaimAchievementTier: (achievementId: string, tierNumber: number) => void;
  onClaimWeeklyBounty: (bountyId: string) => void;
  onClaimStreakMilestone?: (days: number) => void;
  onSelectVanityAura: (auraId: string | undefined) => void;
  onRefreshMiniMissions: () => void;
  onRerollDailyQuest?: (challengeId: string) => void;
  onRerollDailyQuestWithCurrency?: (challengeId: string, currency: 'coins' | 'crystals') => void;
  onWatchRefreshQuestsAd?: () => void;
  onClaimInstantSupply?: (kind: 'crystals' | 'booster') => void;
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

const CLAIM_SPARK_CLASSES = [
  'claim-spark-0 bg-amber-300 rotate-45',
  'claim-spark-1 bg-cyan-300 rounded-full',
  'claim-spark-2 bg-emerald-300 rotate-45',
  'claim-spark-3 bg-amber-400 rounded-full',
  'claim-spark-4 bg-cyan-400 rotate-45',
  'claim-spark-5 bg-fuchsia-300 rounded-full',
  'claim-spark-6 bg-emerald-400 rotate-45',
  'claim-spark-7 bg-amber-200 rounded-full',
  'claim-spark-8 bg-yellow-300 rotate-45',
  'claim-spark-9 bg-sky-300 rounded-full',
  'claim-spark-10 bg-orange-300 rotate-45',
  'claim-spark-11 bg-pink-300 rounded-full',
];

const ClaimBurstOverlay: React.FC<{
  active: boolean;
  roundedClass?: string;
  anchor?: 'center' | 'right';
  ringColorClass?: string;
}> = ({
  active,
  roundedClass = 'rounded-2xl',
  anchor = 'right',
  ringColorClass = 'border-amber-300/95',
}) => {
  if (!active) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible z-30">
      <span
        className={`animate-claim-halo absolute inset-0 ${roundedClass} bg-gradient-to-r from-amber-400/25 via-cyan-400/25 to-emerald-400/25`}
      />
      <span
        className={`animate-claim-ripple absolute inset-0 ${roundedClass} border-2 ${ringColorClass} shadow-[0_0_28px_rgba(250,204,21,0.75)]`}
      />
      <span
        className={`animate-claim-ripple-delayed absolute inset-0 ${roundedClass} border-2 border-cyan-300/90 shadow-[0_0_24px_rgba(34,211,238,0.65)]`}
      />
      <div
        className={
          anchor === 'center'
            ? 'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2'
            : 'absolute right-12 top-1/2 -translate-y-1/2'
        }
      >
        {CLAIM_SPARK_CLASSES.map((sparkClass, idx) => (
          <span
            key={idx}
            className={`animate-claim-burst ${sparkClass} absolute w-2.5 h-2.5 shadow-[0_0_10px_currentColor]`}
          />
        ))}
      </div>
    </div>
  );
};

const MissionCard: React.FC<{
  challenge: DailyChallenge;
  accent: 'cyan' | 'fuchsia';
  onClaim: (id: string) => void;
  isBursting?: boolean;
  canReroll?: boolean;
  onReroll?: (id: string) => void;
  canCurrencyReroll?: boolean;
  coins?: number;
  crystals?: number;
  onCurrencyReroll?: (id: string, currency: 'coins' | 'crystals') => void;
  streakMultiplier?: number;
  streakBonusPct?: number;
}> = ({
  challenge: ch,
  accent,
  onClaim,
  isBursting = false,
  canReroll = false,
  onReroll,
  canCurrencyReroll = false,
  coins = 0,
  crystals = 0,
  onCurrencyReroll,
  streakMultiplier = 1,
  streakBonusPct = 0,
}) => {
  const pct = Math.min(100, Math.floor((ch.progress / ch.target) * 100));
  const isReady = ch.progress >= ch.target && !ch.claimed;
  const displayCoins = Math.round(ch.rewardCoins * streakMultiplier);
  const displayCrystals = Math.round(ch.rewardCrystals * streakMultiplier);

  const progressGradient =
    ch.claimed || isReady
      ? 'bg-gradient-to-r from-emerald-500 via-cyan-300 to-amber-400 shadow-[0_0_12px_rgba(16,185,129,0.6)]'
      : accent === 'fuchsia'
      ? 'bg-gradient-to-r from-fuchsia-500 to-cyan-400 shadow-[0_0_10px_rgba(217,70,239,0.5)]'
      : 'bg-gradient-to-r from-cyan-500 to-sky-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]';

  const modeLabel = ch.singleRun ? 'Single Run' : 'Cumulative';
  const metricLabel =
    ch.metric === 'obstacles_cleared'
      ? 'Obstacles'
      : ch.metric === 'max_combo'
      ? 'Combo'
      : ch.metric === 'slides'
      ? 'Slides'
      : ch.metric === 'jumps'
      ? 'Jumps'
      : ch.metric === 'dashes'
      ? 'Dashes'
      : ch.metric === 'crystals'
      ? 'Crystals'
      : ch.metric === 'distance'
      ? 'Distance'
      : 'Coins';
  const boosterMeta = ch.rewardBoosterId
    ? PRE_RUN_BOOSTERS.find((b) => b.id === ch.rewardBoosterId)
    : undefined;

  return (
    <div
      className={`relative rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition overflow-visible ${
        isBursting
          ? 'bg-gradient-to-r from-emerald-950/90 via-cyan-950/75 to-amber-950/80 border-amber-300 shadow-[0_0_28px_rgba(250,204,21,0.5)]'
          : ch.claimed
          ? 'bg-slate-950/60 border-emerald-800/50 opacity-85'
          : isReady
          ? 'bg-slate-900 border-amber-400/75 shadow-lg shadow-amber-950/35'
          : 'bg-slate-900/75 border-slate-800'
      }`}
    >
      <ClaimBurstOverlay active={isBursting} roundedClass="rounded-2xl" anchor="right" />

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

        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 relative">
          <div
            style={{ width: `${pct}%` }}
            className={`relative h-full rounded-full transition-all duration-300 overflow-hidden ${progressGradient}`}
          >
            {pct > 0 && (
              <span className="animate-quest-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
            )}
          </div>
        </div>
      </div>

      {/* Reward & Claim Action */}
      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 min-w-[165px]">
        <div className="flex flex-wrap items-center justify-end gap-2 text-xs font-cyber font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-950/60 border border-amber-500/40 text-amber-300">
            <Coins className="w-3.5 h-3.5 text-amber-300 drop-shadow-[0_0_5px_rgba(251,191,36,0.75)]" />
            +{displayCoins}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-950/70 border border-cyan-400/50 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.22)]">
            <Gem className="w-3.5 h-3.5 text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.95)]" />
            +{displayCrystals}
          </span>
          {streakBonusPct > 0 && !ch.claimed && (
            <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-400/60 text-[10px] text-amber-300 whitespace-nowrap">
              +{streakBonusPct}%
            </span>
          )}
          {boosterMeta && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/45 text-[10px] text-emerald-300 whitespace-nowrap">
              +1 {boosterMeta.label}
            </span>
          )}
        </div>

        {ch.claimed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-cyber font-bold text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            Claimed
          </span>
        ) : isReady ? (
          <button
            type="button"
            onClick={() => {
              soundManager.playUiClick('claim');
              onClaim(ch.id);
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
          >
            Claim Reward
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <span className="text-xs font-cyber text-slate-500 tabular-nums mr-1">
              {pct}%
            </span>
            {canReroll && onReroll && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playUiClick('tap');
                  onReroll(ch.id);
                }}
                title="Spend 1 Free Daily Reroll Token to swap this quest"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/50 hover:border-cyan-300 text-[10px] font-cyber font-bold text-cyan-300 hover:text-white active:scale-95 transition whitespace-nowrap"
              >
                <RefreshCw className="w-3 h-3" />
                Free Reroll
              </button>
            )}
            {canCurrencyReroll && onCurrencyReroll && (
              <>
                <button
                  type="button"
                  disabled={coins < DAILY_CURRENCY_REROLL_COSTS.coins}
                  onClick={() => {
                    soundManager.playUiClick('tap');
                    onCurrencyReroll(ch.id, 'coins');
                  }}
                  title={`Reroll once per day for ${DAILY_CURRENCY_REROLL_COSTS.coins} Coins`}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-amber-500/50 hover:border-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-cyber font-bold text-amber-300 hover:text-white active:scale-95 transition whitespace-nowrap tabular-nums"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  {DAILY_CURRENCY_REROLL_COSTS.coins}c
                </button>
                <button
                  type="button"
                  disabled={crystals < DAILY_CURRENCY_REROLL_COSTS.crystals}
                  onClick={() => {
                    soundManager.playUiClick('tap');
                    onCurrencyReroll(ch.id, 'crystals');
                  }}
                  title={`Reroll once per day for ${DAILY_CURRENCY_REROLL_COSTS.crystals} Crystals`}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/50 hover:border-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-cyber font-bold text-cyan-300 hover:text-white active:scale-95 transition whitespace-nowrap tabular-nums"
                >
                  <RefreshCw className="w-2.5 h-2.5" />
                  {DAILY_CURRENCY_REROLL_COSTS.crystals}g
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const WeeklyBountyCard: React.FC<{
  bounty: WeeklyBounty;
  armorAlreadyOwned: boolean;
  isBursting?: boolean;
  onClaim: (id: string) => void;
}> = ({ bounty, armorAlreadyOwned, isBursting = false, onClaim }) => {
  const pct = Math.min(100, Math.floor((bounty.progress / bounty.target) * 100));
  const isReady = bounty.progress >= bounty.target && !bounty.claimed;

  return (
    <div
      className={`relative rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition overflow-visible ${
        isBursting
          ? 'bg-gradient-to-r from-purple-950/95 via-amber-950/75 to-emerald-950/85 border-amber-300 shadow-[0_0_30px_rgba(250,204,21,0.5)]'
          : bounty.claimed
          ? 'bg-slate-950/60 border-emerald-700/50'
          : isReady
          ? 'bg-gradient-to-r from-purple-950/90 to-slate-900 border-amber-400 shadow-lg shadow-amber-950/30'
          : 'bg-slate-900/80 border-purple-800/50'
      }`}
    >
      <ClaimBurstOverlay
        active={isBursting}
        roundedClass="rounded-2xl"
        anchor="right"
        ringColorClass="border-fuchsia-300/95"
      />
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            <h4 className="font-game font-bold text-base text-white">{bounty.title}</h4>
            {bounty.seasonBadge && (
              <span className="px-2 py-0.5 rounded-md bg-purple-950/90 border border-purple-500/55 text-[10px] font-cyber font-bold text-purple-200 uppercase whitespace-nowrap">
                {bounty.seasonBadge}
              </span>
            )}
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
            onClick={() => {
              soundManager.playUiClick('claim');
              onClaim(bounty.id);
            }}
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
  coins = 0,
  crystals = 0,
  onClaimDailyBonus,
  onClaimDailyCheckpoint,
  onClaimChallengeReward,
  onClaimDailyQuestMilestone,
  onClaimQuestStreakTier,
  onClaimAchievementTier,
  onClaimWeeklyBounty,
  onClaimStreakMilestone,
  onSelectVanityAura,
  onRefreshMiniMissions,
  onRerollDailyQuest,
  onRerollDailyQuestWithCurrency,
  onWatchRefreshQuestsAd,
  onClaimInstantSupply,
  onBack,
}) => {
  const freeRerollAvailable = hasFreeDailyQuestRerollToken(dailyState);
  const currencyRerollAvailable = hasCurrencyDailyQuestReroll(dailyState);
  const supplyStatus = getDailySupplyDropStatus(dailyState);
  const supplyBoosterMeta =
    PRE_RUN_BOOSTERS.find((b) => b.id === supplyStatus.boosterId) || PRE_RUN_BOOSTERS[0];
  const [activeTab, setActiveTab] = useState<'quests' | 'achievements' | 'streak' | 'archive'>('quests');
  const [taskFilter, setTaskFilter] = useState<
    'all' | 'uncompleted' | 'active' | 'claimable' | 'completed'
  >('all');
  const [questSearchQuery, setQuestSearchQuery] = useState('');
  const [questCategoryFilter, setQuestCategoryFilter] = useState<
    'all' | 'mobility' | 'loot' | 'combat'
  >('all');
  const [bountyFilter, setBountyFilter] = useState<
    'all' | 'uncompleted' | 'claimable' | 'claimed'
  >('all');
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});
  const [showStreakCalendarPopup, setShowStreakCalendarPopup] = useState(false);
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<number>(
    () => ((Math.max(1, dailyState.loginStreak) - 1) % DAILY_LOGIN_REWARDS.length) + 1
  );
  const [archiveFilter, setArchiveFilter] = useState<'all' | 'quests' | 'achievements' | 'daily' | 'weekly'>('all');
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const triggerClaimBurst = (id: string) => {
    const token = Date.now() + Math.random();
    setBurstMap((prev) => ({ ...prev, [id]: token }));
    fireStreakConfetti();
    window.setTimeout(() => {
      setBurstMap((prev) => {
        if (prev[id] !== token) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 820);
  };

  const nowDate = new Date(nowTick);
  const dailyCountdown = getTimeUntilNextDailyReset(nowDate);
  const weeklyCountdown = getTimeUntilNextWeeklyReset(nowDate);
  const claimedStreakMilestones = new Set(dailyState.claimedStreakMilestones || []);

  const todayLoginReward = getRewardForLoginStreak(dailyState.loginStreak);
  const currentDayInCycle =
    ((Math.max(1, dailyState.loginStreak) - 1) % DAILY_LOGIN_REWARDS.length) + 1;
  const miniMissions = dailyState.miniMissions || [];
  const weeklyBounties = dailyState.weeklyBounties || [];
  const weeklyStreakInfo = getWeeklyStreakMultiplier(dailyState.weeklyCompletionStreak || 0);
  const dailyQuestStreakDays = dailyState.dailyQuestStreak || 0;
  const dailyQuestStreakBonus = getDailyQuestStreakBonus(dailyQuestStreakDays);
  const claimedDailyQuestStreakTiers = dailyState.claimedDailyQuestStreakTiers || [];

  const normalizedSearch = questSearchQuery.trim().toLowerCase();
  const matchesQuestSearch = (item: {
    title: string;
    description: string;
    metric: string;
    seasonName?: string;
    rewardArmorName?: string;
  }) => {
    if (!normalizedSearch) return true;
    const haystack = [
      item.title,
      item.description,
      item.metric.replace(/_/g, ' '),
      item.seasonName || '',
      item.rewardArmorName || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedSearch);
  };

  const matchesQuestCategory = (metric: string) => {
    if (questCategoryFilter === 'mobility') {
      return ['distance', 'jumps', 'slides', 'dashes'].includes(metric);
    }
    if (questCategoryFilter === 'loot') {
      return ['coins', 'crystals'].includes(metric);
    }
    if (questCategoryFilter === 'combat') {
      return ['obstacles_cleared', 'max_combo'].includes(metric);
    }
    return true;
  };

  const matchesTaskFilter = (item: { progress: number; target: number; claimed: boolean }) => {
    if (taskFilter === 'uncompleted') return !item.claimed;
    if (taskFilter === 'active') return item.progress < item.target && !item.claimed;
    if (taskFilter === 'claimable') return item.progress >= item.target && !item.claimed;
    if (taskFilter === 'completed') return item.claimed;
    return true;
  };

  const filteredDailyChallenges = dailyState.challenges.filter(
    (ch) =>
      matchesTaskFilter(ch) &&
      matchesQuestCategory(ch.metric) &&
      matchesQuestSearch(ch)
  );
  const filteredMiniMissions = miniMissions.filter(
    (mm) =>
      matchesTaskFilter(mm) &&
      matchesQuestCategory(mm.metric) &&
      matchesQuestSearch(mm)
  );
  const matchingTab1WeeklyBounties = weeklyBounties.filter(
    (wb) =>
      matchesTaskFilter(wb) &&
      matchesQuestCategory(wb.metric) &&
      matchesQuestSearch(wb)
  );
  const allQuestsList = [...dailyState.challenges, ...miniMissions];
  const taskFilterCounts = {
    all: allQuestsList.length,
    uncompleted: allQuestsList.filter((c) => !c.claimed).length,
    active: allQuestsList.filter((c) => c.progress < c.target && !c.claimed).length,
    claimable: allQuestsList.filter((c) => c.progress >= c.target && !c.claimed).length,
    completed: allQuestsList.filter((c) => c.claimed).length,
  };

  const filteredWeeklyBounties = weeklyBounties.filter((wb) => {
    const isArmorOwned = unlockedArmors.includes(wb.rewardArmorId);
    const isClaimed = wb.claimed || isArmorOwned;
    const isReady = wb.progress >= wb.target && !isClaimed;
    if (bountyFilter === 'uncompleted' && isClaimed) return false;
    if (bountyFilter === 'claimable' && !isReady) return false;
    if (bountyFilter === 'claimed' && !isClaimed) return false;
    return matchesQuestSearch(wb);
  });

  const missionHistory = dailyState.missionHistory || [];
  const unclaimedHistoryCount = missionHistory.filter((h) => !h.claimed).length;
  const totalHistoryCoins = missionHistory
    .filter((h) => h.claimed)
    .reduce((sum, h) => sum + h.rewardCoins, 0);
  const totalHistoryCrystals = missionHistory
    .filter((h) => h.claimed)
    .reduce((sum, h) => sum + h.rewardCrystals, 0);
  const uniqueArchiveDays = new Set(missionHistory.map((h) => h.dateKey)).size;
  const filteredHistory =
    archiveFilter === 'all' || archiveFilter === 'quests'
      ? missionHistory
      : archiveFilter === 'achievements'
      ? []
      : missionHistory.filter((h) => h.source === archiveFilter);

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

  const historicalAchievements = ACHIEVEMENT_DEFINITIONS.flatMap((def) => {
    const prog = achievementProgressList.find((a) => a.id === def.id);
    if (!prog || !prog.claimedTiers || prog.claimedTiers.length === 0) return [];
    return def.tiers
      .filter((tier) => prog.claimedTiers.includes(tier.tier))
      .map((tier) => ({
        id: `${def.id}_tier_${tier.tier}`,
        achievementId: def.id,
        title: def.title,
        rankLabel: tier.rankLabel,
        tierNumber: tier.tier,
        description: def.description,
        target: tier.target,
        metric: def.metric,
        rewardCoins: tier.rewardCoins,
        rewardCrystals: tier.rewardCrystals,
        rewardSpins: tier.rewardSpins,
        rewardTrailName: tier.rewardTrailName,
        rewardHeroName: tier.rewardHeroName,
        isMaxTier: tier.tier === def.tiers.length,
      }));
  });

  const historicalAchievementsCoins = historicalAchievements.reduce(
    (sum, a) => sum + (a.rewardCoins || 0),
    0
  );
  const historicalAchievementsCrystals = historicalAchievements.reduce(
    (sum, a) => sum + (a.rewardCrystals || 0),
    0
  );

  const questStreakClaimableCount = DAILY_QUEST_STREAK_TIERS.filter(
    (t) => dailyQuestStreakDays >= t.days && !claimedDailyQuestStreakTiers.includes(t.days)
  ).length;

  const questsClaimableCount =
    dailyState.challenges.filter((c) => c.progress >= c.target && !c.claimed).length +
    miniMissions.filter((m) => m.progress >= m.target && !m.claimed).length +
    (checkpointReadyToClaim ? 1 : 0) +
    (t1Ready ? 1 : 0) +
    (t2Ready ? 1 : 0) +
    questStreakClaimableCount;

  const unclaimedMilestonesCount = LOGIN_STREAK_MILESTONES.filter(
    (ms) => dailyState.loginStreak >= ms.days && !claimedStreakMilestones.has(ms.days)
  ).length;

  const streakClaimableCount =
    (dailyState.dailyBonusClaimed ? 0 : 1) +
    weeklyBounties.filter((w) => w.progress >= w.target && !w.claimed).length +
    unclaimedMilestonesCount;

  const monthLabel = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const calendarCells = buildMonthCalendarCells(dailyState.loginDates || []);
  const unlockedAuras = dailyState.unlockedAuras || [];

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800 max-w-4xl mx-auto w-full">
        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('back');
            onBack();
          }}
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
          onClick={() => {
            soundManager.playUiClick('tab');
            setActiveTab('quests');
          }}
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
          onClick={() => {
            soundManager.playUiClick('tab');
            setActiveTab('achievements');
          }}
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
          onClick={() => {
            soundManager.playUiClick('tab');
            setActiveTab('streak');
          }}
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

        <button
          type="button"
          onClick={() => {
            soundManager.playUiClick('tab');
            setActiveTab('archive');
          }}
          className={`px-4 py-2 rounded-xl font-game font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 transition whitespace-nowrap ${
            activeTab === 'archive'
              ? 'bg-emerald-400 text-slate-950 shadow-md shadow-emerald-400/25'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <History className="w-4 h-4 shrink-0" />
          <span>Quest Archive</span>
          {unclaimedHistoryCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none tabular-nums">
              {unclaimedHistoryCount}
            </span>
          )}
        </button>
      </div>

      <div className="max-w-4xl mx-auto w-full py-5 space-y-6">
        {/* Live Countdown Timer Widget for Quest Rotation, Weekly Bounties & Streak Resets */}
        <div className="rounded-2xl border border-cyan-500/40 bg-slate-900/85 px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                Daily &amp; Procedural Rotation
              </div>
              <div className="text-sm font-game font-black text-cyan-300 tabular-nums">
                {dailyCountdown.formattedHms}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                Login Streak Reset Window
              </div>
              <div className="text-sm font-game font-black text-amber-300 tabular-nums">
                {dailyCountdown.formattedHms}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Crown className="w-4 h-4 text-purple-400 shrink-0" />
            <div>
              <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                Weekly Bounty Rotation
              </div>
              <div className="text-sm font-game font-black text-purple-300 tabular-nums">
                {weeklyCountdown.formattedHms}
              </div>
            </div>
          </div>
        </div>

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

              <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800 relative">
                <div
                  style={{ width: `${Math.min(100, (completedDailyQuestsCount / 4) * 100)}%` }}
                  className="relative h-full rounded-full transition-all duration-300 bg-gradient-to-r from-cyan-400 via-amber-400 to-orange-400 shadow-[0_0_12px_rgba(251,191,36,0.45)] overflow-hidden"
                >
                  {completedDailyQuestsCount > 0 && (
                    <span className="animate-quest-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Chest 1: 2/4 */}
                <div
                  className={`relative rounded-xl border p-3.5 flex items-center justify-between gap-3 transition overflow-visible ${
                    burstMap['chest_t1']
                      ? 'border-amber-300 bg-emerald-950/75 shadow-[0_0_24px_rgba(250,204,21,0.5)]'
                      : 'border-slate-700 bg-slate-950/75'
                  }`}
                >
                  <ClaimBurstOverlay
                    active={Boolean(burstMap['chest_t1'])}
                    roundedClass="rounded-xl"
                    anchor="right"
                  />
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
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('chest_t1');
                        onClaimDailyQuestMilestone(1);
                      }}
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
                <div
                  className={`relative rounded-xl border p-3.5 flex items-center justify-between gap-3 transition overflow-visible ${
                    burstMap['chest_t2']
                      ? 'border-amber-300 bg-amber-950/80 shadow-[0_0_28px_rgba(250,204,21,0.6)]'
                      : 'border-amber-500/45 bg-slate-950/75'
                  }`}
                >
                  <ClaimBurstOverlay
                    active={Boolean(burstMap['chest_t2'])}
                    roundedClass="rounded-xl"
                    anchor="right"
                    ringColorClass="border-cyan-300"
                  />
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
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('chest_t2');
                        onClaimDailyQuestMilestone(2);
                      }}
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

            {/* 3-Day & 7-Day Consecutive Full Daily Quest Streak Milestone Chests */}
            <div className="rounded-2xl border border-cyan-500/50 bg-gradient-to-r from-cyan-950/45 via-slate-900 to-purple-950/45 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-game font-bold text-lg text-cyan-300 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-400" />
                    Consecutive Daily Quest Streak Chests
                  </h3>
                  <p className="text-xs font-cyber text-slate-300 mt-0.5">
                    {dailyQuestStreakBonus.bonusPct > 0
                      ? `Active: ${dailyQuestStreakBonus.label} applied to all quest & mini-mission claims.`
                      : 'Finish all 4 daily quests on consecutive days to unlock 3-Day & 7-Day Chests plus up to +50% bounty bonuses.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {dailyQuestStreakBonus.bonusPct > 0 && (
                    <span className="px-2.5 py-1.5 rounded-xl bg-amber-950/90 border border-amber-400/75 text-xs font-game font-black text-amber-300 tabular-nums shadow-[0_0_14px_rgba(251,191,36,0.3)]">
                      {dailyQuestStreakBonus.multiplier.toFixed(2).replace(/\.00$/, '.0')}X BOUNTY
                    </span>
                  )}
                  <span className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-cyan-400/60 text-xs font-game font-black text-cyan-200 tabular-nums shadow-[0_0_12px_rgba(34,211,238,0.25)]">
                    {dailyQuestStreakDays} Consecutive {dailyQuestStreakDays === 1 ? 'Day' : 'Days'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DAILY_QUEST_STREAK_TIERS.map((tier) => {
                  const pct = Math.min(100, Math.round((dailyQuestStreakDays / tier.days) * 100));
                  const isClaimed = claimedDailyQuestStreakTiers.includes(tier.days);
                  const isReady = dailyQuestStreakDays >= tier.days && !isClaimed;
                  const cardBurstKey = `quest_streak_${tier.days}`;
                  const boosterMeta = PRE_RUN_BOOSTERS.find((b) => b.id === tier.rewardBoosterId);

                  return (
                    <div
                      key={tier.days}
                      className={`relative rounded-xl border p-4 space-y-3 transition overflow-visible ${
                        burstMap[cardBurstKey]
                          ? 'border-amber-300 bg-emerald-950/80 shadow-[0_0_26px_rgba(34,211,238,0.55)]'
                          : isClaimed
                          ? 'border-emerald-700/60 bg-slate-950/75'
                          : isReady
                          ? 'border-amber-400 bg-gradient-to-br from-amber-950/65 to-slate-950 shadow-lg shadow-amber-950/35'
                          : 'border-slate-800 bg-slate-950/80'
                      }`}
                    >
                      <ClaimBurstOverlay
                        active={Boolean(burstMap[cardBurstKey])}
                        roundedClass="rounded-xl"
                        anchor="right"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-game font-bold text-sm text-white flex items-center gap-1.5">
                            <Crown className={`w-4 h-4 ${tier.days === 7 ? 'text-amber-300' : 'text-cyan-300'}`} />
                            {tier.title}
                          </div>
                          <p className="text-[11px] font-cyber text-slate-400 mt-0.5">{tier.subtitle}</p>
                        </div>
                        <span className="text-xs font-cyber font-bold text-cyan-300 tabular-nums shrink-0">
                          {Math.min(dailyQuestStreakDays, tier.days)}/{tier.days}d
                        </span>
                      </div>

                      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`relative h-full rounded-full transition-all duration-300 overflow-hidden ${
                            isReady || isClaimed
                              ? 'bg-gradient-to-r from-emerald-400 to-amber-300'
                              : 'bg-gradient-to-r from-cyan-500 to-purple-500'
                          }`}
                        >
                          {pct > 0 && (
                            <span className="animate-quest-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-cyber font-bold tabular-nums">
                          <span className="text-amber-300">+{tier.rewardCoins}c</span>
                          <span className="text-cyan-300 flex items-center gap-0.5">
                            <Gem className="w-3 h-3 text-cyan-300 drop-shadow-[0_0_5px_rgba(34,211,238,0.9)]" />
                            +{tier.rewardCrystals}g
                          </span>
                          <span className="text-purple-300">+{tier.rewardSpins} Spin</span>
                          {boosterMeta && (
                            <span className="text-emerald-300">+1 {boosterMeta.label}</span>
                          )}
                        </div>

                        {isClaimed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-cyber font-bold text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            Claimed
                          </span>
                        ) : isReady && onClaimQuestStreakTier ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playUiClick('claim');
                              triggerClaimBurst(cardBurstKey);
                              onClaimQuestStreakTier(tier.days);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase hover:brightness-110 active:scale-95 transition whitespace-nowrap"
                          >
                            {tier.days === 7 ? 'Open 7d Chest' : 'Claim 3d Tier'}
                          </button>
                        ) : (
                          <span className="text-[11px] font-cyber text-slate-500 tabular-nums">
                            {pct}% Ready
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Daily Checkpoint: 1000m Single-Session Currency Chest */}
            <div
              className={`relative rounded-2xl border p-5 space-y-3.5 transition overflow-visible ${
                burstMap['daily_checkpoint']
                  ? 'border-amber-300 bg-emerald-950/75 shadow-[0_0_28px_rgba(250,204,21,0.55)]'
                  : checkpoint.claimed
                  ? 'border-emerald-700/50 bg-slate-900/65'
                  : checkpointReadyToClaim
                  ? 'border-amber-400 bg-gradient-to-r from-amber-950/75 via-slate-900 to-cyan-950/60 shadow-lg shadow-amber-950/40'
                  : 'border-cyan-500/45 bg-slate-900/80'
              }`}
            >
              <ClaimBurstOverlay
                active={Boolean(burstMap['daily_checkpoint'])}
                roundedClass="rounded-2xl"
                anchor="right"
              />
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
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('daily_checkpoint');
                        onClaimDailyCheckpoint();
                      }}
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

            {/* Daily Instant Crystal & Free Booster Drops */}
            {onClaimInstantSupply && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`relative rounded-2xl border p-4 flex items-center justify-between gap-3 transition overflow-visible ${
                    burstMap['supply_crystals']
                      ? 'border-cyan-300 bg-cyan-950/85 shadow-[0_0_26px_rgba(34,211,238,0.55)]'
                      : 'border-cyan-500/45 bg-gradient-to-r from-cyan-950/60 to-slate-900'
                  }`}
                >
                  <ClaimBurstOverlay
                    active={Boolean(burstMap['supply_crystals'])}
                    roundedClass="rounded-2xl"
                    anchor="right"
                    ringColorClass="border-cyan-300"
                  />
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
                      <Gem className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-game font-bold text-sm text-white">
                        Daily Instant Crystals
                      </div>
                      <div className="text-xs font-cyber text-cyan-300 tabular-nums">
                        +{supplyStatus.crystalsAmount} Rift Crystals Ready
                      </div>
                    </div>
                  </div>
                  {supplyStatus.crystalsReady ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('supply_crystals');
                        onClaimInstantSupply('crystals');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-game font-black text-xs uppercase hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
                    >
                      Claim +{supplyStatus.crystalsAmount}g
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-cyber font-bold text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Claimed
                    </span>
                  )}
                </div>

                <div
                  className={`relative rounded-2xl border p-4 flex items-center justify-between gap-3 transition overflow-visible ${
                    burstMap['supply_booster']
                      ? 'border-emerald-300 bg-emerald-950/85 shadow-[0_0_26px_rgba(52,211,153,0.55)]'
                      : 'border-emerald-500/45 bg-gradient-to-r from-emerald-950/60 to-slate-900'
                  }`}
                >
                  <ClaimBurstOverlay
                    active={Boolean(burstMap['supply_booster'])}
                    roundedClass="rounded-2xl"
                    anchor="right"
                    ringColorClass="border-emerald-300"
                  />
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-game font-bold text-sm text-white">
                        Daily Free Booster Drop
                      </div>
                      <div className="text-xs font-cyber text-emerald-300">
                        +1 {supplyBoosterMeta.label} Charge
                      </div>
                    </div>
                  </div>
                  {supplyStatus.boosterReady ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('supply_booster');
                        onClaimInstantSupply('booster');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-400 text-slate-950 font-game font-black text-xs uppercase hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
                    >
                      Claim Free
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-cyber font-bold text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Claimed
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Dedicated Quest & Bounty Search + Filtering Bar */}
            <div className="rounded-2xl border border-cyan-500/35 bg-slate-900/85 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={questSearchQuery}
                    onChange={(e) => setQuestSearchQuery(e.target.value)}
                    placeholder="Search quests, mini-missions, or uncompleted bounties (e.g. jump, combo, coins)..."
                    aria-label="Search quests and bounties"
                    className="w-full pl-9 pr-9 py-2 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 outline-none text-xs font-cyber text-white placeholder:text-slate-500 transition"
                  />
                  {questSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setQuestSearchQuery('')}
                      aria-label="Clear quest search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white transition"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Category Focus */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {(
                    [
                      { id: 'all', label: 'All Types' },
                      { id: 'mobility', label: 'Mobility' },
                      { id: 'loot', label: 'Coins & Gems' },
                      { id: 'combat', label: 'Combo & Clear' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('tap');
                        setQuestCategoryFilter(cat.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-cyber font-bold text-[11px] transition whitespace-nowrap ${
                        questCategoryFilter === cat.id
                          ? 'bg-purple-500 text-white shadow-sm shadow-purple-500/30'
                          : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                <div className="flex items-center gap-2 text-xs font-cyber font-bold text-slate-300">
                  <Filter className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Filter Quests &amp; Bounties:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'uncompleted', label: 'Uncompleted' },
                      { id: 'active', label: 'In Progress' },
                      { id: 'claimable', label: 'Claimable' },
                      { id: 'completed', label: 'Completed' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('tap');
                        setTaskFilter(f.id);
                      }}
                      className={`px-3 py-1 rounded-xl font-cyber font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap ${
                        taskFilter === f.id
                          ? f.id === 'claimable'
                            ? 'bg-amber-400 text-slate-950 shadow-sm shadow-amber-400/30'
                            : f.id === 'uncompleted'
                            ? 'bg-emerald-400 text-slate-950 shadow-sm shadow-emerald-400/30'
                            : 'bg-cyan-400 text-slate-950 shadow-sm shadow-cyan-400/30'
                          : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                      }`}
                    >
                      <span>{f.label}</span>
                      <span className="text-[10px] opacity-80 tabular-nums">({taskFilterCounts[f.id]})</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Today's Real-Time Trackable Daily Challenges */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-game font-bold text-lg text-cyan-300 flex items-center gap-2">
                    <Flame className="w-5 h-5 text-cyan-400" />
                    Today&apos;s Quests
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-cyber mt-0.5">
                    <span
                      className={`font-bold tabular-nums ${
                        freeRerollAvailable ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {freeRerollAvailable ? '1 Free Reroll Ready' : 'Free Token Used'}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span
                      className={`font-bold tabular-nums ${
                        currencyRerollAvailable ? 'text-cyan-300' : 'text-slate-500'
                      }`}
                    >
                      {currencyRerollAvailable
                        ? `1/Day Coin/Crystal Reroll Ready`
                        : 'Daily Currency Reroll Used'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-cyber text-cyan-300 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    Resets {dailyCountdown.formattedHms}
                  </span>
                  {onWatchRefreshQuestsAd && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('tap');
                        onWatchRefreshQuestsAd();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-cyan-500/20 border border-amber-400/65 hover:border-amber-300 text-amber-200 hover:text-white active:scale-95 text-xs font-cyber font-bold transition whitespace-nowrap"
                      title="Watch Rewarded Video Ad to instantly refresh incomplete daily quests"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
                      Instant Refresh (Ad)
                    </button>
                  )}
                </div>
              </div>

              {filteredDailyChallenges.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-center text-xs font-cyber text-slate-400">
                  No daily quests match the <strong className="text-cyan-300">{taskFilter}</strong> filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredDailyChallenges.map((ch) => (
                    <MissionCard
                      key={ch.id}
                      challenge={ch}
                      accent="cyan"
                      isBursting={Boolean(burstMap[ch.id])}
                      onClaim={(id) => {
                        triggerClaimBurst(id);
                        onClaimChallengeReward(id);
                      }}
                      canReroll={freeRerollAvailable && Boolean(onRerollDailyQuest)}
                      onReroll={onRerollDailyQuest}
                      canCurrencyReroll={
                        currencyRerollAvailable && Boolean(onRerollDailyQuestWithCurrency)
                      }
                      coins={coins}
                      crystals={crystals}
                      onCurrencyReroll={onRerollDailyQuestWithCurrency}
                      streakMultiplier={dailyQuestStreakBonus.multiplier}
                      streakBonusPct={dailyQuestStreakBonus.bonusPct}
                    />
                  ))}
                </div>
              )}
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

              {filteredMiniMissions.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-center text-xs font-cyber text-slate-400">
                  No mini-missions match your current search/filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredMiniMissions.map((mm) => (
                    <MissionCard
                      key={mm.id}
                      challenge={mm}
                      accent="fuchsia"
                      isBursting={Boolean(burstMap[mm.id])}
                      onClaim={(id) => {
                        triggerClaimBurst(id);
                        onClaimChallengeReward(id);
                      }}
                      streakMultiplier={dailyQuestStreakBonus.multiplier}
                      streakBonusPct={dailyQuestStreakBonus.bonusPct}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Matching Weekly Bounties surfaced directly when searching or filtering uncompleted */}
            {(normalizedSearch.length > 0 || taskFilter === 'uncompleted' || taskFilter === 'claimable') &&
              matchingTab1WeeklyBounties.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-game font-bold text-lg text-pink-300 flex items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-400" />
                      Matching Weekly Bounties ({matchingTab1WeeklyBounties.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('tab');
                        setActiveTab('streak');
                      }}
                      className="text-xs font-cyber font-bold text-purple-300 hover:text-white underline underline-offset-4 transition"
                    >
                      View All in Streak &amp; Weekly →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {matchingTab1WeeklyBounties.map((wb) => (
                      <WeeklyBountyCard
                        key={`tab1_${wb.id}`}
                        bounty={wb}
                        armorAlreadyOwned={unlockedArmors.includes(wb.rewardArmorId)}
                        isBursting={Boolean(burstMap[`weekly_${wb.id}`])}
                        onClaim={(id) => {
                          triggerClaimBurst(`weekly_${id}`);
                          onClaimWeeklyBounty(id);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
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

                const achBurstKey = `ach_${def.id}`;
                return (
                  <div
                    key={def.id}
                    className={`relative rounded-2xl border p-5 space-y-3.5 transition overflow-visible ${
                      burstMap[achBurstKey]
                        ? 'border-amber-300 bg-gradient-to-r from-amber-950/85 via-emerald-950/75 to-cyan-950/80 shadow-[0_0_28px_rgba(250,204,21,0.5)]'
                        : allClaimed
                        ? 'border-emerald-700/60 bg-slate-950/70'
                        : nextClaimableTier
                        ? 'border-amber-400 bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 shadow-lg shadow-amber-950/30'
                        : 'border-slate-800 bg-slate-900/75'
                    }`}
                  >
                    <ClaimBurstOverlay
                      active={Boolean(burstMap[achBurstKey])}
                      roundedClass="rounded-2xl"
                      anchor="right"
                    />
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
                          onClick={() => {
                            soundManager.playUiClick('claim');
                            triggerClaimBurst(`ach_${def.id}`);
                            onClaimAchievementTier(def.id, nextClaimableTier.tier);
                          }}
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
            {/* 14-Day Login Calendar & Permanent Streak Score Multiplier Tracker */}
            <div
              className={`relative rounded-2xl border p-5 space-y-4 overflow-visible transition ${
                burstMap['daily_login_bonus']
                  ? 'border-amber-300 bg-amber-950/55 shadow-[0_0_30px_rgba(250,204,21,0.5)]'
                  : 'border-amber-500/40 bg-slate-900/80'
              }`}
            >
              <ClaimBurstOverlay
                active={Boolean(burstMap['daily_login_bonus'])}
                roundedClass="rounded-2xl"
                anchor="right"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-amber-300 font-game font-bold text-lg">
                    <Calendar className="w-5 h-5 text-amber-400" />
                    <span>
                      14-Day Login Calendar · Streak: {dailyState.loginStreak}{' '}
                      {dailyState.loginStreak === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-cyber mt-1">
                    Log in consecutively to earn escalating coin, crystal, booster &amp; spin rewards plus permanent Score Multipliers.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playUiClick('tap');
                      setSelectedCalendarDay(currentDayInCycle);
                      setShowStreakCalendarPopup(true);
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-cyan-500/60 hover:border-cyan-300 text-cyan-200 hover:text-white font-game font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    <Calendar className="w-4 h-4 text-cyan-300" />
                    14-Day Calendar Pop-Up
                  </button>

                  {dailyState.dailyBonusClaimed ? (
                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-cyber font-bold text-xs shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Today&apos;s Bonus Claimed
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('daily_login_bonus');
                        onClaimDailyBonus();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:brightness-110 active:scale-95 transition shrink-0 shadow-lg shadow-amber-500/25 whitespace-nowrap"
                    >
                      <Gift className="w-4 h-4" />
                      Claim +{todayLoginReward.coins}c &amp; +{todayLoginReward.crystals}g
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 pt-1">
                {DAILY_LOGIN_REWARDS.map((tier) => {
                  const isPast = tier.day < currentDayInCycle;
                  const isToday = tier.day === currentDayInCycle;
                  const isClaimedToday = isToday && dailyState.dailyBonusClaimed;

                  return (
                    <button
                      type="button"
                      key={tier.day}
                      onClick={() => {
                        setSelectedCalendarDay(tier.day);
                        setShowStreakCalendarPopup(true);
                      }}
                      className={`rounded-xl p-2 border text-center flex flex-col items-center justify-between gap-0.5 transition hover:border-cyan-400 ${
                        isToday
                          ? 'bg-amber-950/60 border-amber-400 text-amber-200 ring-1 ring-amber-400/50'
                          : isPast
                          ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
                          : 'bg-slate-950/80 border-slate-800 text-slate-400'
                      }`}
                    >
                      <span className="text-[10px] font-cyber font-bold">D{tier.day}</span>
                      <div className="text-[10px] sm:text-xs font-game font-bold tabular-nums text-amber-300">
                        {tier.coins}c
                      </div>
                      <div className="text-[10px] font-cyber tabular-nums text-cyan-300">
                        {tier.crystals}g
                      </div>
                      {tier.spins && (
                        <span className="text-[9px] font-cyber text-purple-300">+{tier.spins} Spin</span>
                      )}
                      {tier.boosterId && (
                        <span className="text-[9px] font-cyber text-emerald-300">+{tier.boosterId}</span>
                      )}
                      <span className="text-[9px] font-cyber">
                        {isPast || isClaimedToday ? 'Claimed' : isToday ? 'Ready' : 'Locked'}
                      </span>
                    </button>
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

              {/* Unique Login Streak Milestones */}
              <div className="space-y-2 pt-1">
                <div className="text-xs font-cyber font-bold uppercase tracking-wider text-amber-300">
                  Unique Login Streak Milestones · Passive Vault Boosts
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {LOGIN_STREAK_MILESTONES.map((ms) => {
                    const reached = dailyState.loginStreak >= ms.days;
                    const claimed = claimedStreakMilestones.has(ms.days);
                    const msBurstKey = `streak_ms_${ms.days}`;
                    return (
                      <div
                        key={ms.days}
                        className={`relative rounded-xl border p-2.5 flex flex-col justify-between gap-2 overflow-visible transition ${
                          burstMap[msBurstKey]
                            ? 'bg-emerald-950/75 border-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.5)]'
                            : claimed
                            ? 'bg-emerald-950/35 border-emerald-700/50'
                            : reached
                            ? 'bg-amber-950/55 border-amber-400/80'
                            : 'bg-slate-950/75 border-slate-800'
                        }`}
                      >
                        <ClaimBurstOverlay
                          active={Boolean(burstMap[msBurstKey])}
                          roundedClass="rounded-xl"
                          anchor="center"
                        />
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-cyber font-bold">
                            <span className="text-amber-300 tabular-nums">Day {ms.days}</span>
                            <span className="text-cyan-300 tabular-nums">+{ms.passiveBonusPct}% Vault</span>
                          </div>
                          <div className="font-game font-bold text-xs text-white mt-0.5">
                            {ms.title}
                          </div>
                          <div className="text-[10px] font-cyber text-slate-300 tabular-nums mt-0.5">
                            +{ms.rewardCoins}c · +{ms.rewardCrystals}g
                            {ms.rewardSpins ? ` · +${ms.rewardSpins} Spin` : ''}
                          </div>
                        </div>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-cyber font-bold text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            Claimed
                          </span>
                        ) : reached && onClaimStreakMilestone ? (
                          <button
                            type="button"
                            onClick={() => {
                              soundManager.playUiClick('claim');
                              triggerClaimBurst(msBurstKey);
                              onClaimStreakMilestone(ms.days);
                            }}
                            className="w-full py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-[10px] uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
                          >
                            Claim Milestone
                          </button>
                        ) : (
                          <span className="text-[10px] font-cyber text-slate-500 tabular-nums">
                            {dailyState.loginStreak}/{ms.days} Days
                          </span>
                        )}
                      </div>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-game font-bold text-lg text-pink-300 flex items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-400" />
                      Weekly Seasonal Bounties
                    </h3>
                    {weeklyBounties[0]?.seasonName && (
                      <span className="px-2 py-0.5 rounded-lg bg-purple-950/85 border border-purple-400/55 text-[10px] font-cyber font-bold text-purple-200 uppercase">
                        {weeklyBounties[0].seasonName}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-cyber text-slate-400">
                    Rotating weekly seasonal challenges rewarding rare non-purchasable warrior armor suits.
                  </p>
                </div>
                <span className="text-xs font-cyber text-purple-300 tabular-nums">
                  Week: {dailyState.weeklyKey}
                </span>
              </div>

              {/* Visual Bonus Multiplier Indicator for Consecutive Weekly Completions */}
              <div className="rounded-2xl border border-purple-500/50 bg-gradient-to-r from-purple-950/75 via-slate-900 to-pink-950/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md shadow-purple-950/30">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400/30 to-purple-500/35 border border-amber-400/75 flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5 text-amber-300" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-game font-black text-sm sm:text-base text-amber-200 tabular-nums">
                        {weeklyStreakInfo.multiplier.toFixed(2)}x Weekly Bounty Multiplier
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-game font-black text-[10px] uppercase tabular-nums">
                        {weeklyStreakInfo.streak}w Streak
                      </span>
                    </div>
                    <p className="text-[11px] font-cyber text-slate-300 mt-0.5">
                      {weeklyStreakInfo.label} · Coin &amp; Crystal bounty payouts scale automatically each consecutive week!
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {[
                    { w: 1, label: '1w: 1.25x' },
                    { w: 2, label: '2w: 1.50x' },
                    { w: 3, label: '3w: 1.75x' },
                    { w: 4, label: '4w+: 2.00x' },
                  ].map((step) => {
                    const active = weeklyStreakInfo.streak >= step.w;
                    return (
                      <span
                        key={step.w}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-cyber font-bold tabular-nums ${
                          active
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                            : 'bg-slate-950/80 border-slate-800 text-slate-500'
                        }`}
                      >
                        {step.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Weekly Bounty Filter & Search Bar */}
              <div className="rounded-2xl border border-purple-500/35 bg-slate-900/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-purple-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={questSearchQuery}
                    onChange={(e) => setQuestSearchQuery(e.target.value)}
                    placeholder="Search weekly bounties or armor skins..."
                    aria-label="Search weekly bounties"
                    className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-purple-400 outline-none text-xs font-cyber text-white placeholder:text-slate-500 transition"
                  />
                  {questSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setQuestSearchQuery('')}
                      aria-label="Clear bounty search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'uncompleted', label: 'Uncompleted' },
                      { id: 'claimable', label: 'Ready' },
                      { id: 'claimed', label: 'Claimed' },
                    ] as const
                  ).map((bf) => (
                    <button
                      key={bf.id}
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('tap');
                        setBountyFilter(bf.id);
                      }}
                      className={`px-2.5 py-1 rounded-lg font-cyber font-bold text-[11px] transition whitespace-nowrap ${
                        bountyFilter === bf.id
                          ? 'bg-purple-400 text-slate-950'
                          : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
                      }`}
                    >
                      {bf.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredWeeklyBounties.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 text-center text-xs font-cyber text-slate-400">
                  No weekly bounties match your current filter or search.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {filteredWeeklyBounties.map((wb) => (
                    <WeeklyBountyCard
                      key={wb.id}
                      bounty={wb}
                      armorAlreadyOwned={unlockedArmors.includes(wb.rewardArmorId)}
                      isBursting={Boolean(burstMap[`weekly_${wb.id}`])}
                      onClaim={(id) => {
                        triggerClaimBurst(`weekly_${id}`);
                        onClaimWeeklyBounty(id);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'archive' && (
          <div className="space-y-5">
            {/* Archive Summary Stat Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-emerald-500/35 bg-slate-900/80 p-3.5">
                <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                  Missions Completed
                </div>
                <div className="font-game font-black text-2xl text-emerald-300 tabular-nums mt-0.5">
                  {missionHistory.length}
                </div>
              </div>
              <div className="rounded-2xl border border-cyan-500/35 bg-slate-900/80 p-3.5">
                <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                  Historical Achievements
                </div>
                <div className="font-game font-black text-2xl text-cyan-300 tabular-nums mt-0.5">
                  {historicalAchievements.length}
                </div>
              </div>
              <div className="rounded-2xl border border-amber-500/35 bg-slate-900/80 p-3.5">
                <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                  Archive Coins Claimed
                </div>
                <div className="font-game font-black text-2xl text-amber-300 tabular-nums mt-0.5">
                  {(totalHistoryCoins + historicalAchievementsCoins).toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-purple-500/35 bg-slate-900/80 p-3.5">
                <div className="text-[10px] font-cyber uppercase tracking-wider text-slate-400">
                  Crystals Claimed
                </div>
                <div className="font-game font-black text-2xl text-purple-300 tabular-nums mt-0.5">
                  {(totalHistoryCrystals + historicalAchievementsCrystals).toLocaleString()}
                </div>
              </div>
            </div>

            {/* Header + Category Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-game font-bold text-lg text-emerald-300 flex items-center gap-2">
                  <History className="w-5 h-5 text-emerald-400" />
                  Quest &amp; Achievement Archive
                </h3>
                <p className="text-xs font-cyber text-slate-400">
                  Chronological records of completed daily missions, weekly bounties, and unlocked historical achievements.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Records' },
                    { id: 'quests', label: 'Quests' },
                    { id: 'achievements', label: 'Achievements' },
                    { id: 'daily', label: 'Daily' },
                    { id: 'weekly', label: 'Weekly' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setArchiveFilter(item.id)}
                    className={`px-3 py-1.5 rounded-lg font-cyber font-bold text-xs uppercase tracking-wider transition whitespace-nowrap ${
                      archiveFilter === item.id
                        ? 'bg-emerald-400 text-slate-950 font-black shadow-md shadow-emerald-400/20'
                        : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 1: Historical Achievements Records */}
            {(archiveFilter === 'achievements' || archiveFilter === 'all') && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="font-game font-bold text-sm sm:text-base text-amber-300 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    Historical Achievements Chronicle ({historicalAchievements.length})
                  </h4>
                  <span className="text-[11px] font-cyber text-slate-400">
                    {totalTiersClaimed} / {totalTiersPossible} Tiers Mastered
                  </span>
                </div>

                {historicalAchievements.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-xs font-cyber text-slate-400">
                    No achievement tiers claimed yet. Complete distance, combo, coin, and acrobatics achievements in the Achievements tab to permanently record historical trophies here!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {historicalAchievements.map((ach) => (
                      <div
                        key={ach.id}
                        className="rounded-2xl border border-amber-500/40 bg-slate-900/75 p-4 flex flex-col justify-between gap-3 shadow-md shadow-amber-950/20"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-400/50 text-[10px] font-cyber font-bold text-amber-300 uppercase">
                              {ach.rankLabel} Tier {ach.tierNumber}
                            </span>
                            <span className="text-[11px] font-cyber font-bold text-cyan-300 tabular-nums">
                              Target: {ach.target.toLocaleString()}
                            </span>
                          </div>

                          <h5 className="font-game font-bold text-sm text-white flex items-center gap-1.5">
                            <Award className="w-4 h-4 text-amber-400 shrink-0" />
                            {ach.title}
                          </h5>
                          <p className="text-xs font-cyber text-slate-400">{ach.description}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                          <div className="flex flex-wrap items-center gap-2.5 text-xs font-cyber font-bold tabular-nums">
                            {ach.rewardCoins > 0 && (
                              <span className="flex items-center gap-1 text-amber-300">
                                <Coins className="w-3.5 h-3.5" />
                                +{ach.rewardCoins}
                              </span>
                            )}
                            {ach.rewardCrystals > 0 && (
                              <span className="flex items-center gap-1 text-cyan-300">
                                <Gem className="w-3.5 h-3.5" />
                                +{ach.rewardCrystals}
                              </span>
                            )}
                            {ach.rewardSpins && ach.rewardSpins > 0 && (
                              <span className="flex items-center gap-1 text-purple-300">
                                <Sparkles className="w-3.5 h-3.5" />
                                +{ach.rewardSpins} Spin
                              </span>
                            )}
                            {ach.rewardTrailName && (
                              <span className="text-[10px] text-fuchsia-300 truncate max-w-[130px]">
                                ★ {ach.rewardTrailName}
                              </span>
                            )}
                            {ach.rewardHeroName && (
                              <span className="text-[10px] text-emerald-300 truncate max-w-[130px]">
                                ★ {ach.rewardHeroName}
                              </span>
                            )}
                          </div>

                          <span className="inline-flex items-center gap-1 text-[11px] font-cyber font-bold text-amber-400 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Archived
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Section 2: Completed Quests & Bounties */}
            {archiveFilter !== 'achievements' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <h4 className="font-game font-bold text-sm sm:text-base text-emerald-300 flex items-center gap-2">
                    <History className="w-4 h-4 text-emerald-400" />
                    Completed Quest Log ({filteredHistory.length})
                  </h4>
                  <span className="text-[11px] font-cyber text-slate-400">
                    {uniqueArchiveDays} Active Days Recorded
                  </span>
                </div>

                {filteredHistory.length === 0 ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-xs font-cyber text-slate-400">
                    {missionHistory.length === 0
                      ? 'Complete any daily, mini, or weekly mission to record it in your quest archive.'
                      : 'No completed missions match this category filter yet.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredHistory.map((entry) => {
                      const sourceLabel =
                        entry.source === 'weekly'
                          ? 'Weekly Bounty'
                          : entry.source === 'mini'
                          ? 'Mini-Mission'
                          : 'Daily Mission';
                      const canClaimPast = !entry.claimed && entry.progress >= entry.target;

                      const archBurstKey = `archive_${entry.id}`;
                      return (
                        <div
                          key={entry.id}
                          className={`relative rounded-2xl border p-4 flex flex-col justify-between gap-3 overflow-visible transition ${
                            burstMap[archBurstKey]
                              ? 'bg-emerald-950/80 border-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.5)]'
                              : canClaimPast
                              ? 'bg-slate-900 border-amber-400/75 shadow-lg shadow-amber-950/25'
                              : 'bg-slate-900/60 border-emerald-800/45'
                          }`}
                        >
                          <ClaimBurstOverlay
                            active={Boolean(burstMap[archBurstKey])}
                            roundedClass="rounded-2xl"
                            anchor="right"
                          />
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

                            <h5 className="font-game font-bold text-sm text-white">{entry.title}</h5>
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
                                onClick={() => {
                                  soundManager.playUiClick('claim');
                                  triggerClaimBurst(archBurstKey);
                                  onClaimChallengeReward(entry.id);
                                }}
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
            )}
          </div>
        )}
      </div>

      {/* Interactive 14-Day Login Streak Visual Calendar Pop-Up */}
      {showStreakCalendarPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="14-Day Login Streak Reward Calendar"
          className="fixed inset-0 z-50 bg-slate-950/88 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl border border-amber-400/65 bg-slate-900 p-5 sm:p-6 space-y-4 shadow-[0_0_50px_rgba(251,191,36,0.22)]">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-amber-300 font-game font-black text-lg sm:text-xl uppercase tracking-wider">
                  <Calendar className="w-5 h-5 text-amber-400 shrink-0" />
                  14-Day Login Streak Calendar
                </div>
                <p className="text-xs font-cyber text-slate-300 mt-0.5 tabular-nums">
                  Current Streak: <strong className="text-amber-300">{dailyState.loginStreak} Days</strong> · Resets in {dailyCountdown.formattedHms}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStreakCalendarPopup(false)}
                aria-label="Close 14-day calendar"
                className="p-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-cyan-400 text-slate-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
              {DAILY_LOGIN_REWARDS.map((tier) => {
                const isPast = tier.day < currentDayInCycle;
                const isToday = tier.day === currentDayInCycle;
                const isClaimed = isPast || (isToday && dailyState.dailyBonusClaimed);
                const isSelected = selectedCalendarDay === tier.day;

                return (
                  <button
                    key={tier.day}
                    type="button"
                    onClick={() => setSelectedCalendarDay(tier.day)}
                    className={`rounded-2xl border p-2.5 flex flex-col items-center justify-between gap-1 text-center transition ${
                      isSelected
                        ? 'ring-2 ring-cyan-400 border-cyan-300 bg-cyan-950/70'
                        : isToday
                        ? 'border-amber-400 bg-amber-950/60'
                        : isClaimed
                        ? 'border-emerald-600/60 bg-emerald-950/35'
                        : 'border-slate-800 bg-slate-950/85 hover:border-slate-600'
                    }`}
                  >
                    <span className="text-[10px] font-cyber font-bold uppercase text-slate-300">
                      Day {tier.day}
                    </span>
                    <div className="text-xs font-game font-black text-amber-300 tabular-nums">
                      +{tier.coins}c
                    </div>
                    <div className="text-[11px] font-cyber font-bold text-cyan-300 tabular-nums flex items-center gap-0.5">
                      <Gem className="w-3 h-3 text-cyan-300 drop-shadow-[0_0_5px_rgba(34,211,238,0.85)]" />
                      {tier.crystals}
                    </div>
                    {tier.spins ? (
                      <span className="text-[9px] font-cyber font-bold text-purple-300">
                        +{tier.spins} Spin
                      </span>
                    ) : tier.boosterId ? (
                      <span className="text-[9px] font-cyber font-bold text-emerald-300 capitalize">
                        +{tier.boosterId}
                      </span>
                    ) : (
                      <span className="text-[9px] font-cyber text-slate-500">
                        {isClaimed ? 'Claimed' : isToday ? 'Today!' : 'Upcoming'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {(() => {
              const inspected =
                DAILY_LOGIN_REWARDS.find((d) => d.day === selectedCalendarDay) || todayLoginReward;
              const isTodayInspected = inspected.day === currentDayInCycle;
              const isClaimedInspected =
                inspected.day < currentDayInCycle || (isTodayInspected && dailyState.dailyBonusClaimed);
              const boosterMeta = inspected.boosterId
                ? PRE_RUN_BOOSTERS.find((b) => b.id === inspected.boosterId)
                : undefined;

              return (
                <div
                  className={`relative rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-visible transition ${
                    burstMap['calendar_popup_bonus']
                      ? 'border-amber-300 bg-emerald-950/75 shadow-[0_0_26px_rgba(250,204,21,0.55)]'
                      : 'border-slate-800 bg-slate-950/90'
                  }`}
                >
                  <ClaimBurstOverlay
                    active={Boolean(burstMap['calendar_popup_bonus'])}
                    roundedClass="rounded-2xl"
                    anchor="right"
                  />
                  <div className="space-y-1">
                    <div className="font-game font-bold text-base text-white flex items-center gap-2">
                      <Gift className="w-4 h-4 text-amber-400" />
                      {inspected.label}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-cyber font-bold tabular-nums">
                      <span className="text-amber-300">+{inspected.coins} Coins</span>
                      <span className="text-cyan-300">+{inspected.crystals} Crystals</span>
                      {inspected.spins && (
                        <span className="text-purple-300">+{inspected.spins} Lucky Spin(s)</span>
                      )}
                      {boosterMeta && (
                        <span className="text-emerald-300">+1 {boosterMeta.label} Booster</span>
                      )}
                    </div>
                  </div>

                  {isClaimedInspected ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-950/75 border border-emerald-500/45 text-xs font-cyber font-bold text-emerald-300 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Reward Collected
                    </span>
                  ) : isTodayInspected ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('claim');
                        triggerClaimBurst('calendar_popup_bonus');
                        onClaimDailyBonus();
                      }}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition shrink-0"
                    >
                      Claim Today&apos;s Reward
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-cyber text-slate-400 shrink-0 tabular-nums">
                      <Lock className="w-3.5 h-3.5" />
                      Unlocks in {Math.max(1, inspected.day - currentDayInCycle)} Day(s)
                    </span>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
