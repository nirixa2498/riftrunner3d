/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Coins, Crown, Gem, PlayCircle, Sparkles, X, Zap } from 'lucide-react';

export interface JackpotPrize {
  id: string;
  label: string;
  subLabel: string;
  color: string;
  coins: number;
  crystals: number;
  tokens: number;
  spins: number;
  passXp: number;
  isMythic?: boolean;
}

export const BOSS_JACKPOT_PRIZES: JackpotPrize[] = [
  {
    id: 'jp_coins_400',
    label: '+400',
    subLabel: 'Coins',
    color: '#0284c7',
    coins: 400,
    crystals: 0,
    tokens: 0,
    spins: 0,
    passXp: 0,
  },
  {
    id: 'jp_crystals_60',
    label: '+60',
    subLabel: 'Crystals',
    color: '#7c3aed',
    coins: 0,
    crystals: 60,
    tokens: 0,
    spins: 0,
    passXp: 0,
  },
  {
    id: 'jp_tokens_2',
    label: '+2x',
    subLabel: 'Tokens',
    color: '#059669',
    coins: 150,
    crystals: 0,
    tokens: 2,
    spins: 0,
    passXp: 0,
  },
  {
    id: 'jp_mythic',
    label: 'JACKPOT',
    subLabel: '1.5Kc+120g',
    color: '#e11d48',
    coins: 1500,
    crystals: 120,
    tokens: 1,
    spins: 1,
    passXp: 150,
    isMythic: true,
  },
  {
    id: 'jp_pass_xp',
    label: '+250',
    subLabel: 'Pass XP',
    color: '#d97706',
    coins: 200,
    crystals: 0,
    tokens: 0,
    spins: 0,
    passXp: 250,
  },
  {
    id: 'jp_spin_2',
    label: '+2',
    subLabel: 'Spins',
    color: '#9333ea',
    coins: 0,
    crystals: 20,
    tokens: 0,
    spins: 2,
    passXp: 0,
  },
  {
    id: 'jp_coins_1000',
    label: '+1000',
    subLabel: 'Coins',
    color: '#0ea5e9',
    coins: 1000,
    crystals: 0,
    tokens: 0,
    spins: 0,
    passXp: 0,
  },
  {
    id: 'jp_crystals_100',
    label: '+100',
    subLabel: 'Crystals',
    color: '#ec4899',
    coins: 0,
    crystals: 100,
    tokens: 0,
    spins: 0,
    passXp: 0,
  },
];

interface BossJackpotWheelModalProps {
  bossTitle: string;
  doubled: boolean;
  onPrizeWon: (prize: JackpotPrize) => void;
  onWatchAdDoubleUp: (prize: JackpotPrize) => void;
  onClose: () => void;
}

