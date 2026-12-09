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
}) => {
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-4 sm:p-8 pointer-events-auto select-none overflow-y-auto bg-gradient-to-r from-slate-950/90 via-slate-950/45 to-transparent">
      {/* Top Header Bar: Currencies, Glowing Login Streak Badge & Quick Nav */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 w-full shrink-0">
        {/* Currencies + Quick Free Coins Ad */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-800 rounded-2xl px-3.5 py-1.5 shadow-lg">
            <div className="flex items-center gap-1.5 text-amber-400 font-cyber font-bold text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="tabular-nums">{coins}</span>
              <span className="text-[10px] text-amber-500 font-normal">COINS</span>
            </div>
            <div className="h-3 w-[1px] bg-slate-700" />
            <div className="flex items-center gap-1.5 text-cyan-300 font-cyber font-bold text-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span className="tabular-nums">{crystals}</span>
              <span className="text-[10px] text-cyan-400 font-normal">CRYSTALS</span>
            </div>
          </div>

          {/* Glowing Login Streak Badge / Counter */}
          <button
            onClick={() => onNavigate('daily_challenges')}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-amber-950/90 to-orange-950/90 border border-amber-400/75 text-amber-200 font-cyber font-bold text-xs shadow-[0_0_20px_rgba(245,158,11,0.45)] hover:brightness-110 active:scale-95 transition"
            title="Daily Login Streak & Challenges"
          >
            <Flame className="w-4 h-4 text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            <span className="tabular-nums">
              {dailyStreak} {dailyStreak === 1 ? 'Day' : 'Days'} Streak
            </span>
            {dailyClaimableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-game font-black text-[10px]">
                +{dailyClaimableCount}
              </span>
            )}
          </button>

          {/* Free Coins, Crystals & Mystery Crate Sponsor Ad Buttons */}
          <button
            onClick={onWatchFreeCoinsAd}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-950/90 border border-emerald-400/70 text-emerald-200 hover:brightness-110 active:scale-95 font-cyber font-bold text-xs shadow-lg shadow-emerald-950/50 transition"
            title="Watch Sponsor Boost for +120 Free Coins"
          >
            <Coins className="w-3.5 h-3.5 text-amber-300" />
            <span>+120 Ad</span>
          </button>

          <button
            onClick={onWatchFreeCrystalsAd}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-cyan-950/90 border border-cyan-400/70 text-cyan-200 hover:brightness-110 active:scale-95 font-cyber font-bold text-xs shadow-lg shadow-cyan-950/50 transition"
            title="Watch Sponsor Boost for +15 Free Crystals"
          >
            <Gem className="w-3.5 h-3.5 text-cyan-300" />
            <span>+15 Ad</span>
          </button>

          <button
            onClick={onWatchMysteryCrateAd}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-purple-950/95 to-amber-950/90 border border-amber-400/75 text-amber-200 hover:brightness-110 active:scale-95 font-cyber font-bold text-xs shadow-lg shadow-amber-950/40 transition"
            title="Watch Sponsor Ad for Sky Mystery Crate (+250 Coins, +25 Crystals, +1 Spin)"
          >
            <Gift className="w-3.5 h-3.5 text-amber-300" />
            <span>Crate Ad</span>
          </button>
        </div>

        {/* Top Quick Navigation Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('lucky_spin')}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-950/90 border border-purple-400/60 text-xs font-cyber font-bold text-purple-200 hover:text-white hover:border-purple-300 transition shadow-md"
            title="Lucky Sky Wheel"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Spin</span>
            {spinAvailableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 font-game font-black text-[10px]">
                {spinAvailableCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onNavigate('milestones')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/85 border border-slate-700 text-xs font-cyber text-slate-300 hover:text-white hover:border-cyan-400 transition"
            title="Development Milestones"
          >
            <Compass className="w-4 h-4 text-cyan-400" />
            <span className="hidden lg:inline">Milestones</span>
          </button>

          <button
            onClick={() => onNavigate('analytics')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/85 border border-slate-700 text-xs font-cyber text-slate-300 hover:text-white hover:border-cyan-400 transition"
            title="Player Analytics & Retention"
          >
            <BarChart2 className="w-4 h-4 text-emerald-400" />
            <span className="hidden lg:inline">Stats</span>
          </button>

          <button
            onClick={() => onNavigate('settings')}
            className="w-9 h-9 rounded-xl bg-slate-900/85 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 flex items-center justify-center transition"
            title="Game Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom-Left Hero Lockup & Action Dock (keeps center/right 3D warrior open & visible) */}
      <div className="flex flex-col items-start max-w-md mt-auto pt-4 pb-1">
        <div className="w-full mb-2.5">
          <SevenDayStreakBar
            loginStreak={dailyStreak}
            dailyBonusClaimed={dailyBonusClaimed}
            onOpenDailyModal={() => onNavigate('daily_challenges')}
          />
        </div>

        <div className="text-[11px] font-cyber text-cyan-300 tracking-widest uppercase mb-1">
          3D Sky Action Runner · 60 FPS
        </div>

        <h1 className="font-game font-extrabold text-3xl sm:text-5xl tracking-wider uppercase leading-none bg-gradient-to-r from-white via-cyan-200 to-sky-400 bg-clip-text text-transparent drop-shadow-lg">
          RIFT RUNNER 3D
        </h1>
        <div className="flex items-center gap-2 mt-1 text-cyan-400 font-cyber font-bold tracking-[0.2em] text-[11px] sm:text-xs uppercase">
          <span className="h-[2px] w-5 bg-cyan-400" />
          <span>Sky Adventure</span>
          <span className="h-[2px] w-5 bg-cyan-400" />
        </div>

        <p className="mt-2 text-slate-300 text-xs max-w-sm font-sans leading-snug drop-shadow">
          Sprint across floating sky islands, trigger Sky Fever combos, and defeat the Sky Colossus.
        </p>

        {/* Primary Play Actions */}
        <div className="flex flex-wrap items-center gap-2 mt-3.5">
          <button
            onClick={() => onStartGame('adventure', 1)}
            className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600 text-slate-950 font-game font-black text-sm sm:text-base tracking-wider uppercase flex items-center gap-2 shadow-lg shadow-cyan-500/40 hover:brightness-110 active:scale-95 transition-all"
          >
            <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-slate-950" />
            Play Now
          </button>

          <button
            onClick={onStartWithHeadstart}
            className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-game font-black text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1.5 shadow-lg shadow-amber-500/30 hover:brightness-110 active:scale-95 transition"
            title="Watch Boost Ad to start with Shield + 12s Magnet + 2x Score"
          >
            <Rocket className="w-4 h-4" />
            Turbo Boost (Ad)
          </button>

          <button
            onClick={() => onStartGame('endless')}
            className="px-3.5 py-2.5 rounded-2xl bg-purple-950/90 border border-purple-400/60 hover:border-purple-300 text-purple-100 font-game font-bold text-xs sm:text-sm tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition"
          >
            <InfinityIcon className="w-4 h-4 text-purple-300" />
            Endless
          </button>
        </div>

        {/* Secondary Progression Actions */}
        <div className="flex flex-wrap items-center gap-2 mt-2.5">
          <button
            onClick={() => onStartGame('tutorial', 0)}
            className="px-3.5 py-2 rounded-xl bg-cyan-950/90 border border-cyan-400/60 hover:border-cyan-300 text-cyan-100 font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition"
          >
            <GraduationCap className="w-3.5 h-3.5 text-cyan-300" />
            Tutorial
          </button>

          <button
            onClick={() => onNavigate('level_select')}
            className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-cyan-400 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition"
          >
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            Levels
          </button>

          <button
            onClick={() => onNavigate('shop')}
            className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-slate-700 hover:border-amber-400 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
            Armory
          </button>

          <button
            onClick={() => onNavigate('daily_challenges')}
            className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-amber-500/50 hover:border-amber-300 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            Daily Missions
          </button>

          <button
            onClick={() => onNavigate('leaderboard')}
            className="px-3.5 py-2 rounded-xl bg-slate-900/90 border border-purple-500/50 hover:border-purple-300 text-white font-game font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 active:scale-95 transition"
          >
            <Crown className="w-3.5 h-3.5 text-amber-300" />
            Leaderboard
          </button>
        </div>
      </div>
    </div>
  );
};
