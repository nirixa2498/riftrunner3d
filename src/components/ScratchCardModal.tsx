/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Crown,
  Gem,
  PlayCircle,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import {
  DailyScratchCardState,
  ScratchTile,
  calculateScratchLoot,
} from '../game/scratchCard';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface ScratchCardModalProps {
  state: DailyScratchCardState;
  onScratchTile: (index: number) => void;
  onScratchAll: () => void;
  onClaimCard: () => void;
  onStartBonusCard: () => void;
  onWatchAdForCard: () => void;
  onBack: () => void;
}

export const ScratchCardModal: React.FC<ScratchCardModalProps> = ({
  state,
  onScratchTile,
  onScratchAll,
  onClaimCard,
  onStartBonusCard,
  onWatchAdForCard,
  onBack,
}) => {
  const isSwipingRef = useRef(false);
  const revealedCount = useMemo(
    () => state.tiles.filter((t) => t.revealed).length,
    [state.tiles]
  );
  const allRevealed = revealedCount === state.tiles.length;
  const loot = useMemo(() => calculateScratchLoot(state.tiles), [state.tiles]);

  const handleClaimWithConfetti = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced) {
      confetti({
        particleCount: loot.matchedTriple === 'jackpot' ? 110 : 75,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#facc15', '#22d3ee', '#e879f9', '#34d399'],
      });
    }
    onClaimCard();
  };

  const renderTileIcon = (tile: ScratchTile) => {
    if (tile.symbol === 'jackpot') return <Crown className="w-6 h-6 text-amber-300" />;
    if (tile.symbol === 'token') return <Zap className="w-6 h-6 text-rose-300" />;
    if (tile.symbol === 'crystal') return <Gem className="w-6 h-6 text-cyan-300" />;
    if (tile.symbol === 'pass') return <Sparkles className="w-6 h-6 text-fuchsia-300" />;
    return <Coins className="w-6 h-6 text-amber-300" />;
  };

  return (
    <div
      className="cartoon-pro-max absolute inset-0 z-40 bg-slate-950/96 backdrop-blur-none flex flex-col overflow-hidden select-none pointer-events-auto text-white"
      onPointerUp={() => {
        isSwipingRef.current = false;
      }}
      onPointerCancel={() => {
        isSwipingRef.current = false;
      }}
    >
      <NeonAuraOverlay variant="menu" intensity={0.55} />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 py-3 border-b border-amber-400/35 bg-slate-950/95 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-1.5 min-h-[40px] rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-300 text-slate-200 hover:text-white font-game font-bold text-xs uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="text-center min-w-0">
          <div className="text-[10px] font-cyber font-bold uppercase tracking-widest text-amber-300 flex items-center justify-center gap-1.5">
            <Ticket className="w-3.5 h-3.5" />
            <span>Daily Lucky Scratch · {state.dateKey}</span>
          </div>
          <h2 className="font-game font-black text-base sm:text-xl uppercase tracking-wider text-white truncate">
            Sky Vault Scratch Card
          </h2>
        </div>

        <button
          type="button"
          onClick={onWatchAdForCard}
          className="px-3 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap shrink-0"
        >
          <PlayCircle className="w-4 h-4" />
          <span>+1 Free Card</span>
        </button>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-4 flex flex-col items-center justify-start gap-4 max-w-xl w-full mx-auto">
        <div className="w-full flex items-center justify-between text-xs font-cyber text-slate-300 tabular-nums">
          <span>Tap or swipe foil tiles ({revealedCount}/9 revealed)</span>
          <span>Bonus Cards Ready: {state.bonusCardsAvailable}</span>
        </div>

        {/* 3x3 Interactive Scratch Foil Card */}
        <div className="w-full rounded-3xl border border-amber-400/50 bg-slate-900/95 p-4 shadow-2xl space-y-4">
          <div className="grid grid-cols-3 gap-2.5 touch-none">
            {state.tiles.map((tile) => {
              const isMatchHighlight =
                tile.revealed && loot.matchedTriple && tile.symbol === loot.matchedTriple;
              return (
                <button
                  key={tile.index}
                  type="button"
                  onPointerDown={() => {
                    isSwipingRef.current = true;
                    if (!tile.revealed) onScratchTile(tile.index);
                  }}
                  onPointerEnter={() => {
                    if (isSwipingRef.current && !tile.revealed) {
                      onScratchTile(tile.index);
                    }
                  }}
                  onClick={() => {
                    if (!tile.revealed) onScratchTile(tile.index);
                  }}
                  className={`min-h-[88px] sm:min-h-[96px] rounded-2xl border p-2 flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                    tile.revealed
                      ? isMatchHighlight
                        ? 'border-amber-300 bg-amber-950/60 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                        : 'border-cyan-400/50 bg-slate-950/90'
                      : 'border-amber-200/75 bg-gradient-to-br from-amber-400 via-yellow-500 to-orange-500 text-slate-950 hover:brightness-105 active:scale-95 cursor-pointer'
                  }`}
                >
                  {tile.revealed ? (
                    <>
                      {renderTileIcon(tile)}
                      <span className="font-game font-black text-[11px] sm:text-xs text-white leading-tight text-center tabular-nums">
                        {tile.label}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-6 h-6 text-slate-950/80" />
                      <span className="font-game font-black text-[11px] uppercase tracking-wider text-slate-950">
                        Scratch
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Loot Totals */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/85 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-cyber">
              <span className="text-slate-300 font-bold uppercase tracking-wider">
                Card Loot Earned
              </span>
              {loot.matchedTriple && (
                <span className="font-game font-black text-amber-300 uppercase">
                  3x {loot.matchedTriple} Match Bonus!
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2 text-center font-game font-black text-xs sm:text-sm tabular-nums">
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2 text-amber-300">
                +{loot.coins}c
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2 text-cyan-300">
                +{loot.crystals}g
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2 text-fuchsia-300">
                +{loot.passXp} XP
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 py-2 text-rose-300">
                +{loot.tokens} Tok
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            {!allRevealed && (
              <button
                type="button"
                onClick={onScratchAll}
                className="flex-1 py-2.5 px-4 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/55 text-cyan-200 font-game font-black text-xs uppercase tracking-wider active:scale-95 transition whitespace-nowrap"
              >
                Reveal All Tiles
              </button>
            )}

            {!state.claimed ? (
              <button
                type="button"
                disabled={!allRevealed}
                onClick={handleClaimWithConfetti}
                className={`flex-1 py-2.5 px-4 min-h-[44px] rounded-xl font-game font-black text-xs uppercase tracking-wider transition whitespace-nowrap ${
                  allRevealed
                    ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 active:scale-95'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {allRevealed ? 'Claim Instant Loot!' : 'Scratch All 9 Tiles First'}
              </button>
            ) : state.bonusCardsAvailable > 0 ? (
              <button
                type="button"
                onClick={onStartBonusCard}
                className="flex-1 py-2.5 px-4 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider active:scale-95 transition whitespace-nowrap"
              >
                Open Next Bonus Card ({state.bonusCardsAvailable})
              </button>
            ) : (
              <button
                type="button"
                onClick={onWatchAdForCard}
                className="flex-1 py-2.5 px-4 min-h-[44px] rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Claimed · Watch Ad for Another Card</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