export const BossJackpotWheelModal: React.FC<BossJackpotWheelModalProps> = ({
  bossTitle,
  doubled,
  onPrizeWon,
  onWatchAdDoubleUp,
  onClose,
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [wonPrize, setWonPrize] = useState<JackpotPrize | null>(null);

  const sliceAngle = 360 / BOSS_JACKPOT_PRIZES.length;
  const wheelGradient = useMemo(() => {
    const stops = BOSS_JACKPOT_PRIZES.map(
      (p, i) => `${p.color} ${i * sliceAngle}deg ${(i + 1) * sliceAngle}deg`
    );
    return `conic-gradient(${stops.join(', ')})`;
  }, [sliceAngle]);

  const handleSpin = () => {
    if (spinning || wonPrize) return;
    setSpinning(true);
    const chosenIdx = Math.floor(Math.random() * BOSS_JACKPOT_PRIZES.length);
    const chosen = BOSS_JACKPOT_PRIZES[chosenIdx];
    const targetSliceCenter = chosenIdx * sliceAngle + sliceAngle / 2;
    const extraTurns = 360 * 6;
    const nextRot = rotation + extraTurns + (360 - targetSliceCenter);
    setRotation(nextRot);

    window.setTimeout(() => {
      setSpinning(false);
      setWonPrize(chosen);
      onPrizeWon(chosen);
      if (
        typeof window !== 'undefined' &&
        !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        confetti({
          particleCount: chosen.isMythic ? 140 : 85,
          spread: chosen.isMythic ? 100 : 75,
          origin: { y: 0.58 },
          colors: ['#fde047', '#fb7185', '#22d3ee', '#e879f9', '#34d399'],
        });
      }
    }, 3400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 select-none">
      <div className="relative w-full max-w-md rounded-3xl border-2 border-amber-300/85 bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 p-5 shadow-[0_0_55px_rgba(251,191,36,0.35)] text-center space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Jackpot Wheel"
          className="absolute top-3 right-3 p-2 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 hover:text-white active:scale-95 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/70 text-[10px] font-cyber font-black uppercase tracking-widest text-amber-200 mb-1">
            <Crown className="w-3.5 h-3.5" />
            Boss Victory Jackpot
          </div>
          <h2 className="font-game font-black text-2xl uppercase tracking-wider bg-gradient-to-r from-amber-200 via-rose-300 to-cyan-200 bg-clip-text text-transparent">
            {bossTitle}
          </h2>
          <p className="text-xs font-cyber text-slate-300">
            Spin the Titan Prize Wheel — then double your drop with 1 quick video!
          </p>
        </div>

        {/* Wheel Assembly */}
        <div className="relative mx-auto w-60 h-60 sm:w-64 sm:h-64 flex items-center justify-center">
          {/* Top Pointer */}
          <div
            aria-hidden="true"
            className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-[0_2px_8px_rgba(251,191,36,0.9)]"
          />

          <div
            className="relative w-full h-full rounded-full border-4 border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.45)] overflow-hidden"
            style={{
              background: wheelGradient,
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.4s cubic-bezier(0.16, 0.85, 0.22, 1)' : 'none',
            }}
          >
            {BOSS_JACKPOT_PRIZES.map((p, i) => {
              const angle = i * sliceAngle + sliceAngle / 2;
              return (
                <div
                  key={p.id}
                  className="absolute inset-0 flex items-start justify-center pt-5"
                  style={{ transform: `rotate(${angle}deg)` }}
                >
                  <div className="text-center leading-tight drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    <div className="font-game font-black text-[11px] text-white uppercase">
                      {p.label}
                    </div>
                    <div className="font-cyber font-bold text-[9px] text-amber-100">
                      {p.subLabel}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={spinning || Boolean(wonPrize)}
            onClick={handleSpin}
            className="absolute z-10 w-16 h-16 rounded-full bg-slate-950 border-2 border-amber-300 flex items-center justify-center font-game font-black text-xs uppercase text-amber-200 shadow-xl hover:scale-105 active:scale-95 transition disabled:opacity-75"
          >
            {spinning ? '...' : wonPrize ? 'DONE' : 'SPIN'}
          </button>
        </div>

        {/* Result & 2x Ad Double-Up CTA */}
        {!wonPrize ? (
          <button
            type="button"
            disabled={spinning}
            onClick={handleSpin}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 text-slate-950 font-game font-black text-sm uppercase tracking-wider shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:brightness-110 active:scale-95 transition disabled:opacity-60"
          >
            {spinning ? 'Spinning Jackpot Wheel...' : 'Spin Free Boss Jackpot'}
          </button>
        ) : (
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-slate-900/95 border border-emerald-400/75 p-3 space-y-1">
              <div className="text-[10px] font-cyber font-black uppercase tracking-widest text-emerald-300">
                {doubled ? '2x Doubled Reward Claimed!' : 'Jackpot Prize Unlocked!'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-game font-black text-white tabular-nums">
                {wonPrize.coins > 0 && (
                  <span className="flex items-center gap-1 text-amber-300">
                    <Coins className="w-4 h-4" />+{wonPrize.coins * (doubled ? 2 : 1)}
                  </span>
                )}
                {wonPrize.crystals > 0 && (
                  <span className="flex items-center gap-1 text-cyan-300">
                    <Gem className="w-4 h-4" />+{wonPrize.crystals * (doubled ? 2 : 1)}
                  </span>
                )}
                {wonPrize.tokens > 0 && (
                  <span className="flex items-center gap-1 text-emerald-300">
                    <Zap className="w-4 h-4" />+{wonPrize.tokens * (doubled ? 2 : 1)}x
                  </span>
                )}
                {wonPrize.spins > 0 && (
                  <span className="flex items-center gap-1 text-fuchsia-300">
                    <Sparkles className="w-4 h-4" />+{wonPrize.spins * (doubled ? 2 : 1)} Spin
                  </span>
                )}
                {wonPrize.passXp > 0 && (
                  <span className="text-amber-200">
                    +{wonPrize.passXp * (doubled ? 2 : 1)} Pass XP
                  </span>
                )}
              </div>
            </div>

            {!doubled && (
              <button
                type="button"
                onClick={() => onWatchAdDoubleUp(wonPrize)}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-amber-300 text-slate-950 font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(52,211,153,0.45)] hover:brightness-110 active:scale-95 transition"
              >
                <PlayCircle className="w-5 h-5" />
                <span>Watch Ad · Double It (2x)!</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-game font-bold text-xs uppercase tracking-wider active:scale-95 transition"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
