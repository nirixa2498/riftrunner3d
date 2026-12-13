/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Layers,
  ShoppingBag,
  Settings,
  BarChart2,
  Compass,
  Trophy,
  Flame,
  Sparkles,
  Rocket,
  Coins,
  Crown,
  Infinity as InfinityIcon,
  GraduationCap,
  Gem,
  Gift,
  Swords,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  CheckCircle2,
  ScrollText,
  Clock,
  Vault,
  Award,
  X,
  ShieldCheck,
  Magnet,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DailyChallengesState, GameMode, GameState, PreRunBoosterId } from '../types/game';
import { BOSS_RUSH_LEVEL_ID } from '../game/levels';
import {
  LOGIN_STREAK_MILESTONES,
  getPassiveCoinBonusInfo,
  getTimeUntilNextDailyReset,
  getTimeUntilNextWeeklyReset,
} from '../game/dailyChallenges';
import { PRE_RUN_BOOSTERS } from '../game/storage';
import { NativeAdPayload } from '../game/admob';
import { NativeAdCard } from './NativeAdCard';
import { SevenDayStreakBar } from './SevenDayStreakBar';

function fireStreakConfetti(burstScale: 'daily' | 'milestone' = 'daily') {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }
  const palette = ['#fde047', '#22d3ee', '#fb923c', '#e879f9', '#34d399'];
  confetti({
    particleCount: burstScale === 'milestone' ? 95 : 70,
    spread: burstScale === 'milestone' ? 88 : 72,
    origin: { y: 0.68 },
    disableForReducedMotion: true,
    colors: palette,
  });

  if (burstScale === 'milestone') {
    window.setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 60,
        spread: 62,
        origin: { x: 0.12, y: 0.66 },
        disableForReducedMotion: true,
        colors: palette,
      });
      confetti({
        particleCount: 45,
        angle: 120,
        spread: 62,
        origin: { x: 0.88, y: 0.66 },
        disableForReducedMotion: true,
        colors: palette,
      });
    }, 140);
  }
}

interface MainMenuProps {
  onStartGame: (mode: GameMode, levelId?: number) => void;
  onStartWithHeadstart: () => void;
  onWatchFreeCoinsAd: () => void;
  onWatchFreeCrystalsAd: () => void;
  onWatchMysteryCrateAd: () => void;
  onNavigate: (state: GameState) => void;
  coins: number;
  crystals: number;
  dailyClaimableCount: number;
  dailyStreak: number;
  dailyBonusClaimed: boolean;
  spinAvailableCount: number;
  highestUnlockedLevel?: number;
  selectedHeroName?: string;
  selectedTrailName?: string;
  spatial8dAudio?: boolean;
  dailyState?: DailyChallengesState;
  lastPassiveClaimAt?: number;
  onClaimDailyBonus?: () => void;
  onClaimChallengeReward?: (challengeId: string) => void;
  onClaimWeeklyBounty?: (bountyId: string) => void;
  onClaimPassiveCoins?: () => void;
  onClaimStreakMilestone?: (days: number) => void;
  armedBoosters?: PreRunBoosterId[];
  onToggleBooster?: (id: PreRunBoosterId) => void;
  onNativeFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
}

