/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ArrowLeft, Coins, Gem, Gift, Play, RotateCw, Sparkles } from 'lucide-react';

export interface SpinReward {
  id: string;
  label: string;
  type: 'coins' | 'crystals';
  amount: number;
  color: string;
}

export const SPIN_REWARDS: SpinReward[] = [
  { id: 'c50', label: '+50 Coins', type: 'coins', amount: 50, color: '#f59e0b' },
  { id: 'g10', label: '+10 Crystals', type: 'crystals', amount: 10, color: '#06b6d4' },
  { id: 'c150', label: '+150 Coins', type: 'coins', amount: 150, color: '#eab308' },
  { id: 'g25', label: '+25 Crystals', type: 'crystals', amount: 25, color: '#8b5cf6' },
  { id: 'c300', label: '+300 Coins', type: 'coins', amount: 300, color: '#f97316' },
  { id: 'g50', label: '+50 Crystals', type: 'crystals', amount: 50, color: '#10b981' },
];

interface LuckySpinModalProps {
  freeSpinAvailable: boolean;
  bonusSpinsAvailable: number;
  onSpinWin: (reward: SpinReward, usedFreeSpin: boolean) => void;
  onWatchAdForSpin: () => void;
  onBack: () => void;
}

export const LuckySpinModal: React.FC<LuckySpinModalProps> = ({
  freeSpinAvailable,
  bonusSpinsAvailable,
  onSpinWin,
  onWatchAdForSpin,
  onBack,
}) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastReward, setLastReward] = useState<SpinReward | null>(null);

  const canSpin = freeSpinAvailable || bonusSpinsAvailable > 0;

  const handleSpin = () => {
    if (!canSpin || isSpinning) return;

    const usedFreeSpin = freeSpinAvailable;
    const winIndex = Math.floor(Math.random() * SPIN_REWARDS.length);
    const chosen = SPIN_REWARDS[winIndex];
    const sliceAngle = 360 / SPIN_REWARDS.length;
    // Pointer is at top (0 deg); align selected slice center to top
    const targetSliceAngle = 360 - (winIndex * sliceAngle + sliceAngle / 2);
    const extraSpins = 5 * 360;
    const nextDeg = rotationDeg - (rotationDeg % 360) + extraSpins + targetSliceAngle;

    setIsSpinning(true);
    setLastReward(null);
    setRotationDeg(nextDeg);

    window.setTimeout(() => {
      setIsSpinning(false);
      setLastReward(chosen);
      onSpinWin(chosen, usedFreeSpin);
    }, 3100);
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-none flex flex-col p-4 sm:p-8 overflow-y-auto select-none pointer-events-auto">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 max-w-3xl mx-auto w-full">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-400 text-sm font-cyber transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h2 className="font-game font-extrabold text-xl sm:text-3xl tracking-wider uppercase text-amber-300 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-amber-400" />
          Lucky Sky Wheel
        </h2>

        <div className="text-xs font-cyber text-cyan-300 font-bold tabular-nums">
          {freeSpinAvailable ? '1 Free Spin' : `${bonusSpinsAvailable} Bonus`}
        </div>
      </div>

      <div className="max-w-xl mx-auto w-full py-6 flex flex-col items-center text-center gap-5">
        <p className="text-xs sm:text-sm text-slate-300 font-cyber">
          Spin once daily for free or unlock extra spins with Sponsor Boost Ads to win up to 300 Coins or 50 Rift Crystals!
        </p>

        {/* Wheel + Top Pointer */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* Top Pointer Triangle */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-amber-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" />

          {/* Rotating Conic Gradient Wheel */}
          <div
            style={{
              transform: `rotate(${rotationDeg}deg)`,
              transition: isSpinning ? 'transform 3s cubic-bezier(0.12, 0.8, 0.2, 1)' : 'none',
              background: `conic-gradient(${SPIN_REWARDS.map((r, i) => {
                const start = (i * 100) / SPIN_REWARDS.length;
                const end = ((i + 1) * 100) / SPIN_REWARDS.length;
                return `${r.color} ${start}% ${end}%`;
              }).join(', ')})`,
            }}
            className="w-full h-full rounded-full border-4 border-amber-300 shadow-[0_0_35px_rgba(245,158,11,0.35)] relative overflow-hidden"
          >
            {SPIN_REWARDS.map((reward, idx) => {
              const angle = idx * (360 / SPIN_REWARDS.length) + 30;
              return (
                <div
                  key={reward.id}
                  style={{
                    transform: `rotate(${angle}deg) translateY(-82px)`,
                  }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <span className="font-game font-black text-[11px] sm:text-xs text-slate-950 bg-white/85 px-2 py-0.5 rounded-md shadow">
                    {reward.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Center Hub */}
          <div className="absolute w-14 h-14 rounded-full bg-slate-950 border-4 border-amber-300 flex items-center justify-center shadow-xl z-10">
            <Gift className="w-6 h-6 text-amber-300" />
          </div>
        </div>

        {/* Win Result Banner */}
        {lastReward && (
          <div className="px-5 py-2.5 rounded-2xl bg-emerald-950/90 border border-emerald-400/70 text-emerald-200 font-game font-bold text-base flex items-center gap-2 shadow-lg">
            {lastReward.type === 'coins' ? (
              <Coins className="w-5 h-5 text-amber-400" />
            ) : (
              <Gem className="w-5 h-5 text-cyan-300" />
            )}
            <span>Won {lastReward.label}! Added to your Armory balance.</span>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
          <button
            onClick={handleSpin}
            disabled={!canSpin || isSpinning}
            className={`flex-1 w-full py-3.5 rounded-2xl font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition ${
              canSpin && !isSpinning
                ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 text-slate-950 hover:brightness-110 active:scale-95 shadow-lg shadow-amber-500/30'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
            {isSpinning
              ? 'Spinning...'
              : freeSpinAvailable
              ? 'Spin Free Now'
              : bonusSpinsAvailable > 0
              ? `Spin Bonus (${bonusSpinsAvailable})`
              : 'No Spins Left'}
          </button>

          <button
            onClick={onWatchAdForSpin}
            disabled={isSpinning}
            className="flex-1 w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition shadow-lg shadow-purple-500/25"
          >
            <Play className="w-4 h-4 fill-white" />
            Watch Ad (+1 Spin)
          </button>
        </div>
      </div>
    </div>
  );
};
