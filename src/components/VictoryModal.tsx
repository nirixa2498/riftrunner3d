/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Star, Play, RotateCcw, Layers, Sparkles, Gem, Award, Coins, Crown } from 'lucide-react';
import { PlayerStats, LevelConfig } from '../types/game';

interface VictoryModalProps {
  stats: PlayerStats;
  levelConfig: LevelConfig;
  elapsedSeconds: number;
  canDoubleCoins: boolean;
  doubleCoinsClaimed: boolean;
  isNewHighScore?: boolean;
  isNewBestDistance?: boolean;
  onDoubleCoins: () => void;
  onNextLevel: () => void;
  onReplay: () => void;
  onLevelSelect: () => void;
  onLeaderboard: () => void;
  onHome: () => void;
  hasNextLevel: boolean;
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
  onNextLevel,
  onReplay,
  onLevelSelect,
  onLeaderboard,
  onHome,
  hasNextLevel,
}) => {
  // Calculate stars
  let stars = 1;
  if (stats.crystals >= Math.floor(levelConfig.crystalTarget * 0.6)) stars = 2;
  if (stats.crystals >= levelConfig.crystalTarget && elapsedSeconds <= levelConfig.parTime * 1.3) stars = 3;

  useEffect(() => {
    // Confetti celebration burst
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#facc15', '#a855f7', '#34d399'],
      });
    } catch {
      // safe fallback
    }
  }, []);

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/85 backdrop-blur-none flex items-center justify-center p-4 select-none pointer-events-auto">
      <div className="w-full max-w-sm rounded-3xl border border-cyan-500/60 bg-slate-900/95 p-6 shadow-2xl flex flex-col items-center text-center">
        {/* Victory Badge */}
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 p-1 shadow-lg shadow-amber-500/40 flex items-center justify-center text-slate-950 mb-3">
          <Award className="w-8 h-8" />
        </div>

        <span className="text-xs font-cyber text-cyan-400 font-bold uppercase tracking-widest mb-1">
          Rift Conquered
        </span>
        <h2 className="font-game font-extrabold text-3xl text-white mb-1">
          VICTORY!
        </h2>
        <p className="text-xs text-slate-400 mb-2 font-cyber">
          {levelConfig.name}
        </p>

        {(isNewHighScore || isNewBestDistance) && (
          <div className="mb-3 text-[11px] font-cyber font-bold uppercase tracking-wider text-amber-300">
            ★ {isNewHighScore ? 'New All-Time High Score!' : 'New Best Distance!'} ★
          </div>
        )}

        {/* Star Rating Animation */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-9 h-9 transition-all duration-300 ${
                s <= stars
                  ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-[0_0_10px_rgba(250,204,21,0.6)]'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Stats Grid */}
        <div className="w-full grid grid-cols-2 gap-2 mb-5 text-xs font-cyber">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-left">
            <span className="text-slate-400 block text-[10px]">TIME ELAPSED</span>
            <span className="text-base font-game font-bold text-white tabular-nums">{elapsedSeconds}s</span>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-left">
            <span className="text-slate-400 block text-[10px]">TOTAL SCORE</span>
            <span className="text-base font-game font-bold text-amber-400 tabular-nums">{stats.score}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="text-slate-200 tabular-nums">
              +{doubleCoinsClaimed ? stats.coins * 2 : stats.coins} Coins
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
            <Gem className="w-4 h-4 text-cyan-400" />
            <span className="text-slate-200 tabular-nums">+{stats.crystals} Crystals</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 w-full">
          {canDoubleCoins && !doubleCoinsClaimed && stats.coins > 0 && (
            <button
              onClick={onDoubleCoins}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition shadow-lg shadow-amber-500/25"
            >
              <Coins className="w-4 h-4" />
              2x Coin Bonus (+{stats.coins} Coins)
            </button>
          )}

          {hasNextLevel ? (
            <button
              onClick={onNextLevel}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Next Sky Realm
            </button>
          ) : (
            <div className="py-2.5 px-3 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-300 text-xs font-cyber font-bold">
              ★ Campaign Mastered! Guardian Defeated! ★
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 w-full">
            <button
              onClick={onReplay}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>

            <button
              onClick={onLevelSelect}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Levels
            </button>

            <button
              onClick={onLeaderboard}
              className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 transition"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              Ranks
            </button>
          </div>

          <button
            onClick={onHome}
            className="w-full py-2 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 text-slate-400 font-cyber text-xs uppercase tracking-wider transition"
          >
            Return to Menu
          </button>
        </div>
      </div>
    </div>
  );
};
