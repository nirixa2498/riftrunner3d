/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Star, Play, RotateCcw, Layers, Sparkles, Gem, Award, Coins, Crown, Zap } from 'lucide-react';
import { PlayerStats, LevelConfig } from '../types/game';
import { NativeAdPayload } from '../game/admob';
import { NativeAdCard } from './NativeAdCard';

export interface RunMasteryGainSummary {
  heroName: string;
  xpGained: number;
  prevLevel: number;
  newLevel: number;
  progressPct: number;
  isMaxLevel: boolean;
  unlockedPerkTitle?: string;
}

interface VictoryModalProps {
  stats: PlayerStats;
  levelConfig: LevelConfig;
  elapsedSeconds: number;
  canDoubleCoins: boolean;
  doubleCoinsClaimed: boolean;
  isNewHighScore?: boolean;
  isNewBestDistance?: boolean;
  onDoubleCoins: () => void;
  onTripleMegaBonus?: () => void;
  onNextLevel: () => void;
  onReplay: () => void;
  onLevelSelect: () => void;
  onLeaderboard: () => void;
  onHome: () => void;
  hasNextLevel: boolean;
  masteryGain?: RunMasteryGainSummary | null;
  onWatchFreeCrystals?: () => void;
  onNativeFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  stats,
  levelConfig,
  elapsedSeconds,
  canDoubleCoins,
  doubleCoinsClaimed,
  isNewHighScore = false,
  isNewBestDistance = false,
  onDoubleCoins,
  onTripleMegaBonus,
  onNextLevel,
  onReplay,
  onLevelSelect,
  onLeaderboard,
  onHome,
  hasNextLevel,
  masteryGain = null,
  onWatchFreeCrystals,
  onNativeFallbackAction,
}) => {
  // Calculate stars
  let stars = 1;
  if (stats.crystals >= Math.floor(levelConfig.crystalTarget * 0.6)) stars = 2;
  if (stats.crystals >= levelConfig.crystalTarget && elapsedSeconds <= levelConfig.parTime * 1.3) stars = 3;

  useEffect(() => {
    // Confetti celebration burst + high-yield celebratory screen flash & particle bursts
    try {
      confetti({
        particleCount: 130,
        spread: 95,
        origin: { y: 0.55 },
        colors: ['#38bdf8', '#facc15', '#a855f7', '#34d399', '#f43f5e', '#ffffff'],
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 75,
          angle: 60,
          spread: 75,
          origin: { x: 0.08, y: 0.55 },
          colors: ['#fde047', '#22d3ee', '#f43f5e', '#e879f9'],
        });
        confetti({
          particleCount: 75,
          angle: 120,
          spread: 75,
          origin: { x: 0.92, y: 0.55 },
          colors: ['#34d399', '#e879f9', '#facc15', '#38bdf8'],
        });
      }, 220);
    } catch {
      // safe fallback
    }
  }, []);

  const isHighDifficulty = levelConfig.id >= 6 || levelConfig.id < 0;

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 select-none pointer-events-auto overflow-hidden">
      {/* Celebratory Screen Flash Effect */}
      <div className="absolute inset-0 bg-cyan-400/10 pointer-events-none animate-pulse duration-500 z-0" />

      {/* Sparkling Particle Bursts Overlay */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute animate-ping text-amber-300 opacity-75"
            style={{
              top: `${15 + (i * 7) % 75}%`,
              left: `${10 + (i * 17) % 80}%`,
              animationDuration: `${1.2 + (i % 3) * 0.6}s`,
              animationDelay: `${(i * 0.2) % 1}s`,
            }}
          >
            <Sparkles className="w-4 h-4" />
          </div>
        ))}
      </div>

      <div className="relative w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border border-cyan-400/80 bg-slate-900/98 p-4 sm:p-6 shadow-2xl flex flex-col items-center text-center z-10">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none animate-claim-halo bg-gradient-to-r from-amber-400/25 via-cyan-400/25 to-emerald-400/25 z-0" />
        {/* Victory Badge */}
        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 p-1 shadow-lg shadow-amber-500/40 flex items-center justify-center text-slate-950 mb-2 animate-bounce">
          <Award className="w-7 h-7" />
        </div>

        <span className="text-[11px] font-cyber text-cyan-300 font-bold uppercase tracking-widest mb-0.5">
          {isHighDifficulty ? '⚡ Elite Hardcore Victory ⚡' : 'Level Complete'}
        </span>
        <h2 className="font-game font-extrabold text-2xl sm:text-3xl text-white mb-0.5">
          VICTORY!
        </h2>
        <p className="text-xs text-slate-400 mb-2 font-cyber">
          {levelConfig.name}
        </p>

        {(isNewHighScore || isNewBestDistance) && (
          <div className="mb-2 text-[11px] font-cyber font-bold uppercase tracking-wider text-amber-300">
            ★ {isNewHighScore ? 'New All-Time High Score!' : 'New Best Distance!'} ★
          </div>
        )}

        {/* Star Rating */}
        <div className="flex items-center gap-2 mb-4">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-8 h-8 transition-all duration-300 ${
                s <= stars
                  ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-[0_0_10px_rgba(250,204,21,0.6)]'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Stats Grid */}
        <div className="w-full grid grid-cols-2 gap-2 mb-4 text-xs font-cyber">
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-left">
            <span className="text-slate-400 block text-[10px]">TIME</span>
            <span className="text-base font-game font-bold text-white tabular-nums">{elapsedSeconds}s</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-left">
            <span className="text-slate-400 block text-[10px]">TOTAL SCORE</span>
            <span className="text-base font-game font-bold text-amber-400 tabular-nums">{stats.score}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-100 tabular-nums font-semibold">
              +{doubleCoinsClaimed ? stats.coins * 2 : stats.coins} Coins
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
            <Gem className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="text-slate-100 tabular-nums font-semibold">+{stats.crystals} Crystals</span>
          </div>
        </div>

        {masteryGain && (
          <div className="w-full mb-3 p-2.5 rounded-xl bg-slate-950/90 border border-cyan-500/45 text-left">
            <div className="flex items-center justify-between gap-2 text-[11px] font-cyber">
              <span className="font-bold text-cyan-300 truncate">
                {masteryGain.heroName.split('·')[0].trim()} · Lv.{masteryGain.newLevel}
                {masteryGain.isMaxLevel ? ' MASTER' : ''}
              </span>
              <span className="font-black text-emerald-300 tabular-nums shrink-0">
                +{masteryGain.xpGained} XP
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1.5">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${masteryGain.progressPct}%` }}
              />
            </div>
            {masteryGain.newLevel > masteryGain.prevLevel && masteryGain.unlockedPerkTitle && (
              <div className="mt-1.5 text-[10px] font-game font-black uppercase tracking-wider text-amber-300">
                ★ Level Up! Unlocked: {masteryGain.unlockedPerkTitle}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2 w-full">
          {canDoubleCoins && !doubleCoinsClaimed && stats.coins > 0 && (
            <div className="grid grid-cols-1 gap-1.5 w-full">
              {onTripleMegaBonus && (
                <button
                  type="button"
                  onClick={onTripleMegaBonus}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-fuchsia-400 to-cyan-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition shadow-lg shadow-amber-500/25 whitespace-nowrap"
                >
                  <Zap className="w-4 h-4 shrink-0" />
                  3x Mega: +{stats.coins}c +15 Gems +1 Token
                </button>
              )}
              <button
                type="button"
                onClick={onDoubleCoins}
                className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition shadow-md shadow-amber-500/20 whitespace-nowrap"
              >
                <Coins className="w-4 h-4 shrink-0" />
                Double Coins (+{stats.coins})
              </button>
            </div>
          )}

          {onWatchFreeCrystals && (
            <button
              type="button"
              onClick={onWatchFreeCrystals}
              className="w-full py-2 rounded-xl bg-cyan-950/90 border border-cyan-400/65 hover:border-cyan-300 text-cyan-100 font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition whitespace-nowrap"
            >
              <Gem className="w-4 h-4 text-cyan-300 shrink-0" />
              Claim +20 Free Crystals
            </button>
          )}

          {hasNextLevel ? (
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Next Level
            </button>
          ) : (
            <div className="py-2 px-3 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-cyber font-bold">
              ★ Campaign Mastered! Guardian Defeated! ★
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 w-full">
            <button
              type="button"
              onClick={onReplay}
              className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>

            <button
              type="button"
              onClick={onLevelSelect}
              className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Levels
            </button>

            <button
              type="button"
              onClick={onLeaderboard}
              className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              Ranks
            </button>
          </div>

          <button
            type="button"
            onClick={onHome}
            className="w-full py-2 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-600 text-slate-300 font-cyber font-semibold text-xs uppercase tracking-wider transition"
          >
            Main Menu
          </button>
        </div>

        <NativeAdCard
          placement="victory_card"
          compact
          onFallbackAction={onNativeFallbackAction}
          className="w-full mt-3"
        />
      </div>
    </div>
  );
};
