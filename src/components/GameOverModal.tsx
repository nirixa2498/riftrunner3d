/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { RotateCcw, Home, ShoppingBag, AlertOctagon, Sparkles, Gem, ShieldPlus, Coins, Crown, Swords, Zap } from 'lucide-react';
import { PlayerStats, LevelConfig } from '../types/game';
import { NativeAdPayload } from '../game/admob';
import { NativeAdCard } from './NativeAdCard';
import type { RunMasteryGainSummary } from './VictoryModal';

interface GameOverModalProps {
  stats: PlayerStats;
  levelConfig: LevelConfig;
  canRevive: boolean;
  canDoubleCoins: boolean;
  doubleCoinsClaimed: boolean;
  isNewHighScore?: boolean;
  isNewBestDistance?: boolean;
  onReviveWithBonus: () => void;
  onDoubleCoins: () => void;
  onTripleMegaBonus?: () => void;
  onRetry: () => void;
  onHome: () => void;
  onShop: () => void;
  onLeaderboard: () => void;
  masteryGain?: RunMasteryGainSummary | null;
  onWatchFreeCrystals?: () => void;
  onNativeFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  levelConfig,
  canRevive,
  canDoubleCoins,
  doubleCoinsClaimed,
  isNewHighScore = false,
  isNewBestDistance = false,
  onReviveWithBonus,
  onDoubleCoins,
  onTripleMegaBonus,
  onRetry,
  onHome,
  onShop,
  onLeaderboard,
  masteryGain = null,
  onWatchFreeCrystals,
  onNativeFallbackAction,
}) => {
  return (
    <div className="absolute inset-0 z-40 bg-slate-950/88 backdrop-blur-none flex items-center justify-center p-3 sm:p-4 select-none pointer-events-auto">
      <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border border-rose-500/45 bg-slate-900/95 p-4 sm:p-6 shadow-2xl flex flex-col items-center text-center">
        <div className="w-11 h-11 rounded-full bg-rose-500/20 border border-rose-500/50 flex items-center justify-center text-rose-400 mb-2">
          <AlertOctagon className="w-5 h-5" />
        </div>

        <span className="text-[11px] font-cyber text-rose-400 font-bold uppercase tracking-widest mb-0.5">
          Run Ended
        </span>
        <h2 className="font-game font-extrabold text-2xl sm:text-3xl text-white mb-1">
          Rift Fracture
        </h2>

        <p className="text-xs text-slate-400 mb-3 font-cyber">
          {levelConfig.name}
          {stats.difficultyTier > 0 ? ` · Speed Tier +${stats.difficultyTier}` : ''}
        </p>

        {(isNewHighScore || isNewBestDistance) && (
          <div className="mb-3 text-[11px] font-cyber font-bold uppercase tracking-wider text-amber-300">
            ★ {isNewHighScore && isNewBestDistance
              ? 'New High Score & Best Distance!'
              : isNewHighScore
              ? 'New All-Time High Score!'
              : 'New Best Distance!'} ★
          </div>
        )}

        {/* Run Stats Summary */}
        <div className="w-full grid grid-cols-2 gap-2 mb-4 text-xs font-cyber">
          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-left">
            <span className="text-slate-400 block text-[10px]">DISTANCE</span>
            <span className="text-base font-game font-bold text-white tabular-nums">{stats.distance}m</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-left">
            <span className="text-slate-400 block text-[10px]">FINAL SCORE</span>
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

          {(stats.bossesDefeated || 0) > 0 && (
            <div className="col-span-2 p-2.5 rounded-xl bg-rose-950/35 border border-rose-500/45 flex items-center justify-between">
              <span className="flex items-center gap-2 text-rose-300 font-bold uppercase text-[11px]">
                <Swords className="w-4 h-4 text-rose-400 shrink-0" />
                Guardians Slain
              </span>
              <span className="font-game font-black text-base text-white tabular-nums">
                {stats.bossesDefeated}
              </span>
            </div>
          )}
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

        {/* Buttons */}
        <div className="flex flex-col gap-2 w-full">
          {canRevive && (
            <button
              type="button"
              onClick={onReviveWithBonus}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition shadow-lg shadow-emerald-500/25"
            >
              <ShieldPlus className="w-4 h-4" />
              Second Chance Revive
            </button>
          )}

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

          <button
            type="button"
            onClick={onRetry}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>

          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              onClick={onShop}
              className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              Armory
            </button>

            <button
              type="button"
              onClick={onLeaderboard}
              className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-game font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition"
            >
              <Crown className="w-4 h-4 text-amber-300" />
              Leaderboard
            </button>
          </div>

          <button
            type="button"
            onClick={onHome}
            className="w-full py-2 rounded-xl bg-slate-950/90 border border-slate-800 hover:border-slate-600 text-slate-300 font-cyber font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>

        <NativeAdCard
          placement="game_over_card"
          compact
          onFallbackAction={onNativeFallbackAction}
          className="w-full mt-3"
        />
      </div>
    </div>
  );
};
