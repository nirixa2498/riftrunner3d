/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Flame } from 'lucide-react';

interface ComboMeterProps {
  comboCount: number;
  comboMultiplier: number;
  comboTimer: number;
  comboMaxTime: number;
}

export const ComboMeter: React.FC<ComboMeterProps> = ({
  comboCount,
  comboMultiplier,
  comboTimer,
  comboMaxTime,
}) => {
  if (comboCount <= 0 || comboTimer <= 0) {
    return null;
  }

  const timeFraction = comboMaxTime > 0 ? Math.max(0, Math.min(1, comboTimer / comboMaxTime)) : 0;
  const timePercent = Math.round(timeFraction * 100);
  const isUrgent = timeFraction < 0.3;

  const tierStyles =
    comboMultiplier >= 4.0
      ? {
          border: 'border-rose-400/80',
          badgeBg: 'from-rose-500 to-fuchsia-500 text-white',
          barBg: 'from-rose-500 via-fuchsia-400 to-amber-300',
          accentText: 'text-rose-300',
          glow: 'shadow-[0_0_20px_rgba(244,63,94,0.45)]',
        }
      : comboMultiplier >= 2.5
      ? {
          border: 'border-amber-400/80',
          badgeBg: 'from-amber-400 to-orange-500 text-slate-950',
          barBg: 'from-amber-400 via-yellow-300 to-orange-400',
          accentText: 'text-amber-300',
          glow: 'shadow-[0_0_18px_rgba(251,191,36,0.4)]',
        }
      : comboMultiplier >= 1.5
      ? {
          border: 'border-emerald-400/75',
          badgeBg: 'from-emerald-400 to-teal-500 text-slate-950',
          barBg: 'from-emerald-400 to-cyan-300',
          accentText: 'text-emerald-300',
          glow: 'shadow-[0_0_16px_rgba(52,211,153,0.35)]',
        }
      : {
          border: 'border-cyan-400/65',
          badgeBg: 'from-cyan-400 to-sky-500 text-slate-950',
          barBg: 'from-cyan-400 to-sky-300',
          accentText: 'text-cyan-300',
          glow: 'shadow-[0_0_14px_rgba(56,189,248,0.3)]',
        };

  return (
    <div
      className={`pointer-events-none flex flex-col gap-1.5 bg-slate-950/90 border ${tierStyles.border} rounded-2xl px-3 py-2 w-40 sm:w-48 backdrop-blur-none ${tierStyles.glow} transition-colors`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Flame className={`w-4 h-4 ${tierStyles.accentText}`} />
          <div className="flex flex-col leading-none">
            <span className="font-game font-black text-sm text-white tabular-nums">
              {comboCount} <span className="text-[10px] font-cyber text-slate-300">COMBO</span>
            </span>
          </div>
        </div>

        <span
          className={`px-2 py-0.5 rounded-lg bg-gradient-to-r ${tierStyles.badgeBg} font-game font-black text-xs tabular-nums shadow`}
        >
          {comboMultiplier.toFixed(1)}x
        </span>
      </div>

      {/* Decaying Time Bar */}
      <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
        <div
          style={{ width: `${timePercent}%` }}
          className={`h-full rounded-full transition-[width] duration-75 ${
            isUrgent
              ? 'bg-gradient-to-r from-rose-500 to-amber-400'
              : `bg-gradient-to-r ${tierStyles.barBg}`
          }`}
        />
      </div>
    </div>
  );
};