const UnclaimedRewardButton: React.FC<{
  onClick: () => void;
  label: string;
  variant?: 'amber' | 'emerald' | 'fuchsia';
  className?: string;
}> = ({ onClick, label, variant = 'amber', className = '' }) => {
  const bgClass =
    variant === 'emerald'
      ? 'from-emerald-400 to-cyan-400 text-slate-950 border-emerald-200/80'
      : variant === 'fuchsia'
      ? 'from-fuchsia-400 to-amber-300 text-slate-950 border-amber-200/80'
      : 'from-amber-400 to-orange-400 text-slate-950 border-amber-200/80';

  return (
    <div className="relative inline-flex shrink-0">
      <button
        type="button"
        onClick={onClick}
        className={`animate-unclaimed-pulse relative z-10 px-2.5 py-1 min-h-[30px] rounded-lg bg-gradient-to-r ${bgClass} border font-game font-black text-[10px] uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap ${className}`}
      >
        {label}
      </button>
      <span
        aria-hidden="true"
        className="animate-unclaimed-spark-0 pointer-events-none absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_6px_#fde047]"
      />
      <span
        aria-hidden="true"
        className="animate-unclaimed-spark-1 pointer-events-none absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#22d3ee]"
      />
      <span
        aria-hidden="true"
        className="animate-unclaimed-spark-2 pointer-events-none absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px_#34d399]"
      />
    </div>
  );
};

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartGame,
  onStartWithHeadstart,
  onWatchFreeCoinsAd,
  onWatchFreeCrystalsAd,
  onWatchMysteryCrateAd,
  onNavigate,
  coins,
  crystals,
  dailyClaimableCount,
  dailyStreak,
  dailyBonusClaimed,
  spinAvailableCount,
  highestUnlockedLevel = 1,
  selectedHeroName = 'Kael · Vanguard',
  selectedTrailName = 'Astral Cyan Stream',
  spatial8dAudio = true,
  dailyState,
  lastPassiveClaimAt,
  onClaimDailyBonus,
  onClaimChallengeReward,
  onClaimWeeklyBounty,
  onClaimPassiveCoins,
  onClaimStreakMilestone,
  armedBoosters = [],
  onToggleBooster,
  onNativeFallbackAction,
}) => {
  const [isQuestWidgetExpanded, setIsQuestWidgetExpanded] = useState(false);
  const [isSideTabOpen, setIsSideTabOpen] = useState(false);
  const [menuQuestTab, setMenuQuestTab] = useState<'quests' | 'bounties' | 'milestones'>('quests');
  const [drawerTab, setDrawerTab] = useState<'quests' | 'bounties' | 'milestones'>('quests');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [justUnlockedMilestoneDays, setJustUnlockedMilestoneDays] = useState<number | null>(null);
  const [unlockBanner, setUnlockBanner] = useState<{
    id: number;
    title: string;
    subtitle: string;
  } | null>(null);

  const handleClaimDailyWithConfetti = () => {
    fireStreakConfetti('daily');
    setUnlockBanner({
      id: Date.now(),
      title: `Day ${dailyStreak} Streak Claimed!`,
      subtitle: 'Daily Login Bonus Unlocked',
    });
    onClaimDailyBonus?.();
  };

  const handleClaimMilestoneWithConfetti = (days: number) => {
    const ms = LOGIN_STREAK_MILESTONES.find((m) => m.days === days);
    fireStreakConfetti('milestone');
    setJustUnlockedMilestoneDays(days);
    setUnlockBanner({
      id: Date.now(),
      title: ms ? `${ms.badge} · ${ms.title}` : `Day ${days} Milestone Unlocked!`,
      subtitle: ms
        ? `+${ms.rewardCoins} Coins · +${ms.rewardCrystals} Crystals${ms.rewardSpins ? ` · +${ms.rewardSpins} Spin` : ''}`
        : 'Milestone Rewards Claimed!',
    });
    onClaimStreakMilestone?.(days);
  };

  useEffect(() => {
    if (justUnlockedMilestoneDays === null) return;
    const t = window.setTimeout(() => setJustUnlockedMilestoneDays(null), 2200);
    return () => window.clearTimeout(t);
  }, [justUnlockedMilestoneDays]);

  useEffect(() => {
    if (!unlockBanner) return;
    const currentId = unlockBanner.id;
    const t = window.setTimeout(() => {
      setUnlockBanner((prev) => (prev?.id === currentId ? null : prev));
    }, 2700);
    return () => window.clearTimeout(t);
  }, [unlockBanner]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const dailyCountdown = useMemo(() => getTimeUntilNextDailyReset(nowDate), [nowDate]);
  const weeklyCountdown = useMemo(() => getTimeUntilNextWeeklyReset(nowDate), [nowDate]);
  const passiveInfo = useMemo(
    () =>
      getPassiveCoinBonusInfo(
        lastPassiveClaimAt,
        dailyStreak,
        highestUnlockedLevel,
        nowMs
      ),
    [lastPassiveClaimAt, dailyStreak, highestUnlockedLevel, nowMs]
  );

  const questSummary = useMemo(() => {
    const dailyQuests = dailyState?.challenges ?? [];
    const miniMissions = dailyState?.miniMissions ?? [];
    const weeklyBounties = dailyState?.weeklyBounties ?? [];
    const readyDailyQuests = dailyQuests.filter((q) => q.progress >= q.target && !q.claimed);
    const readyMiniMissions = miniMissions.filter((m) => m.progress >= m.target && !m.claimed);
    const readyWeeklyBounties = weeklyBounties.filter((b) => b.progress >= b.target && !b.claimed);
    const completedDailyCount = dailyQuests.filter((q) => q.progress >= q.target).length;
    const claimedMilestones = new Set(dailyState?.claimedStreakMilestones || []);
    const readyMilestone =
      LOGIN_STREAK_MILESTONES.find(
        (m) => dailyStreak >= m.days && !claimedMilestones.has(m.days)
      ) || null;
    const nextMilestone =
      LOGIN_STREAK_MILESTONES.find((m) => dailyStreak < m.days) ||
      LOGIN_STREAK_MILESTONES[LOGIN_STREAK_MILESTONES.length - 1];

    const featuredQuest =
      readyDailyQuests[0] ||
      dailyQuests.find((q) => !q.claimed) ||
      dailyQuests[0] ||
      null;
    const featuredBounty =
      readyWeeklyBounties[0] ||
      weeklyBounties.find((b) => !b.claimed) ||
      weeklyBounties[0] ||
      null;

    const unclaimedMilestonesCount = LOGIN_STREAK_MILESTONES.filter(
      (m) => dailyStreak >= m.days && !claimedMilestones.has(m.days)
    ).length;

    return {
      dailyQuests,
      miniMissions,
      weeklyBounties,
      readyDailyQuests,
      readyMiniMissions,
      readyWeeklyBounties,
      completedDailyCount,
      claimedMilestones,
      readyMilestone,
      unclaimedMilestonesCount,
      nextMilestone,
      featuredQuest,
      featuredBounty,
      totalReady:
        (dailyBonusClaimed ? 0 : 1) +
        readyDailyQuests.length +
        readyMiniMissions.length +
        readyWeeklyBounties.length +
        unclaimedMilestonesCount,
    };
  }, [dailyState, dailyBonusClaimed, dailyStreak]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between px-3.5 py-3 sm:px-7 sm:py-5 pointer-events-auto select-none overflow-y-auto bg-gradient-to-r from-slate-950/92 via-slate-950/55 to-transparent">
      {/* Glowing Milestone / Streak Reward Unlock Toast */}
      {unlockBanner && (
        <div
          key={unlockBanner.id}
          className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-slate-950/95 via-amber-950/95 to-emerald-950/95 animate-milestone-unlock-banner flex items-center gap-2.5 shadow-2xl"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-300 to-orange-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.9)]">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0 text-left">
            <div className="text-[10px] font-cyber font-bold uppercase tracking-widest text-amber-300">
              Milestone Unlocked
            </div>
            <div className="text-xs sm:text-sm font-game font-black text-white truncate">
              {unlockBanner.title}
            </div>
            <div className="text-[10px] font-cyber font-semibold text-emerald-300 tabular-nums">
              {unlockBanner.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Top Bar: Currencies, Reward Drops & Quick Utilities */}
      <div className="flex flex-wrap items-center justify-between gap-2 w-full shrink-0">
        {/* Currencies + Bonus Reward Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-3 bg-slate-950/90 border border-slate-700/80 rounded-xl px-3 py-1.5 shadow-lg">
            <div className="flex items-center gap-1.5 text-amber-300 font-cyber font-bold text-xs sm:text-sm whitespace-nowrap">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="tabular-nums text-white">{coins}</span>
              <span className="text-[10px] text-amber-400/90 font-semibold hidden sm:inline">
                Coins
              </span>
            </div>
            <div className="h-3.5 w-[1px] bg-slate-700" />
            <div className="flex items-center gap-1.5 text-cyan-300 font-cyber font-bold text-xs sm:text-sm whitespace-nowrap">
              <Gem className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="tabular-nums text-white">{crystals}</span>
              <span className="text-[10px] text-cyan-400/90 font-semibold hidden sm:inline">
                Crystals
              </span>
            </div>
          </div>

          {/* Login Streak Badge with Glowing Particle Flame & Dynamic Particle Aura */}
          <button
            type="button"
            onClick={() => onNavigate('daily_challenges')}
            className="relative flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-xl bg-amber-950/90 border border-amber-400/85 text-amber-100 font-cyber font-bold text-xs shadow-md hover:border-amber-300 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0 animate-streak-aura"
            title="Daily Login Streak & Milestones"
          >
            <span className="relative inline-flex items-center justify-center w-5 h-5 rounded-full bg-gradient-to-br from-amber-500/35 to-orange-600/35 border border-amber-300/80 shrink-0">
              <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-400 animate-streak-flame" />
              <span className="animate-streak-ember-0 absolute -top-0.5 left-0.5 w-1 h-1 rounded-full bg-amber-300" />
              <span className="animate-streak-ember-1 absolute -top-0.5 right-0.5 w-1 h-1 rounded-full bg-orange-400" />
              <span className="animate-streak-ember-2 absolute top-0 left-2 w-1 h-1 rounded-full bg-yellow-200" />
            </span>

            <span className="tabular-nums">
              {dailyStreak} {dailyStreak === 1 ? 'Day' : 'Days'} Streak
            </span>

            {dailyClaimableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none tabular-nums">
                +{dailyClaimableCount}
              </span>
            )}
          </button>

          {/* Clear Bonus Drops */}
          <button
            type="button"
            onClick={onWatchFreeCoinsAd}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl bg-emerald-950/85 border border-emerald-400/65 text-emerald-100 hover:border-emerald-300 hover:brightness-110 active:scale-95 font-cyber font-bold text-xs shadow-md transition whitespace-nowrap shrink-0"
            title="Claim +120 Free Coins"
          >
            <Coins className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>+120 Coins</span>
          </button>

          <button
            type="button"
            onClick={onWatchFreeCrystalsAd}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl bg-cyan-950/85 border border-cyan-400/65 text-cyan-100 hover:border-cyan-300 hover:brightness-110 active:scale-95 font-cyber font-bold text-xs shadow-md transition whitespace-nowrap shrink-0"
            title="Claim +15 Free Crystals"
          >
            <Gem className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>+15 Crystals</span>
          </button>

          <button
            type="button"
            onClick={onWatchMysteryCrateAd}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl bg-gradient-to-r from-purple-950/90 to-amber-950/90 border border-amber-400/70 text-amber-100 hover:border-amber-300 hover:brightness-110 active:scale-95 font-cyber font-bold text-xs shadow-md transition whitespace-nowrap shrink-0"
            title="Open Sky Mystery Crate (+250 Coins, +25 Crystals, +1 Spin)"
          >
            <Gift className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Mystery Crate</span>
          </button>
        </div>

        {/* Right Quick Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('lucky_spin')}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-purple-950/90 border border-purple-400/65 text-xs font-cyber font-bold text-purple-100 hover:border-purple-300 hover:text-white active:scale-95 transition shadow-md whitespace-nowrap shrink-0"
            title="Lucky Sky Wheel"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Wheel</span>
            {spinAvailableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none tabular-nums">
                {spinAvailableCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('milestones')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-950/85 border border-slate-700 text-xs font-cyber font-semibold text-slate-200 hover:text-white hover:border-cyan-400 active:scale-95 transition whitespace-nowrap shrink-0"
            title="Roadmap & Milestones"
          >
            <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="hidden md:inline">Roadmap</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-950/85 border border-slate-700 text-xs font-cyber font-semibold text-slate-200 hover:text-white hover:border-cyan-400 active:scale-95 transition whitespace-nowrap shrink-0"
            title="Performance & Stats"
          >
            <BarChart2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="hidden md:inline">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-950/85 border border-slate-700 text-xs font-cyber font-semibold text-slate-200 hover:text-white hover:border-cyan-400 active:scale-95 transition whitespace-nowrap shrink-0"
            title="Game Settings"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Dedicated Floating Side Tab & Quick-View Daily Quests Drawer (Right Edge) */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40 flex items-center pointer-events-none">
        {!isSideTabOpen ? (
          <button
            type="button"
            onClick={() => setIsSideTabOpen(true)}
            aria-label="Open Quick Daily Quests Panel"
            className={`pointer-events-auto flex flex-col items-center gap-1.5 py-3 px-2 rounded-l-2xl bg-slate-950/94 border border-r-0 shadow-2xl transition hover:pr-3 active:scale-95 ${
              dailyClaimableCount > 0 || passiveInfo.pendingCoins > 0
                ? 'border-amber-400/85 animate-menu-border-pulse'
                : 'border-cyan-500/60'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5 text-cyan-300" />
            <ScrollText className="w-4 h-4 text-amber-300" />
            <span className="text-[10px] font-game font-black uppercase tracking-wider text-white [writing-mode:vertical-rl] rotate-180">
              Quests
            </span>
            {dailyClaimableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] tabular-nums">
                {dailyClaimableCount}
              </span>
            )}
          </button>
        ) : (
          <div className="pointer-events-auto w-72 sm:w-80 max-h-[78dvh] mr-2 rounded-2xl bg-slate-950/96 border border-cyan-500/60 shadow-2xl flex flex-col overflow-hidden">
            {/* Side Drawer Header */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-800 bg-slate-900/90">
              <div className="flex items-center gap-2 min-w-0">
                <ScrollText className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="font-game font-black text-xs uppercase tracking-wider text-white truncate">
                    Active Daily Quests
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-cyber text-cyan-300 tabular-nums">
                    <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span>Resets {dailyCountdown.formattedHms}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSideTabOpen(false)}
                aria-label="Close Quick Daily Quests Panel"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Side Drawer Segmented Quick-View Tabs */}
            <div className="grid grid-cols-3 gap-1 px-3 pt-2.5 pb-1 bg-slate-900/60 border-b border-slate-800/80">
              {(
                [
                  {
                    id: 'quests',
                    label: 'Quests',
                    ready: questSummary.readyDailyQuests.length + (dailyBonusClaimed ? 0 : 1),
                  },
                  {
                    id: 'bounties',
                    label: 'Bounties',
                    ready: questSummary.readyWeeklyBounties.length,
                  },
                  {
                    id: 'milestones',
                    label: 'Milestones',
                    ready: questSummary.unclaimedMilestonesCount,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  className={`py-1.5 px-2 rounded-lg font-game font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 transition whitespace-nowrap ${
                    drawerTab === t.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.ready > 0 && (
                    <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[9px] leading-none tabular-nums">
                      {t.ready}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Side Drawer Body */}
            <div className="p-3 space-y-2.5 overflow-y-auto">
              {/* Passive Coin Vault Bonus */}
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/30 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-game font-bold text-amber-200">
                    <Vault className="w-3.5 h-3.5 text-amber-400" />
                    <span>Sky Vault Passive Bonus</span>
                  </div>
                  <span className="text-[10px] font-cyber text-cyan-300 tabular-nums">
                    +{passiveInfo.coinsPerMinute}/min
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-cyber text-slate-300 tabular-nums">
                    Stored: <strong className="text-amber-300">{passiveInfo.pendingCoins}</strong>/
                    {passiveInfo.maxVaultCoins}c ({passiveInfo.streakBoostPct}% streak boost)
                  </span>
                  {passiveInfo.pendingCoins > 0 && onClaimPassiveCoins && (
                    <UnclaimedRewardButton
                      onClick={onClaimPassiveCoins}
                      label={`+${passiveInfo.pendingCoins}c`}
                      variant="amber"
                    />
                  )}
                </div>
              </div>

              {drawerTab === 'quests' && (
                <div className="space-y-1.5">
                  {!dailyBonusClaimed && onClaimDailyBonus && (
                    <div className="pb-1">
                      <UnclaimedRewardButton
                        onClick={handleClaimDailyWithConfetti}
                        label="Claim Today's Streak Bonus"
                        variant="amber"
                        className="w-full py-1.5 text-[11px]"
                      />
                    </div>
                  )}
                  <div className="text-[10px] font-cyber font-bold uppercase tracking-wider text-cyan-300">
                    Daily Quests ({questSummary.completedDailyCount}/{questSummary.dailyQuests.length})
                  </div>
                  {questSummary.dailyQuests.map((q) => {
                    const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                    const isReady = q.progress >= q.target && !q.claimed;
                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl px-2.5 py-2 border ${
                          isReady
                            ? 'bg-emerald-950/60 border-emerald-400/75'
                            : 'bg-slate-900/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-game font-bold text-white truncate">
                              {q.title}
                            </div>
                            <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                              {Math.min(q.progress, q.target)}/{q.target} · +{q.rewardCoins}c / +
                              {q.rewardCrystals}g
                            </div>
                          </div>
                          {q.claimed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          ) : isReady && onClaimChallengeReward ? (
                            <UnclaimedRewardButton
                              onClick={() => onClaimChallengeReward(q.id)}
                              label="Claim"
                              variant="emerald"
                            />
                          ) : (
                            <span className="text-[10px] font-cyber text-cyan-300 tabular-nums">
                              {pct}%
                            </span>
                          )}
                        </div>
                        <div className="mt-1 h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {drawerTab === 'bounties' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-cyber font-bold uppercase tracking-wider text-purple-300">
                    <span>Weekly Bounties</span>
                    <span className="tabular-nums text-slate-400">{weeklyCountdown.formattedDhm}</span>
                  </div>
                  {questSummary.weeklyBounties.length === 0 ? (
                    <div className="text-[11px] font-cyber text-slate-400 py-2">
                      Weekly bounties appear once loaded.
                    </div>
                  ) : (
                    questSummary.weeklyBounties.map((b) => {
                      const pct = Math.min(100, Math.round((b.progress / Math.max(1, b.target)) * 100));
                      const isReady = b.progress >= b.target && !b.claimed;
                      return (
                        <div
                          key={b.id}
                          className="rounded-xl px-2.5 py-2 border border-slate-800 bg-slate-900/90"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-game font-bold text-amber-100 truncate">
                                {b.title}
                              </div>
                              <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                                {Math.min(b.progress, b.target)}/{b.target} · {b.rewardArmorName}
                              </div>
                            </div>
                            {b.claimed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : isReady && onClaimWeeklyBounty ? (
                              <UnclaimedRewardButton
                                onClick={() => onClaimWeeklyBounty(b.id)}
                                label="Claim"
                                variant="fuchsia"
                              />
                            ) : (
                              <span className="text-[10px] font-cyber text-amber-300 tabular-nums">
                                {pct}%
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {drawerTab === 'milestones' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-cyber font-bold uppercase tracking-wider text-amber-300">
                    <span>Streak Milestones</span>
                    <span className="tabular-nums text-slate-300">{dailyStreak}d Active</span>
                  </div>
                  {LOGIN_STREAK_MILESTONES.map((ms) => {
                    const reached = dailyStreak >= ms.days;
                    const claimed = questSummary.claimedMilestones.has(ms.days);
                    const justUnlocked = justUnlockedMilestoneDays === ms.days;
                    return (
                      <div
                        key={ms.days}
                        className={`rounded-xl px-2.5 py-2 border flex items-center justify-between gap-2 transition ${
                          justUnlocked
                            ? 'bg-gradient-to-r from-amber-950/85 to-emerald-950/85 border-amber-300 animate-milestone-unlock-glow'
                            : claimed
                            ? 'bg-emerald-950/40 border-emerald-700/50'
                            : reached
                            ? 'bg-amber-950/60 border-amber-400/80'
                            : 'bg-slate-900/85 border-slate-800'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-game font-bold text-white truncate">
                            Day {ms.days}: {ms.title}
                          </div>
                          <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                            +{ms.passiveBonusPct}% Vault · +{ms.rewardCoins}c / +{ms.rewardCrystals}g
                          </div>
                        </div>
                        {claimed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : reached && onClaimStreakMilestone ? (
                          <UnclaimedRewardButton
                            onClick={() => handleClaimMilestoneWithConfetti(ms.days)}
                            label="Claim"
                            variant="amber"
                          />
                        ) : (
                          <span className="text-[10px] font-cyber text-slate-400 tabular-nums shrink-0">
                            {dailyStreak}/{ms.days}d
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsSideTabOpen(false);
                  onNavigate('daily_challenges');
                }}
                className="w-full py-2 rounded-xl bg-cyan-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition whitespace-nowrap"
              >
                Open Full Quests &amp; Calendar
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Left Hero Lockup, Expandable Quests & Action Dock (keeps center/right 3D warrior open & visible) */}
      <div className="flex flex-col items-start max-w-lg mt-auto pt-2 [@media(max-height:460px)]:pt-1">
        {/* Expandable Daily Quests, Passive Vault, Streak Milestones & Rewards Summary HUD Card */}
        <div
          className={`w-full max-w-md mb-2 [@media(max-height:460px)]:mb-1.5 rounded-2xl bg-slate-950/92 border transition ${
            justUnlockedMilestoneDays !== null
              ? 'border-amber-300 animate-milestone-unlock-glow'
              : questSummary.totalReady > 0 || dailyClaimableCount > 0 || passiveInfo.pendingCoins > 0
              ? 'border-amber-400/75 animate-menu-border-pulse'
              : 'border-cyan-500/45'
          } shadow-xl overflow-visible`}
        >
          {/* Compact Summary Header Row */}
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 [@media(max-height:460px)]:py-1.5">
            <button
              type="button"
              onClick={() => setIsQuestWidgetExpanded((prev) => !prev)}
              aria-expanded={isQuestWidgetExpanded}
              className="flex items-center gap-2 text-left min-w-0 flex-1 group"
            >
              {/* Glowing Flame Streak Number Badge inside Rewards Summary Card */}
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/30 to-orange-600/30 border border-amber-400/80 flex items-center justify-center shrink-0 animate-streak-aura">
                <Flame className="w-4 h-4 text-amber-300 fill-amber-400 animate-streak-flame" />
                <span className="animate-streak-ember-0 absolute -top-0.5 left-1 w-1 h-1 rounded-full bg-amber-300" />
                <span className="animate-streak-ember-1 absolute -top-0.5 right-1 w-1 h-1 rounded-full bg-orange-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-game font-extrabold text-xs tracking-wider uppercase text-white group-hover:text-cyan-200 transition truncate">
                    Quests, Vault &amp; Streak
                  </span>
                  {dailyClaimableCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] leading-none uppercase tabular-nums shrink-0">
                      {dailyClaimableCount} Ready
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-cyber text-slate-300 truncate tabular-nums">
                  {questSummary.completedDailyCount}/{questSummary.dailyQuests.length} Quests ·{' '}
                  <span className="text-amber-300">+{passiveInfo.pendingCoins}c Vault</span> · Reset{' '}
                  {dailyCountdown.formattedHm}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Pulsing Neon + Particle Burst Instant Quick-Claim Action */}
              {!dailyBonusClaimed && onClaimDailyBonus ? (
                <UnclaimedRewardButton
                  onClick={handleClaimDailyWithConfetti}
                  label="Claim Streak"
                  variant="amber"
                />
              ) : questSummary.readyDailyQuests[0] && onClaimChallengeReward ? (
                <UnclaimedRewardButton
                  onClick={() => onClaimChallengeReward(questSummary.readyDailyQuests[0].id)}
                  label="Claim Quest"
                  variant="emerald"
                />
              ) : questSummary.readyWeeklyBounties[0] && onClaimWeeklyBounty ? (
                <UnclaimedRewardButton
                  onClick={() => onClaimWeeklyBounty(questSummary.readyWeeklyBounties[0].id)}
                  label="Claim Bounty"
                  variant="fuchsia"
                />
              ) : questSummary.readyMilestone && onClaimStreakMilestone ? (
                <UnclaimedRewardButton
                  onClick={() => handleClaimMilestoneWithConfetti(questSummary.readyMilestone!.days)}
                  label={`Day ${questSummary.readyMilestone.days} Gift`}
                  variant="amber"
                />
              ) : passiveInfo.pendingCoins >= 10 && onClaimPassiveCoins ? (
                <UnclaimedRewardButton
                  onClick={onClaimPassiveCoins}
                  label={`+${passiveInfo.pendingCoins}c`}
                  variant="amber"
                />
              ) : null}

              <button
                type="button"
                onClick={() => setIsQuestWidgetExpanded((prev) => !prev)}
                aria-label={isQuestWidgetExpanded ? 'Collapse quests summary' : 'Expand quests summary'}
                className="p-1.5 min-h-[30px] min-w-[30px] rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white flex items-center justify-center transition"
              >
                {isQuestWidgetExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Compact Dashboard Strip When Collapsed: Passive Vault + Top Quest + Streak Milestone */}
          {!isQuestWidgetExpanded && (
            <div className="px-2.5 pb-2 pt-1 border-t border-slate-800/80 space-y-1 [@media(max-height:460px)]:hidden">
              <div className="flex items-center justify-between gap-2 text-[10px] font-cyber">
                <span className="flex items-center gap-1 text-amber-200 truncate">
                  <Vault className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>
                    Sky Vault +{passiveInfo.coinsPerMinute}/min ({passiveInfo.streakBoostPct}% Streak)
                  </span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-amber-300 font-bold tabular-nums">
                    {passiveInfo.pendingCoins}c Ready
                  </span>
                  {passiveInfo.pendingCoins > 0 && onClaimPassiveCoins && (
                    <UnclaimedRewardButton
                      onClick={onClaimPassiveCoins}
                      label="Collect"
                      variant="amber"
                      className="px-2 py-0.5 min-h-[24px] text-[9px]"
                    />
                  )}
                </div>
              </div>

              {questSummary.readyMilestone && onClaimStreakMilestone ? (
                <div className="flex items-center justify-between gap-2 text-[10px] font-cyber">
                  <span className="flex items-center gap-1 text-emerald-300 truncate">
                    <Award className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>
                      Milestone Unlocked: {questSummary.readyMilestone.title} (+
                      {questSummary.readyMilestone.rewardCoins}c)
                    </span>
                  </span>
                  <UnclaimedRewardButton
                    onClick={() => handleClaimMilestoneWithConfetti(questSummary.readyMilestone!.days)}
                    label="Claim"
                    variant="emerald"
                    className="px-2 py-0.5 min-h-[24px] text-[9px]"
                  />
                </div>
              ) : questSummary.featuredQuest ? (
                <div className="flex items-center justify-between gap-2 text-[10px] font-cyber">
                  <span className="text-cyan-200 truncate">
                    {questSummary.featuredQuest.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-slate-300 tabular-nums">
                      {Math.min(
                        questSummary.featuredQuest.progress,
                        questSummary.featuredQuest.target
                      )}
                      /{questSummary.featuredQuest.target}
                    </span>
                    {questSummary.featuredQuest.progress >= questSummary.featuredQuest.target &&
                    !questSummary.featuredQuest.claimed &&
                    onClaimChallengeReward ? (
                      <UnclaimedRewardButton
                        onClick={() =>
                          onClaimChallengeReward(questSummary.featuredQuest!.id)
                        }
                        label="Claim"
                        variant="emerald"
                        className="px-2 py-0.5 min-h-[24px] text-[9px]"
                      />
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Expanded Interactive Quests, Bounties & Milestones Segmented Dashboard */}
          {isQuestWidgetExpanded && (
            <div className="px-2.5 pb-2.5 pt-2 border-t border-slate-800 space-y-2.5 max-h-[42vh] sm:max-h-[275px] overflow-y-auto">
              {/* Segmented Quick-View Tabs */}
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {
                      id: 'quests',
                      label: 'Quests',
                      ready: questSummary.readyDailyQuests.length + (dailyBonusClaimed ? 0 : 1),
                    },
                    {
                      id: 'bounties',
                      label: 'Bounties',
                      ready: questSummary.readyWeeklyBounties.length,
                    },
                    {
                      id: 'milestones',
                      label: 'Milestones',
                      ready: questSummary.unclaimedMilestonesCount,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMenuQuestTab(tab.id)}
                    className={`py-1.5 px-2 rounded-lg font-game font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 transition whitespace-nowrap ${
                      menuQuestTab === tab.id
                        ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/30'
                        : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.ready > 0 && (
                      <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[9px] leading-none tabular-nums">
                        {tab.ready}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {menuQuestTab === 'quests' && (
                <>
                  {/* 7-Day Streak Tracker + Instant Claim */}
                  <div className="space-y-1.5">
                    <SevenDayStreakBar
                      loginStreak={dailyStreak}
                      dailyBonusClaimed={dailyBonusClaimed}
                      onOpenDailyModal={() => onNavigate('daily_challenges')}
                    />
                    {!dailyBonusClaimed && onClaimDailyBonus && (
                      <div className="flex justify-end">
                        <UnclaimedRewardButton
                          onClick={handleClaimDailyWithConfetti}
                          label="Claim Today's Login Bonus"
                          variant="amber"
                          className="w-full py-1.5 min-h-[34px] text-xs"
                        />
                      </div>
                    )}
                  </div>

                  {/* Active Daily Quests */}
                  {questSummary.dailyQuests.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-cyber font-bold uppercase tracking-wider text-cyan-300">
                        <span>Active Daily Quests</span>
                        <span className="tabular-nums text-slate-400">
                          Reset {dailyCountdown.formattedHms}
                        </span>
                      </div>
                      {questSummary.dailyQuests.map((quest) => {
                        const pct = Math.min(
                          100,
                          Math.round((quest.progress / Math.max(1, quest.target)) * 100)
                        );
                        const isReady = quest.progress >= quest.target && !quest.claimed;
                        return (
                          <div
                            key={quest.id}
                            className={`rounded-xl px-2.5 py-1.5 border ${
                              isReady
                                ? 'bg-emerald-950/60 border-emerald-400/75'
                                : 'bg-slate-900/90 border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[11px] font-game font-bold text-white truncate">
                                  {quest.title}
                                </div>
                                <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                                  {Math.min(quest.progress, quest.target)}/{quest.target} · +
                                  {quest.rewardCoins}c / +{quest.rewardCrystals}g
                                </div>
                              </div>

                              {quest.claimed ? (
                                <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 text-emerald-300 font-cyber font-bold text-[10px] uppercase whitespace-nowrap shrink-0">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Claimed
                                </span>
                              ) : isReady && onClaimChallengeReward ? (
                                <UnclaimedRewardButton
                                  onClick={() => onClaimChallengeReward(quest.id)}
                                  label="Claim"
                                  variant="emerald"
                                />
                              ) : (
                                <span className="text-[10px] font-cyber font-bold text-cyan-300 tabular-nums shrink-0">
                                  {pct}%
                                </span>
                              )}
                            </div>
                            <div className="mt-1 h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full rounded-full ${
                                  isReady || quest.claimed
                                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-300'
                                    : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                                }`}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {menuQuestTab === 'bounties' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-cyber font-bold uppercase tracking-wider text-amber-300">
                    <span>Weekly Bounties</span>
                    <span className="tabular-nums text-slate-400">
                      {weeklyCountdown.formattedDhm}
                    </span>
                  </div>
                  {questSummary.weeklyBounties.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-[11px] font-cyber text-slate-400">
                      Weekly warrior armor bounties appear here once initialized.
                    </div>
                  ) : (
                    questSummary.weeklyBounties.map((bounty) => {
                      const pct = Math.min(
                        100,
                        Math.round((bounty.progress / Math.max(1, bounty.target)) * 100)
                      );
                      const isReady = bounty.progress >= bounty.target && !bounty.claimed;
                      return (
                        <div
                          key={bounty.id}
                          className={`rounded-xl px-2.5 py-1.5 border ${
                            isReady
                              ? 'bg-amber-950/60 border-amber-400/80'
                              : 'bg-slate-900/90 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-game font-bold text-amber-100 truncate">
                                {bounty.title}
                              </div>
                              <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                                {Math.min(bounty.progress, bounty.target)}/{bounty.target} ·{' '}
                                {bounty.rewardArmorName}
                              </div>
                            </div>

                            {bounty.claimed ? (
                              <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 text-emerald-300 font-cyber font-bold text-[10px] uppercase whitespace-nowrap shrink-0">
                                <CheckCircle2 className="w-3 h-3" />
                                Claimed
                              </span>
                            ) : isReady && onClaimWeeklyBounty ? (
                              <UnclaimedRewardButton
                                onClick={() => onClaimWeeklyBounty(bounty.id)}
                                label="Claim"
                                variant="fuchsia"
                              />
                            ) : (
                              <span className="text-[10px] font-cyber font-bold text-amber-300 tabular-nums shrink-0">
                                {pct}%
                              </span>
                            )}
                          </div>
                          <div className="mt-1 h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full rounded-full ${
                                isReady || bounty.claimed
                                  ? 'bg-gradient-to-r from-amber-300 to-emerald-400'
                                  : 'bg-gradient-to-r from-amber-500 to-orange-400'
                              }`}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {menuQuestTab === 'milestones' && (
                <>
                  {/* Extra Passive Coin Bonuses Card */}
                  <div className="rounded-xl border border-amber-500/45 bg-amber-950/35 px-2.5 py-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-game font-bold text-amber-200 flex items-center gap-1.5">
                          <Vault className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>Sky Vault Passive Coins</span>
                        </div>
                        <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                          +{passiveInfo.coinsPerMinute} Coins/min · +{passiveInfo.streakBoostPct}% Streak Boost
                        </div>
                      </div>
                      {passiveInfo.pendingCoins > 0 && onClaimPassiveCoins ? (
                        <UnclaimedRewardButton
                          onClick={onClaimPassiveCoins}
                          label={`Claim +${passiveInfo.pendingCoins}c`}
                          variant="amber"
                        />
                      ) : (
                        <span className="text-[10px] font-cyber text-slate-400 tabular-nums">
                          Charging...
                        </span>
                      )}
                    </div>
                    <div className="h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${passiveInfo.fillPercent}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-400"
                      />
                    </div>
                  </div>

                  {/* Unique Login Streak Milestones */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-cyber font-bold uppercase tracking-wider text-amber-300">
                      <span>Unique Login Streak Milestones</span>
                      <span className="tabular-nums text-slate-300">
                        Next: {questSummary.nextMilestone.days}d ({questSummary.nextMilestone.badge})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {LOGIN_STREAK_MILESTONES.map((ms) => {
                        const reached = dailyStreak >= ms.days;
                        const claimed = questSummary.claimedMilestones.has(ms.days);
                        const justUnlocked = justUnlockedMilestoneDays === ms.days;
                        return (
                          <div
                            key={ms.days}
                            className={`rounded-xl px-2.5 py-1.5 border flex items-center justify-between gap-2 transition ${
                              justUnlocked
                                ? 'bg-gradient-to-r from-amber-950/85 to-emerald-950/85 border-amber-300 animate-milestone-unlock-glow'
                                : claimed
                                ? 'bg-emerald-950/40 border-emerald-700/50'
                                : reached
                                ? 'bg-amber-950/60 border-amber-400/80'
                                : 'bg-slate-900/85 border-slate-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-game font-bold text-white truncate">
                                Day {ms.days}: {ms.title}{' '}
                                <span className="text-[10px] font-cyber text-cyan-300">
                                  (+{ms.passiveBonusPct}% Vault)
                                </span>
                              </div>
                              <div className="text-[10px] font-cyber text-slate-300 tabular-nums">
                                {ms.badge} · +{ms.rewardCoins}c / +{ms.rewardCrystals}g
                                {ms.rewardSpins ? ` / +${ms.rewardSpins} Spin` : ''}
                              </div>
                            </div>
                            {claimed ? (
                              <span className="flex items-center gap-1 text-[10px] font-cyber font-bold text-emerald-300 whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3" />
                                Claimed
                              </span>
                            ) : reached && onClaimStreakMilestone ? (
                              <UnclaimedRewardButton
                                onClick={() => handleClaimMilestoneWithConfetti(ms.days)}
                                label="Claim"
                                variant="amber"
                              />
                            ) : (
                              <span className="text-[10px] font-cyber text-slate-400 tabular-nums shrink-0">
                                {dailyStreak}/{ms.days}d
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => onNavigate('daily_challenges')}
                className="w-full py-1.5 min-h-[34px] rounded-xl bg-slate-900 border border-cyan-500/45 hover:border-cyan-300 text-cyan-200 hover:text-white font-cyber font-bold text-[11px] uppercase tracking-wider transition whitespace-nowrap"
              >
                Open Full Missions, Calendar &amp; Achievements
              </button>
            </div>
          )}
        </div>

        <div className="text-[11px] font-cyber font-semibold text-cyan-300 tracking-[0.16em] uppercase mb-0.5 [@media(max-height:460px)]:hidden">
          Ultra 8D Sky Action Runner · 1,050+ Levels · 8 Worlds
        </div>

        <h1 className="font-game font-extrabold text-3xl sm:text-5xl [@media(max-height:460px)]:text-2xl tracking-wider uppercase leading-none bg-gradient-to-r from-white via-cyan-100 to-sky-400 bg-clip-text text-transparent drop-shadow-[0_3px_14px_rgba(2,132,199,0.5)]">
          RIFT RUNNER 3D
        </h1>

        <div className="flex items-center gap-2 mt-1 text-cyan-300 font-cyber font-bold tracking-[0.18em] text-[11px] uppercase">
          <span className="h-[2px] w-5 bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
          <span>Pro Max Edition</span>
          <span className="h-[2px] w-5 bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
        </div>

        <div className="mt-1 text-[11px] font-cyber text-slate-300 tracking-wide">
          Hero: <strong className="text-amber-300">{selectedHeroName}</strong> · Trail:{' '}
          <strong className="text-cyan-300">{selectedTrailName}</strong> · 8D Audio{' '}
          <strong className={spatial8dAudio ? 'text-emerald-300' : 'text-slate-400'}>
            {spatial8dAudio ? 'On' : 'Off'}
          </strong>
        </div>

        <p className="mt-1.5 text-slate-200 text-xs sm:text-[13px] max-w-md font-sans leading-snug drop-shadow [@media(max-height:460px)]:hidden">
          Conquer 1,050+ levels across 8 floating sky worlds with 4 playable heroes, 8D spatial surround audio, and dazzling rift trails.
        </p>

        {/* Pre-Run Tactical Loadout Boosters */}
        {onToggleBooster && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 max-w-xl">
            <span className="text-[10px] font-cyber font-bold uppercase tracking-wider text-amber-300 mr-1 whitespace-nowrap">
              Run Boosts:
            </span>
            {PRE_RUN_BOOSTERS.map((booster) => {
              const isArmed = armedBoosters.includes(booster.id);
              const spentWithoutThis = PRE_RUN_BOOSTERS.filter(
                (b) => b.id !== booster.id && armedBoosters.includes(b.id)
              ).reduce((s, b) => s + b.costCoins, 0);
              const canAfford = coins - spentWithoutThis >= booster.costCoins;

              return (
                <button
                  key={booster.id}
                  type="button"
                  disabled={!isArmed && !canAfford}
                  onClick={() => onToggleBooster(booster.id)}
                  title={`${booster.label} (${booster.shortDesc}) · ${booster.costCoins} Coins`}
                  className={`px-2.5 py-1.5 min-h-[32px] rounded-xl border text-[10px] font-cyber font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                    isArmed
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm shadow-emerald-500/30 ring-1 ring-emerald-400/60'
                      : canAfford
                      ? 'bg-slate-950/90 border-slate-700 hover:border-amber-400 text-slate-200 hover:text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                  }`}
                >
                  {booster.id === 'shield' ? (
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  ) : booster.id === 'magnet' ? (
                    <Magnet className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  <span>{booster.label}</span>
                  <span className="tabular-nums text-amber-300">
                    {isArmed ? 'ARMED' : `${booster.costCoins}c`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Primary Play Actions */}
        <div className="flex flex-wrap items-center gap-2 mt-2.5 [@media(max-height:460px)]:mt-2">
          <button
            type="button"
            onClick={() => onStartGame('adventure', highestUnlockedLevel)}
            className="px-6 py-2.5 min-h-[44px] [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 text-slate-950 font-game font-black text-sm sm:text-base tracking-wider uppercase flex items-center gap-2 shadow-[0_6px_24px_rgba(56,189,248,0.45)] border border-cyan-200/80 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950 shrink-0" />
            <span>{highestUnlockedLevel > 1 ? `Play Lvl ${highestUnlockedLevel}` : 'Play Now'}</span>
          </button>

          <button
            type="button"
            onClick={onStartWithHeadstart}
            className="px-4 py-2.5 min-h-[44px] [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1.5 shadow-[0_6px_20px_rgba(245,158,11,0.35)] border border-amber-200/80 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
            title="Start with Shield + 12s Coin Magnet + 2x Score"
          >
            <Rocket className="w-4 h-4 shrink-0" />
            <span>Turbo Start</span>
          </button>

          <button
            type="button"
            onClick={() => onStartGame('endless')}
            className="px-4 py-2.5 min-h-[44px] [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:py-1.5 rounded-xl bg-purple-950/90 border border-purple-400/70 hover:border-purple-300 text-purple-100 font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <InfinityIcon className="w-4 h-4 text-purple-300 shrink-0" />
            <span>Endless Run</span>
          </button>

          <button
            type="button"
            onClick={() => onStartGame('boss_rush', BOSS_RUSH_LEVEL_ID)}
            className="px-4 py-2.5 min-h-[44px] [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:py-1.5 rounded-xl bg-gradient-to-r from-rose-600/95 to-amber-600/95 border border-rose-300/70 hover:border-amber-200 text-white font-game font-black text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1.5 shadow-[0_6px_20px_rgba(244,63,94,0.35)] hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
            title="Battle consecutive Elemental Sky Titans nonstop"
          >
            <Swords className="w-4 h-4 text-amber-200 shrink-0" />
            <span>Boss Rush</span>
          </button>
        </div>

        {/* Secondary Mode & Progression Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mt-2 [@media(max-height:460px)]:mt-1.5">
          <button
            type="button"
            onClick={() => onStartGame('tutorial', 0)}
            className="px-3.5 py-2 min-h-[40px] [@media(max-height:460px)]:min-h-[34px] [@media(max-height:460px)]:py-1 rounded-xl bg-cyan-950/90 border border-cyan-400/60 hover:border-cyan-300 text-cyan-100 font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <GraduationCap className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>Tutorial</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('level_select')}
            className="px-3.5 py-2 min-h-[40px] [@media(max-height:460px)]:min-h-[34px] [@media(max-height:460px)]:py-1 rounded-xl bg-slate-950/90 border border-slate-700 hover:border-cyan-400 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Levels</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="px-3.5 py-2 min-h-[40px] [@media(max-height:460px)]:min-h-[34px] [@media(max-height:460px)]:py-1 rounded-xl bg-slate-950/90 border border-slate-700 hover:border-amber-400 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Armory</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('daily_challenges')}
            className="px-3.5 py-2 min-h-[40px] [@media(max-height:460px)]:min-h-[34px] [@media(max-height:460px)]:py-1 rounded-xl bg-slate-950/90 border border-amber-500/60 hover:border-amber-300 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Missions</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="px-3.5 py-2 min-h-[40px] [@media(max-height:460px)]:min-h-[34px] [@media(max-height:460px)]:py-1 rounded-xl bg-slate-950/90 border border-purple-500/60 hover:border-purple-300 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Leaderboard</span>
          </button>
        </div>

        <NativeAdCard
          placement="main_menu_spotlight"
          compact
          onFallbackAction={onNativeFallbackAction}
          className="mt-2.5 max-w-lg [@media(max-height:460px)]:hidden"
        />
      </div>
    </div>
  );
};
