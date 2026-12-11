/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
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
} from 'lucide-react';
import { GameMode, GameState } from '../types/game';
import { SevenDayStreakBar } from './SevenDayStreakBar';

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
  selectedHeroName?: string;
  selectedTrailName?: string;
  spatial8dAudio?: boolean;
}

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
  selectedHeroName = 'Kael · Vanguard',
  selectedTrailName = 'Astral Cyan Stream',
  spatial8dAudio = true,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between px-3.5 py-3 sm:px-7 sm:py-5 pointer-events-auto select-none overflow-y-auto bg-gradient-to-r from-slate-950/92 via-slate-950/55 to-transparent">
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

          {/* Login Streak */}
          <button
            type="button"
            onClick={() => onNavigate('daily_challenges')}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-amber-950/85 border border-amber-400/75 text-amber-100 font-cyber font-bold text-xs shadow-md hover:border-amber-300 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
            title="Daily Login Streak & Challenges"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
            <span className="tabular-nums">
              {dailyStreak} {dailyStreak === 1 ? 'Day' : 'Days'} Streak
            </span>
            {dailyClaimableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none">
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
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] leading-none">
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

      {/* Bottom-Left Hero Lockup & Action Dock (keeps center/right 3D warrior open & visible) */}
      <div className="flex flex-col items-start max-w-lg mt-auto pt-2 [@media(max-height:460px)]:pt-1">
        <div className="w-full max-w-md mb-2 [@media(max-height:460px)]:mb-1.5">
          <SevenDayStreakBar
            loginStreak={dailyStreak}
            dailyBonusClaimed={dailyBonusClaimed}
            onOpenDailyModal={() => onNavigate('daily_challenges')}
          />
        </div>

        <div className="text-[11px] font-cyber font-semibold text-cyan-300 tracking-[0.16em] uppercase mb-0.5 [@media(max-height:460px)]:hidden">
          Ultra 8D Sky Action Runner · 8 Worlds
        </div>

        <h1 className="font-game font-extrabold text-3xl sm:text-5xl [@media(max-height:460px)]:text-2xl tracking-wider uppercase leading-none bg-gradient-to-r from-white via-cyan-100 to-sky-400 bg-clip-text text-transparent drop-shadow-[0_3px_14px_rgba(2,132,199,0.5)]">
          RIFT RUNNER 3D
        </h1>

        <div className="flex items-center gap-2 mt-1 text-cyan-300 font-cyber font-bold tracking-[0.18em] text-[11px] uppercase">
          <span className="h-[2px] w-5 bg-cyan-400" />
          <span>Pro Max Edition</span>
          <span className="h-[2px] w-5 bg-cyan-400" />
        </div>

        <div className="mt-1 text-[11px] font-cyber text-slate-300 tracking-wide">
          Hero: <strong className="text-amber-300">{selectedHeroName}</strong> · Trail:{' '}
          <strong className="text-cyan-300">{selectedTrailName}</strong> · 8D Audio{' '}
          <strong className={spatial8dAudio ? 'text-emerald-300' : 'text-slate-400'}>
            {spatial8dAudio ? 'On' : 'Off'}
          </strong>
        </div>

        <p className="mt-1.5 text-slate-200 text-xs sm:text-[13px] max-w-md font-sans leading-snug drop-shadow [@media(max-height:460px)]:hidden">
          Dash across 8 floating sky realms with 4 playable heroes, 8D spatial surround audio, and dazzling rift trails.
        </p>

        {/* Primary Play Actions */}
        <div className="flex flex-wrap items-center gap-2 mt-2.5 [@media(max-height:460px)]:mt-2">
          <button
            type="button"
            onClick={() => onStartGame('adventure', 1)}
            className="px-6 py-2.5 min-h-[44px] [@media(max-height:460px)]:min-h-[38px] [@media(max-height:460px)]:py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 text-slate-950 font-game font-black text-sm sm:text-base tracking-wider uppercase flex items-center gap-2 shadow-[0_6px_24px_rgba(56,189,248,0.45)] border border-cyan-200/80 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950 shrink-0" />
            <span>Play Now</span>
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
      </div>
    </div>
  );
};
