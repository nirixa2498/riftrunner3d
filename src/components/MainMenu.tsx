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
  BrainCircuit,
  Cloud,
  SlidersHorizontal,
  LayoutGrid,
  Ghost,
  PlayCircle,
  Users,
  Ticket,
  Globe2,
  Hammer,
  CalendarDays,
} from 'lucide-react';
import heroKeyArt from '../assets/images/rift_runner_hero_art_1797675601473.jpg';
import confetti from 'canvas-confetti';
import {
  DailyChallengesState,
  DifficultyMode,
  GameMode,
  GameState,
  HeroMasterySnapshot,
  PreRunBoosterId,
} from '../types/game';
import {
  BOSS_RUSH_LEVEL_ID,
  DIFFICULTY_MODES,
  ELITE_BOSS_LEVEL_ID,
  getDifficultyTuning,
} from '../game/levels';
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
import { NeonAuraOverlay } from './NeonAuraOverlay';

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
  heroMastery?: HeroMasterySnapshot;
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
  cloudConnected?: boolean;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  overdriveEnabled?: boolean;
  onToggleOverdrive?: () => void;
  difficulty?: DifficultyMode;
  onChangeDifficulty?: (difficulty: DifficultyMode) => void;
  multiplierTokens?: number;
  useMultiplierToken?: boolean;
  onToggleUseMultiplierToken?: () => void;
  onWatchMultiplierTokenAd?: () => void;
  raidUnclaimedCount?: number;
  dailyRaidTitle?: string;
  battlePassUnclaimedCount?: number;
  battlePassTier?: number;
  treasureUnclaimedCount?: number;
  clanUnclaimedCount?: number;
  scratchCardReady?: boolean;
  equippedRelicCount?: number;
  worldThemeLabel?: string;
  skyPetOwnedCount?: number;
  equippedUltimateName?: string;
  unclaimedAdCount?: number;
  starterBoostAdActive?: boolean;
  duelStreak?: number;
  vipClaimReady?: boolean;
  adSkipTickets?: number;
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

export const MainMenu: React.FC<MainMenuProps> = React.memo(({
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
  heroMastery,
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
  cloudConnected = false,
  cloudSyncStatus = 'idle',
  overdriveEnabled = false,
  onToggleOverdrive,
  difficulty = 'medium',
  onChangeDifficulty,
  multiplierTokens = 0,
  useMultiplierToken = false,
  onToggleUseMultiplierToken,
  onWatchMultiplierTokenAd,
  raidUnclaimedCount = 0,
  dailyRaidTitle = 'Daily Raid Boss',
  battlePassUnclaimedCount = 0,
  battlePassTier = 0,
  treasureUnclaimedCount = 0,
  clanUnclaimedCount = 0,
  scratchCardReady = false,
  equippedRelicCount = 0,
  worldThemeLabel = 'Stage Native',
  skyPetOwnedCount = 0,
  equippedUltimateName = 'Chrono Freeze',
  unclaimedAdCount = 0,
  starterBoostAdActive = false,
  duelStreak = 0,
  vipClaimReady = false,
  adSkipTickets = 0,
}) => {
  const activeDifficulty = getDifficultyTuning(difficulty);
  const [isQuestWidgetExpanded, setIsQuestWidgetExpanded] = useState(false);
  const [isSideTabOpen, setIsSideTabOpen] = useState(false);
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [isLoadoutOpen, setIsLoadoutOpen] = useState(false);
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
    <div className="absolute inset-0 z-30 flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(3.85rem,calc(env(safe-area-inset-bottom)+3.5rem))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 sm:pt-4 sm:pb-[4.25rem] pointer-events-auto select-none overflow-y-auto bg-gradient-to-b from-slate-950/55 via-transparent to-slate-950/80">
      {/* Fluid 8D Particle Aura & Dynamic Neon Pulse Perimeter Layer */}
      <NeonAuraOverlay variant="menu" intensity={0.68} />

      {/* Glowing Milestone / Streak Reward Unlock Toast */}
      {unlockBanner && (
        <div
          key={unlockBanner.id}
          className="pointer-events-none fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-slate-950/95 via-amber-950/95 to-emerald-950/95 animate-milestone-unlock-banner flex items-center gap-2.5 shadow-2xl"
        >
          <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-amber-300 to-orange-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.9)]">
            <Award className="w-4 h-4" />
          </div>
          <div className="min-w-0 text-left">
            <div className="text-[9px] font-cyber font-bold uppercase tracking-widest text-amber-300">
              Milestone Unlocked
            </div>
            <div className="text-xs font-game font-black text-white truncate">
              {unlockBanner.title}
            </div>
            <div className="text-[10px] font-cyber font-semibold text-emerald-300 tabular-nums">
              {unlockBanner.subtitle}
            </div>
          </div>
        </div>
      )}

      {/* Clean Two-Zone Top Header (Zero Overlap on Mobile & Desktop) */}
      <div className="flex flex-col gap-2 w-full shrink-0">
        <header className="flex items-center justify-between gap-2 w-full min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-2xl bg-slate-950/92 border border-cyan-500/40 shadow-[0_8px_28px_rgba(2,6,23,0.65)]">
          {/* Left Zone: Brand Mark + Compact Currencies + Streak */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="hidden md:flex items-center gap-2 pr-2.5 border-r border-slate-700/80 shrink-0">
              <div className="w-7 h-7 rounded-xl overflow-hidden border border-cyan-300/80 shadow-[0_0_12px_rgba(34,211,238,0.45)] shrink-0">
                <img
                  src={heroKeyArt}
                  alt="Rift Runner 3D"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="leading-none">
                <div className="font-game font-black text-sm tracking-wider uppercase bg-gradient-to-r from-white via-cyan-100 to-sky-400 bg-clip-text text-transparent">
                  RIFT RUNNER
                </div>
                <div className="text-[9px] font-cyber font-bold tracking-[0.18em] uppercase text-cyan-300">
                  3D · Pro Max
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-slate-900/95 border border-slate-700/85 rounded-xl px-2.5 py-1 shadow-inner shrink-0">
              <div className="flex items-center gap-1 text-amber-300 font-cyber font-bold text-xs whitespace-nowrap">
                <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="tabular-nums text-white">{coins}</span>
              </div>
              <div className="h-3.5 w-[1px] bg-slate-700" />
              <div className="flex items-center gap-1 text-cyan-300 font-cyber font-bold text-xs whitespace-nowrap">
                <Gem className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="tabular-nums text-white">{crystals}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('daily_challenges')}
              className="flex items-center gap-1 px-2 py-1 min-h-[32px] rounded-xl bg-amber-950/90 border border-amber-400/80 text-amber-100 font-cyber font-bold text-[11px] hover:border-amber-300 active:scale-95 transition whitespace-nowrap shrink-0 animate-streak-aura"
              title="Daily Login Streak & Milestones"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-400 animate-streak-flame shrink-0" />
              <span className="tabular-nums">{dailyStreak}d</span>
              {dailyClaimableCount > 0 && (
                <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] leading-none tabular-nums">
                  +{dailyClaimableCount}
                </span>
              )}
            </button>
          </div>

          {/* Right Zone: Free Bonuses Shortcut + Wheel + Settings + Unified HUB Button */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('lucky_spin')}
              className="relative flex items-center justify-center gap-1 px-2.5 py-1 min-h-[34px] rounded-xl bg-purple-950/90 border border-purple-400/70 text-[11px] font-cyber font-bold text-purple-100 hover:border-purple-300 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Lucky Sky Wheel"
              aria-label="Lucky Sky Wheel"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="hidden sm:inline">Wheel</span>
              {spinAvailableCount > 0 && (
                <span className="px-1 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] leading-none tabular-nums">
                  {spinAvailableCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="flex items-center justify-center p-1.5 min-h-[34px] min-w-[34px] rounded-xl bg-slate-900/95 border border-slate-700 text-slate-200 hover:text-white hover:border-cyan-400 active:scale-95 transition shrink-0"
              title="Game Settings"
              aria-label="Game Settings"
            >
              <Settings className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setIsHubOpen(true)}
              className="cartoon-btn-primary relative flex items-center gap-1.5 px-3 py-1 min-h-[34px] font-game font-black text-[11px] sm:text-xs uppercase tracking-wider whitespace-nowrap shrink-0"
              title="Open Unified Game Hub (Modes, Free Bonuses, Heroes, Ghost Ranks)"
            >
              <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Hub</span>
              {dailyClaimableCount + spinAvailableCount + unclaimedAdCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 font-black text-[9px] leading-none tabular-nums shadow-sm">
                  {dailyClaimableCount + spinAvailableCount + unclaimedAdCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Compact Upper-Left Cartoon AI Key Art Card (Leaves Center 3D Stage Wide Open) */}
        <div className="flex items-center justify-between gap-2 w-full [@media(max-height:500px)]:hidden">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="group flex items-center gap-2.5 p-1.5 pr-3 rounded-2xl bg-slate-950/88 border border-cyan-400/50 hover:border-amber-300 shadow-[0_8px_24px_rgba(2,6,23,0.65)] transition active:scale-[0.98] max-w-[300px] sm:max-w-[340px] text-left"
          >
            <div className="relative w-14 h-10 sm:w-16 sm:h-11 rounded-xl overflow-hidden border border-cyan-300/75 shrink-0">
              <img
                src={heroKeyArt}
                alt="Sky Hero Wall-Run Art"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-slate-950/90 text-[8px] font-cyber font-black uppercase text-amber-300">
                8D HD
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-game font-black text-xs sm:text-sm tracking-wide uppercase text-white truncate">
                  {selectedHeroName}
                </span>
                {heroMastery && (
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 font-black text-[9px] uppercase tracking-wider shrink-0">
                    {heroMastery.isMaxLevel ? 'MAX' : `Lv.${heroMastery.level}`}
                  </span>
                )}
              </div>
              <div className="text-[10px] font-cyber text-slate-300 truncate">
                <span className="text-cyan-300">{selectedTrailName}</span> · 8D{' '}
                <strong className={spatial8dAudio ? 'text-emerald-300' : 'text-slate-400'}>
                  {spatial8dAudio ? 'ON' : 'OFF'}
                </strong>
              </div>
            </div>
          </button>

          {/* Compact Free Rewards Ladder Shortcut Chip (Desktop & Tablet) */}
          <button
            type="button"
            onClick={() => onNavigate('ad_ladder')}
            className="cartoon-btn-gold hidden sm:flex items-center gap-1.5 px-3 py-1.5 font-game font-black text-[11px] uppercase tracking-wider whitespace-nowrap shrink-0"
          >
            <Gift className="w-3.5 h-3.5 shrink-0" />
            <span>Ad Chests</span>
            {unclaimedAdCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-black text-[9px] tabular-nums">
                {unclaimedAdCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Unified Hub Drawer — One-Tap Access to Modes, Free High-Earning Ads, Heroes & Ghost Ranks */}
      {isHubOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 animate-fade-in"
          onClick={() => setIsHubOpen(false)}
        >
          <aside
            className="relative w-full max-w-[440px] h-full bg-slate-950 border-l-2 border-cyan-400/65 shadow-[0_0_50px_rgba(34,211,238,0.28)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cartoon AI Key Art Banner Header */}
            <div className="relative h-32 sm:h-36 w-full shrink-0 overflow-hidden border-b border-cyan-500/40">
              <img
                src={heroKeyArt}
                alt="Rift Runner 3D Sky Adventure"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />
              <div className="absolute top-3 right-3">
                <button
                  type="button"
                  onClick={() => setIsHubOpen(false)}
                  aria-label="Close Hub Drawer"
                  className="p-2 rounded-xl bg-slate-950/90 border border-slate-600 text-white hover:border-cyan-300 active:scale-95 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="absolute bottom-2.5 left-4 right-14">
                <div className="text-[10px] font-cyber font-bold uppercase tracking-[0.2em] text-cyan-300">
                  Unified Command Hub · 8D Pro Max
                </div>
                <h2 className="font-game font-black text-xl sm:text-2xl tracking-wider uppercase text-white leading-tight drop-shadow">
                  Rift Runner 3D
                </h2>
              </div>
            </div>

            {/* Scrollable Organized Sections */}
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4">
              {/* 1. Free Bonus Rewards (High-Earning Rewarded Ads) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 font-game font-black text-xs uppercase tracking-wider text-amber-300">
                    <Gift className="w-4 h-4" />
                    <span>Free Bonus Drops (Watch Ad)</span>
                  </h3>
                  <span className="text-[10px] font-cyber font-bold text-emerald-300 uppercase">
                    Instant Reward
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onWatchFreeCoinsAd();
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-gradient-to-br from-emerald-950/95 to-slate-900 border border-emerald-400/75 hover:border-emerald-200 text-left active:scale-95 transition shadow-md"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-400/20 border border-emerald-300/60 flex items-center justify-center shrink-0">
                      <Coins className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-game font-black text-sm text-white tabular-nums leading-tight">
                        +150 Coins
                      </div>
                      <div className="text-[10px] font-cyber text-emerald-300 flex items-center gap-1">
                        <PlayCircle className="w-3 h-3" />
                        Free Video
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onWatchFreeCrystalsAd();
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-gradient-to-br from-cyan-950/95 to-slate-900 border border-cyan-400/75 hover:border-cyan-200 text-left active:scale-95 transition shadow-md"
                  >
                    <div className="w-9 h-9 rounded-xl bg-cyan-400/20 border border-cyan-300/60 flex items-center justify-center shrink-0">
                      <Gem className="w-5 h-5 text-cyan-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-game font-black text-sm text-white tabular-nums leading-tight">
                        +20 Crystals
                      </div>
                      <div className="text-[10px] font-cyber text-cyan-300 flex items-center gap-1">
                        <PlayCircle className="w-3 h-3" />
                        Free Video
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onWatchMysteryCrateAd();
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-gradient-to-br from-purple-950/95 to-amber-950/80 border border-amber-400/80 hover:border-amber-200 text-left active:scale-95 transition shadow-md"
                  >
                    <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/65 flex items-center justify-center shrink-0">
                      <Gift className="w-5 h-5 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-game font-black text-xs text-amber-100 leading-tight">
                        Mystery Crate
                      </div>
                      <div className="text-[10px] font-cyber text-amber-300 tabular-nums">
                        +250c · +25g · +1 Spin
                      </div>
                    </div>
                  </button>

                  {onWatchMultiplierTokenAd && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsHubOpen(false);
                        onWatchMultiplierTokenAd();
                      }}
                      className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-gradient-to-br from-rose-950/95 to-amber-950/85 border border-rose-400/80 hover:border-amber-200 text-left active:scale-95 transition shadow-md"
                    >
                      <div className="w-9 h-9 rounded-xl bg-rose-400/20 border border-rose-300/65 flex items-center justify-center shrink-0">
                        <Zap className="w-5 h-5 text-amber-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-game font-black text-xs text-white leading-tight">
                          +2x Token Pack
                        </div>
                        <div className="text-[10px] font-cyber text-rose-200 tabular-nums">
                          Owned: {multiplierTokens} · +250c
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              </section>

              {/* 2. Game Modes */}
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 font-game font-black text-xs uppercase tracking-wider text-cyan-300">
                  <Play className="w-4 h-4 fill-cyan-300" />
                  <span>Jump Into Any Mode</span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsHubOpen(false);
                    onNavigate('daily_raid');
                  }}
                  className="w-full p-3 rounded-2xl bg-gradient-to-r from-rose-600/95 via-orange-500/90 to-amber-500/95 border-2 border-amber-200/85 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-2 shadow-[0_0_24px_rgba(244,63,94,0.45)] animate-raid-banner-pulse active:scale-95 transition"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Swords className="w-5 h-5 shrink-0" />
                    <span className="truncate text-left">
                      <span className="block text-[9px] font-cyber font-bold tracking-widest text-rose-950">
                        Rotating Guild Event · Mythic Loot
                      </span>
                      <span className="block text-sm font-black truncate">{dailyRaidTitle}</span>
                    </span>
                  </span>
                  {raidUnclaimedCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-400 text-slate-950 text-[10px] font-black shrink-0 tabular-nums">
                      {raidUnclaimedCount} Loot!
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/85 text-amber-200 text-[10px] font-black shrink-0">
                      Enter
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsHubOpen(false);
                    onNavigate('battle_pass');
                  }}
                  className="w-full p-3 rounded-2xl bg-gradient-to-r from-fuchsia-700/95 via-purple-700/95 to-cyan-600/95 border-2 border-fuchsia-300/85 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-2 shadow-[0_0_22px_rgba(217,70,239,0.4)] active:scale-95 transition"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                    <span className="truncate text-left">
                      <span className="block text-[9px] font-cyber font-bold tracking-widest text-cyan-200">
                        Season 1: Astral Zenith · Tier {battlePassTier}/20
                      </span>
                      <span className="block text-sm font-black truncate">Mythic Battle Pass</span>
                    </span>
                  </span>
                  {battlePassUnclaimedCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-lg bg-amber-300 text-slate-950 text-[10px] font-black shrink-0 tabular-nums">
                      {battlePassUnclaimedCount} New!
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 text-fuchsia-200 text-[10px] font-black shrink-0">
                      Open
                    </span>
                  )}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('treasure_map');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-500/90 to-emerald-500/90 border border-amber-200/80 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Compass className="w-4 h-4 shrink-0" />
                      <span className="truncate">Treasure Map</span>
                    </span>
                    {treasureUnclaimedCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 text-[9px] tabular-nums shrink-0">
                        {treasureUnclaimedCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('profile');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-indigo-700/95 to-cyan-700/95 border border-cyan-300/75 text-white font-game font-black text-xs uppercase tracking-wider flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Award className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="truncate">Profile Badges</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('guild_clans');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-sky-700/95 to-emerald-700/95 border border-emerald-300/75 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Users className="w-4 h-4 text-cyan-200 shrink-0" />
                      <span className="truncate">Guild Clans</span>
                    </span>
                    {clanUnclaimedCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[9px] tabular-nums shrink-0">
                        {clanUnclaimedCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('scratch_card');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-500/95 to-fuchsia-600/95 border border-amber-200/80 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Ticket className="w-4 h-4 text-amber-100 shrink-0" />
                      <span className="truncate">Scratch Card</span>
                    </span>
                    {scratchCardReady && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 text-[9px] uppercase shrink-0">
                        Free
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('relic_forge');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-orange-600/95 to-rose-600/95 border border-amber-300/75 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Hammer className="w-4 h-4 text-amber-200 shrink-0" />
                      <span className="truncate">Relic Forge</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-200 text-[9px] tabular-nums shrink-0">
                      {equippedRelicCount}/2
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('world_theme');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-cyan-700/95 to-indigo-700/95 border border-cyan-300/75 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Globe2 className="w-4 h-4 text-cyan-200 shrink-0" />
                      <span className="truncate">World Theme</span>
                    </span>
                    <span className="text-[9px] text-cyan-200 truncate max-w-[68px]">
                      {worldThemeLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('pet_hatchery');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-emerald-700/95 to-teal-700/95 border border-emerald-300/75 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Sparkles className="w-4 h-4 text-emerald-200 shrink-0" />
                      <span className="truncate">Sky Pets</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 text-emerald-200 text-[9px] tabular-nums shrink-0">
                      {skyPetOwnedCount}/6
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('ultimate_deck');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-violet-700/95 to-fuchsia-700/95 border border-fuchsia-300/75 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Zap className="w-4 h-4 text-amber-200 shrink-0" />
                      <span className="truncate">Ultimates</span>
                    </span>
                    <span className="text-[9px] text-fuchsia-100 truncate max-w-[70px]">
                      {equippedUltimateName}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('ad_ladder');
                    }}
                    className="cartoon-btn-gold p-2.5 col-span-2 rounded-2xl font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Gift className="w-4 h-4 shrink-0" />
                      <span className="truncate">Daily Ad Chest Ladder (5 Chests + Free Egg)</span>
                    </span>
                    {unclaimedAdCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 text-[9px] tabular-nums shrink-0">
                        {unclaimedAdCount} Ready
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('ghost_duel');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-purple-700/95 to-fuchsia-600/95 border border-fuchsia-300/80 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Ghost className="w-4 h-4 text-cyan-200 shrink-0" />
                      <span className="truncate">Ghost Duel</span>
                    </span>
                    {duelStreak > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 text-[9px] tabular-nums shrink-0">
                        {duelStreak}W
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('vip_calendar');
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-600/95 to-emerald-600/95 border border-amber-200/85 text-white font-game font-black text-xs uppercase tracking-wider flex items-center justify-between gap-1.5 active:scale-95 transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <CalendarDays className="w-4 h-4 text-amber-100 shrink-0" />
                      <span className="truncate">VIP Calendar</span>
                    </span>
                    {vipClaimReady ? (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 text-[9px] uppercase shrink-0">
                        Free
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950/80 text-emerald-200 text-[9px] tabular-nums shrink-0">
                        {adSkipTickets} Skip
                      </span>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onStartGame('adventure', highestUnlockedLevel);
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-500 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-2 border border-cyan-200 active:scale-95 transition"
                  >
                    <Play className="w-4 h-4 fill-slate-950 shrink-0" />
                    <span>Play Lvl {highestUnlockedLevel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onStartWithHeadstart();
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-2 border border-amber-200 active:scale-95 transition"
                  >
                    <Rocket className="w-4 h-4 shrink-0" />
                    <span>Turbo Start</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onStartGame('endless');
                    }}
                    className="p-2.5 rounded-2xl bg-purple-950/90 border border-purple-400/70 hover:border-purple-200 text-purple-100 font-game font-bold text-xs uppercase tracking-wider flex items-center gap-2 active:scale-95 transition"
                  >
                    <InfinityIcon className="w-4 h-4 text-purple-300 shrink-0" />
                    <span>Endless Sky</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onStartGame('boss_rush', BOSS_RUSH_LEVEL_ID);
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-rose-700/90 to-amber-700/90 border border-rose-400/75 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center gap-2 active:scale-95 transition"
                  >
                    <Swords className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>Boss Rush</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onStartGame('adventure', ELITE_BOSS_LEVEL_ID);
                    }}
                    className="p-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-700/90 to-indigo-700/90 border border-fuchsia-300/75 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center gap-2 active:scale-95 transition"
                  >
                    <Crown className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>Elite Boss</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onStartGame('adventure', 6);
                    }}
                    className="p-2.5 rounded-2xl bg-rose-950/90 border border-rose-400/70 hover:border-rose-200 text-rose-100 font-game font-bold text-xs uppercase tracking-wider flex items-center gap-2 active:scale-95 transition"
                  >
                    <Flame className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Hard Lvl 6</span>
                  </button>
                </div>
              </section>

              {/* 3. Heroes, Quests & Learn */}
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 font-game font-black text-xs uppercase tracking-wider text-emerald-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Heroes, Quests &amp; Learning</span>
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    {
                      label: 'Armory',
                      sub: 'Heroes & Gear',
                      icon: <ShoppingBag className="w-5 h-5 text-amber-300" />,
                      onClick: () => onNavigate('shop'),
                    },
                    {
                      label: 'Missions',
                      sub: dailyClaimableCount > 0 ? `${dailyClaimableCount} Ready!` : `${dailyStreak}d Streak`,
                      icon: <Trophy className="w-5 h-5 text-amber-300" />,
                      onClick: () => onNavigate('daily_challenges'),
                      highlight: dailyClaimableCount > 0,
                    },
                    {
                      label: 'Levels',
                      sub: `Lvl ${highestUnlockedLevel} Open`,
                      icon: <Layers className="w-5 h-5 text-cyan-300" />,
                      onClick: () => onNavigate('level_select'),
                    },
                    {
                      label: 'Wheel',
                      sub: spinAvailableCount > 0 ? `${spinAvailableCount} Free!` : 'Daily Spin',
                      icon: <Sparkles className="w-5 h-5 text-fuchsia-300" />,
                      onClick: () => onNavigate('lucky_spin'),
                      highlight: spinAvailableCount > 0,
                    },
                    {
                      label: 'Skill Lab',
                      sub: 'Train Reflex',
                      icon: <BrainCircuit className="w-5 h-5 text-cyan-300" />,
                      onClick: () => onNavigate('skill_academy'),
                    },
                    {
                      label: 'Tutorial',
                      sub: '30s Learn',
                      icon: <GraduationCap className="w-5 h-5 text-emerald-300" />,
                      onClick: () => onStartGame('tutorial', 0),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setIsHubOpen(false);
                        item.onClick();
                      }}
                      className={`p-2.5 rounded-2xl border flex flex-col items-center text-center gap-1 active:scale-95 transition ${
                        item.highlight
                          ? 'bg-amber-950/75 border-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.3)]'
                          : 'bg-slate-900/95 border-slate-700/85 hover:border-cyan-400'
                      }`}
                    >
                      {item.icon}
                      <span className="font-game font-black text-[11px] uppercase text-white leading-none">
                        {item.label}
                      </span>
                      <span className="text-[9px] font-cyber text-slate-300 leading-tight">
                        {item.sub}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* 4. Ghost Racing, Social & System */}
              <section className="space-y-2">
                <h3 className="flex items-center gap-1.5 font-game font-black text-xs uppercase tracking-wider text-purple-300">
                  <Ghost className="w-4 h-4" />
                  <span>Ghost Racing, Ranks &amp; System</span>
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('leaderboard');
                    }}
                    className="p-2.5 rounded-2xl bg-purple-950/75 border border-purple-400/70 hover:border-purple-200 text-left flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-game font-black text-xs uppercase text-white truncate">
                        Ghost &amp; Ranks
                      </div>
                      <div className="text-[10px] font-cyber text-purple-200 truncate">
                        Race Top Runs
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('milestones');
                    }}
                    className="p-2.5 rounded-2xl bg-slate-900/95 border border-slate-700/85 hover:border-cyan-400 text-left flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <Compass className="w-5 h-5 text-cyan-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-game font-black text-xs uppercase text-white truncate">
                        Roadmap
                      </div>
                      <div className="text-[10px] font-cyber text-slate-300 truncate">
                        Milestones
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('analytics');
                    }}
                    className="p-2.5 rounded-2xl bg-slate-900/95 border border-slate-700/85 hover:border-emerald-400 text-left flex items-center gap-2.5 active:scale-95 transition"
                  >
                    <BarChart2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-game font-black text-xs uppercase text-white truncate">
                        Stats
                      </div>
                      <div className="text-[10px] font-cyber text-slate-300 truncate">
                        Run Telemetry
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHubOpen(false);
                      onNavigate('cloud_sync');
                    }}
                    className={`p-2.5 rounded-2xl border text-left flex items-center gap-2.5 active:scale-95 transition ${
                      cloudConnected
                        ? 'bg-emerald-950/60 border-emerald-500/70'
                        : 'bg-slate-900/95 border-slate-700/85 hover:border-cyan-400'
                    }`}
                  >
                    <Cloud
                      className={`w-5 h-5 shrink-0 ${
                        cloudSyncStatus === 'syncing'
                          ? 'text-cyan-300 animate-pulse'
                          : cloudConnected
                          ? 'text-emerald-400'
                          : 'text-cyan-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-game font-black text-xs uppercase text-white truncate">
                        {cloudConnected ? 'Cloud Synced' : 'Cloud Save'}
                      </div>
                      <div className="text-[10px] font-cyber text-slate-300 truncate">
                        Backup Progress
                      </div>
                    </div>
                  </button>
                </div>
              </section>
            </div>
          </aside>
        </div>
      )}

      {/* Dedicated Floating Side Tab & Quick-View Daily Quests Drawer (Right Edge) */}
      <div className="fixed right-0 top-[38%] sm:top-1/2 -translate-y-1/2 z-40 flex items-center pointer-events-none">
        {!isSideTabOpen ? (
          <button
            type="button"
            onClick={() => setIsSideTabOpen(true)}
            aria-label="Open Quick Daily Quests Panel"
            className={`pointer-events-auto flex flex-col items-center gap-1 py-2 sm:py-3 px-1.5 sm:px-2 rounded-l-2xl bg-slate-950/94 border border-r-0 shadow-2xl transition hover:pr-3 active:scale-95 ${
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
          <div className="pointer-events-auto w-72 sm:w-80 max-h-[78dvh] [@media(max-height:460px)]:max-h-[72dvh] mr-2 rounded-2xl bg-slate-950/96 border border-cyan-500/60 shadow-2xl flex flex-col overflow-hidden">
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

      {/* Open Center Stage Spacer — keeps 3D Hero completely clear & visible */}
      <div className="flex-1 min-h-[155px] [@media(max-height:500px)]:min-h-[60px] [@media(max-height:400px)]:min-h-[38px] pointer-events-none" />

      {/* Bottom Perimeter Action Dock (Left: Play & Modes | Right: Compact Quests Widget + Spotlight) */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2 w-full mt-auto shrink-0">
        {/* Bottom-Left: Collapsible Loadout & Difficulty Drawer + Primary Play + Navigation */}
        <div className="relative flex flex-col items-start w-full sm:w-auto sm:max-w-xl order-1 min-w-0">
          {/* Collapsible Floating Loadout & Mode Drawer */}
          {isLoadoutOpen &&
            (onChangeDifficulty ||
              onToggleBooster ||
              onToggleOverdrive ||
              onToggleUseMultiplierToken) && (
              <div className="mb-2 w-full sm:w-[390px] bg-slate-950/96 border border-cyan-500/55 rounded-2xl p-3 shadow-2xl space-y-2.5 z-40">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" />
                    <span className="text-[11px] font-game font-black uppercase tracking-wider text-white">
                      Run Loadout &amp; Mode
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsLoadoutOpen(false)}
                    className="px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-[10px] font-cyber font-bold text-slate-200 flex items-center gap-1"
                  >
                    <span>Done</span>
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Explicit Difficulty Selector (Easy / Medium / Hard / Extreme) */}
                {onChangeDifficulty && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-cyber">
                      <span className="font-bold uppercase tracking-wider text-slate-300">
                        Difficulty Mode
                      </span>
                      <span className="text-cyan-300 tabular-nums">
                        {activeDifficulty.speedMult}x Spd · {activeDifficulty.projectileFreqMult}x Fire
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {DIFFICULTY_MODES.map((mode) => {
                        const isActive = difficulty === mode.id;
                        const activeClasses =
                          mode.id === 'easy'
                            ? 'bg-emerald-400 border-emerald-200 text-slate-950 shadow-sm shadow-emerald-500/30'
                            : mode.id === 'medium'
                            ? 'bg-cyan-400 border-cyan-200 text-slate-950 shadow-sm shadow-cyan-500/30'
                            : mode.id === 'hard'
                            ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-sm shadow-amber-500/30'
                            : 'bg-rose-500 border-rose-200 text-white shadow-sm shadow-rose-500/40';
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => onChangeDifficulty(mode.id)}
                            title={mode.description}
                            className={`px-2 py-1.5 rounded-xl border text-[10px] font-game font-black uppercase tracking-wider flex items-center justify-center gap-1 transition whitespace-nowrap ${
                              isActive
                                ? activeClasses
                                : 'bg-slate-900/90 border-slate-700/90 text-slate-300 hover:border-cyan-400 hover:text-white'
                            }`}
                          >
                            <span>{mode.label}</span>
                            <span className="opacity-85 tabular-nums">{mode.crystalScoreMult}x</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Pre-Run Tactical Loadout Boosters & Overdrive */}
                {(onToggleBooster || onToggleOverdrive || onToggleUseMultiplierToken) && (
                  <div className="space-y-1.5 pt-0.5">
                    <div className="text-[10px] font-cyber font-bold uppercase tracking-wider text-amber-300">
                      Tactical Modifiers &amp; Boosters
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {onToggleUseMultiplierToken && (
                        <button
                          type="button"
                          disabled={!useMultiplierToken && multiplierTokens <= 0}
                          onClick={onToggleUseMultiplierToken}
                          title="Spend 1 Multiplier Token for an instant 3x Score Multiplier +15s Boost at Run Start"
                          className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-game font-black uppercase tracking-wider flex items-center gap-1 transition whitespace-nowrap ${
                            useMultiplierToken
                              ? 'bg-gradient-to-r from-amber-400 to-rose-400 border-amber-100 text-slate-950 shadow-md shadow-amber-500/40'
                              : multiplierTokens > 0
                              ? 'bg-amber-950/90 border-amber-400/75 hover:border-amber-200 text-amber-200 hover:text-white'
                              : 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                          }`}
                        >
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>Token 3x</span>
                          <span className="tabular-nums">({multiplierTokens})</span>
                        </button>
                      )}
                      {onToggleOverdrive && (
                        <button
                          type="button"
                          onClick={onToggleOverdrive}
                          title="Overdrive Challenge: +18% Run Speed, denser sentinel drones & pulse gates, +35% Score & +1 Bonus Crystal on Victory"
                          className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-game font-black uppercase tracking-wider flex items-center gap-1 transition whitespace-nowrap ${
                            overdriveEnabled
                              ? 'bg-gradient-to-r from-rose-600/90 to-amber-500/90 border-amber-300 text-white shadow-md shadow-rose-500/40 ring-1 ring-amber-300/70'
                              : 'bg-slate-900/90 border-rose-500/55 hover:border-rose-300 text-rose-200 hover:text-white'
                          }`}
                        >
                          <Flame className="w-3 h-3 text-amber-300 shrink-0" />
                          <span>Overdrive</span>
                          <span className="text-amber-200 tabular-nums">
                            {overdriveEnabled ? 'ON +35%' : '+35%'}
                          </span>
                        </button>
                      )}
                      {onToggleBooster &&
                        PRE_RUN_BOOSTERS.map((booster) => {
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
                              className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-cyber font-bold flex items-center gap-1 transition whitespace-nowrap ${
                                isArmed
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm shadow-emerald-500/30 ring-1 ring-emerald-400/60'
                                  : canAfford
                                  ? 'bg-slate-900/90 border-slate-700 hover:border-amber-400 text-slate-200 hover:text-white'
                                  : 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
                              }`}
                            >
                              {booster.id === 'shield' ? (
                                <ShieldCheck className="w-3 h-3 text-emerald-300 shrink-0" />
                              ) : booster.id === 'magnet' ? (
                                <Magnet className="w-3 h-3 text-fuchsia-300 shrink-0" />
                              ) : (
                                <Zap className="w-3 h-3 text-amber-300 shrink-0" />
                              )}
                              <span>{booster.label}</span>
                              <span className="tabular-nums text-amber-300">
                                {isArmed ? 'ON' : `${booster.costCoins}c`}
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* Compact 1-Line Loadout & Mode Summary Toggle */}
          {(onChangeDifficulty ||
            onToggleBooster ||
            onToggleOverdrive ||
            onToggleUseMultiplierToken) && (
            <button
              type="button"
              onClick={() => setIsLoadoutOpen((v) => !v)}
              className={`mb-1.5 px-2.5 py-1 min-h-[28px] rounded-xl border text-[10px] font-cyber font-bold flex items-center gap-1.5 transition whitespace-nowrap ${
                isLoadoutOpen
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-100 shadow-md shadow-cyan-500/20'
                  : 'bg-slate-950/88 border-slate-700/90 hover:border-cyan-400 text-slate-200 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3 text-cyan-300 shrink-0" />
              <span className="font-game font-black uppercase text-white">
                {activeDifficulty.label} · {activeDifficulty.crystalScoreMult}x
              </span>
              {overdriveEnabled && (
                <span className="px-1.5 py-0.2 rounded bg-rose-500/30 border border-rose-400/70 text-rose-200 text-[9px] font-black">
                  OVERDRIVE
                </span>
              )}
              {useMultiplierToken && (
                <span className="px-1.5 py-0.2 rounded bg-amber-400/25 border border-amber-300/70 text-amber-200 text-[9px] font-black">
                  3X TOKEN
                </span>
              )}
              {armedBoosters.length > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/25 border border-emerald-400/70 text-emerald-200 text-[9px] font-black tabular-nums">
                  +{armedBoosters.length} Boost{armedBoosters.length > 1 ? 's' : ''}
                </span>
              )}
              <span className="text-cyan-300/90 ml-0.5 flex items-center gap-0.5">
                <span className="hidden sm:inline">{isLoadoutOpen ? 'Hide' : 'Loadout'}</span>
                {isLoadoutOpen ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronUp className="w-3 h-3" />
                )}
              </span>
            </button>
          )}

          {/* Clean Primary Play & One-Tap Quick Actions (Zero Overflow) */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
            <button
              type="button"
              onClick={() => onStartGame('adventure', highestUnlockedLevel)}
              className="cartoon-btn-primary px-4 sm:px-6 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] [@media(max-height:460px)]:py-1 font-game font-black text-xs sm:text-sm tracking-wider uppercase flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-slate-950 shrink-0" />
              <span>
                {highestUnlockedLevel > 1
                  ? `Play Lvl ${highestUnlockedLevel}`
                  : 'Play · Lvl 1'}
              </span>
              {starterBoostAdActive && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-300 text-slate-950 font-black text-[9px] leading-none uppercase">
                  +Boost
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onStartWithHeadstart}
              className="cartoon-btn-gold px-3.5 sm:px-4 py-2 sm:py-2.5 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] [@media(max-height:460px)]:py-1 font-game font-black text-xs tracking-wider uppercase flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Start with Shield + 12s Coin Magnet + 2x Score"
            >
              <Rocket className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Turbo</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ad_ladder')}
              className="cartoon-btn-gold px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Daily 5-Step Ad Chest Ladder & Free Boosts"
            >
              <Gift className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Ad Chests</span>
              {unclaimedAdCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-black text-[9px] leading-none tabular-nums">
                  {unclaimedAdCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-slate-950/92 border border-amber-400/55 hover:border-amber-300 text-white font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
              <span>Armory</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('daily_raid')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-gradient-to-r from-rose-600/95 to-amber-500/95 border border-amber-200/85 hover:brightness-110 text-slate-950 font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 shadow-[0_0_20px_rgba(244,63,94,0.42)] animate-hud-neon-breathe active:scale-95 transition whitespace-nowrap shrink-0"
              title="Daily Rotating Raid Boss & Guild Contribution Leaderboard"
            >
              <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Raid</span>
              {raidUnclaimedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-300 text-slate-950 font-black text-[9px] leading-none tabular-nums">
                  {raidUnclaimedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('battle_pass')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-gradient-to-r from-fuchsia-600/95 to-cyan-500/95 border border-fuchsia-200/85 hover:brightness-110 text-white font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 shadow-[0_0_18px_rgba(217,70,239,0.4)] active:scale-95 transition whitespace-nowrap shrink-0"
              title="Season 1: Astral Zenith Battle Pass & Mythic Reward Track"
            >
              <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-200 shrink-0" />
              <span>Pass</span>
              {battlePassUnclaimedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 font-black text-[9px] leading-none tabular-nums">
                  {battlePassUnclaimedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ghost_duel')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-gradient-to-r from-purple-700/95 to-fuchsia-600/95 border border-fuchsia-300/80 hover:brightness-110 text-white font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Live Multiplayer Ghost Duels & Instant Rematch"
            >
              <Ghost className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-200 shrink-0" />
              <span>Duel</span>
              {duelStreak > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 font-black text-[9px] leading-none tabular-nums">
                  {duelStreak}W
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('vip_calendar')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-gradient-to-r from-amber-500/95 to-emerald-500/95 border border-amber-200/85 hover:brightness-110 text-slate-950 font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Monthly VIP Reward Calendar & Ad-Skip Tickets"
            >
              <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>VIP</span>
              {vipClaimReady ? (
                <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-black text-[9px] leading-none uppercase">
                  Free
                </span>
              ) : adSkipTickets > 0 ? (
                <span className="px-1.5 py-0.5 rounded bg-slate-950 text-emerald-300 font-black text-[9px] leading-none tabular-nums">
                  {adSkipTickets}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-purple-950/90 border border-purple-400/65 hover:border-purple-200 text-purple-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
            >
              <Ghost className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
              <span>Ghosts</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('treasure_map')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-gradient-to-r from-amber-500/95 to-emerald-500/95 border border-amber-200/85 hover:brightness-110 text-slate-950 font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Daily Secret Sky Treasure Map"
            >
              <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Map</span>
              {treasureUnclaimedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-black text-[9px] leading-none tabular-nums">
                  {treasureUnclaimedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('guild_clans')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-sky-950/92 border border-emerald-400/65 hover:border-emerald-200 text-emerald-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Guild Clans & Weekly Co-Op Missions"
            >
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" />
              <span>Clan</span>
              {clanUnclaimedCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-300 text-slate-950 font-black text-[9px] leading-none tabular-nums">
                  {clanUnclaimedCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('scratch_card')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-gradient-to-r from-fuchsia-600/95 to-amber-500/95 border border-amber-200/85 hover:brightness-110 text-white font-game font-black text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Daily Lucky Scratch Card"
            >
              <Ticket className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-100 shrink-0" />
              <span>Scratch</span>
              {scratchCardReady && (
                <span className="px-1.5 py-0.5 rounded bg-slate-950 text-amber-300 font-black text-[9px] leading-none uppercase">
                  Free
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('relic_forge')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-orange-950/92 border border-amber-400/65 hover:border-amber-200 text-amber-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Craftable Passive Relics & 2-Slot Build Loadout"
            >
              <Hammer className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
              <span>Relics</span>
              <span className="text-[10px] text-amber-300 tabular-nums">{equippedRelicCount}/2</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('world_theme')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-cyan-950/92 border border-cyan-400/65 hover:border-cyan-200 text-cyan-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Selectable 3D World Themes"
            >
              <Globe2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
              <span>Worlds</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('pet_hatchery')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-emerald-950/92 border border-emerald-400/65 hover:border-emerald-200 text-emerald-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Flying Sky Pet Hatchery"
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300 shrink-0" />
              <span>Pets</span>
              <span className="text-[10px] text-emerald-300 tabular-nums">{skyPetOwnedCount}/6</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ultimate_deck')}
              className="relative px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-violet-950/92 border border-fuchsia-400/65 hover:border-fuchsia-200 text-fuchsia-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Active Ultimate Ability Deck"
            >
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
              <span>Ultimates</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-indigo-950/92 border border-cyan-400/65 hover:border-cyan-200 text-cyan-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
              title="Player Profile Badge Wall & Trophy Showcase"
            >
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 shrink-0" />
              <span>Profile</span>
            </button>

            <button
              type="button"
              onClick={() => setIsHubOpen(true)}
              className="px-3 py-2 min-h-[40px] sm:min-h-[46px] [@media(max-height:460px)]:min-h-[36px] rounded-2xl bg-slate-950/92 border border-cyan-400/65 hover:border-cyan-200 text-cyan-100 font-game font-bold text-[11px] sm:text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-300 shrink-0" />
              <span>All Modes</span>
            </button>
          </div>
        </div>

        {/* Bottom-Right Dock: Single-Line Quests/Vault Card (expands on click) + Compact Spotlight */}
        <div className="flex flex-col items-stretch sm:items-end gap-1.5 w-full sm:w-[272px] md:w-[330px] order-2 shrink-0">
          <div
            className={`w-full rounded-2xl bg-slate-950/92 border transition ${
              justUnlockedMilestoneDays !== null
                ? 'border-amber-300 animate-milestone-unlock-glow'
                : questSummary.totalReady > 0 || dailyClaimableCount > 0 || passiveInfo.pendingCoins > 0
                ? 'border-amber-400/75 animate-menu-border-pulse'
                : 'border-cyan-500/45'
            } shadow-xl overflow-visible`}
          >
            {/* Slim Single-Row Summary Header */}
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => setIsQuestWidgetExpanded((prev) => !prev)}
                aria-expanded={isQuestWidgetExpanded}
                className="flex items-center gap-2 text-left min-w-0 flex-1 group"
              >
                <div className="relative w-7 h-7 rounded-xl bg-gradient-to-br from-amber-500/30 to-orange-600/30 border border-amber-400/80 flex items-center justify-center shrink-0 animate-streak-aura">
                  <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-400 animate-streak-flame" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-game font-extrabold text-[11px] tracking-wider uppercase text-white group-hover:text-cyan-200 transition truncate">
                      Quests &amp; Vault
                    </span>
                    {dailyClaimableCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] leading-none uppercase tabular-nums shrink-0">
                        {dailyClaimableCount} Ready
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-cyber text-slate-300 truncate tabular-nums">
                    {questSummary.completedDailyCount}/{questSummary.dailyQuests.length} Quests ·{' '}
                    <span className="text-amber-300">+{passiveInfo.pendingCoins}c</span> ·{' '}
                    {dailyCountdown.formattedHm}
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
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
                    label={`Day ${questSummary.readyMilestone.days}`}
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
                  className="p-1 min-h-[28px] min-w-[28px] rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white flex items-center justify-center transition"
                >
                  {isQuestWidgetExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

          {/* Expanded Interactive Quests, Bounties & Milestones Segmented Dashboard */}
          {isQuestWidgetExpanded && (
            <div className="px-2.5 pb-2.5 pt-2 border-t border-slate-800 space-y-2.5 max-h-[30vh] sm:max-h-[250px] [@media(max-height:460px)]:max-h-[28vh] overflow-y-auto">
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

          <NativeAdCard
            placement="main_menu_spotlight"
            compact
            onFallbackAction={onNativeFallbackAction}
            className="w-full mt-2 hidden sm:block [@media(max-height:500px)]:hidden"
          />
        </div>
      </div>
    </div>
  );
});

MainMenu.displayName = 'MainMenu';
