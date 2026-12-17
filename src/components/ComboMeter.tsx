/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';

interface ComboMeterProps {
  comboCount: number;
  comboMultiplier: number;
  comboTimer: number;
  comboMaxTime: number;
}

const SPARK_CLASSES = [
  'combo-spark-0 bg-cyan-300 shadow-[0_0_8px_#22d3ee]',
  'combo-spark-1 bg-amber-300 shadow-[0_0_8px_#fcd34d]',
  'combo-spark-2 bg-fuchsia-400 shadow-[0_0_8px_#e879f9]',
  'combo-spark-3 bg-cyan-300 shadow-[0_0_8px_#22d3ee]',
  'combo-spark-4 bg-rose-400 shadow-[0_0_8px_#fb7185]',
  'combo-spark-5 bg-amber-300 shadow-[0_0_8px_#fcd34d]',
  'combo-spark-6 bg-white shadow-[0_0_10px_#ffffff]',
  'combo-spark-7 bg-cyan-400 shadow-[0_0_8px_#22d3ee]',
  'combo-spark-8 bg-fuchsia-300 shadow-[0_0_8px_#f0abfc]',
  'combo-spark-9 bg-yellow-300 shadow-[0_0_8px_#fde047]',
];

export const ComboMeter: React.FC<ComboMeterProps> = ({
  comboCount,
  comboMultiplier,
  comboTimer,
  comboMaxTime,
}) => {
  const prevComboRef = useRef(0);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    const prev = prevComboRef.current;
    prevComboRef.current = comboCount;
    if (comboCount >= 10 && comboCount > prev) {
      setBurstKey((k) => k + 1);
    } else if (comboCount < 10 && burstKey !== 0) {
      setBurstKey(0);
    }
  }, [comboCount, burstKey]);

  if (comboCount <= 0 || comboTimer <= 0) {
    return null;
  }

  const timeFraction = comboMaxTime > 0 ? Math.max(0, Math.min(1, comboTimer / comboMaxTime)) : 0;
  const timePercent = Math.round(timeFraction * 100);
  const isUrgent = timeFraction < 0.3;

  const isHighCombo = comboCount >= 10;
  const isSurge15 = comboCount >= 15;
  const isHyperCombo = comboCount >= 25;
  const isOmegaCombo = comboCount >= 50;

  const tierStyles =
    comboMultiplier >= 4.0
      ? {
          border: 'border-rose-400/95',
          badgeBg: 'from-rose-500 via-fuchsia-500 to-amber-400 text-white',
          barBg: 'from-rose-500 via-fuchsia-400 to-amber-300',
          accentText: 'text-rose-300',
          glow: 'shadow-[0_0_24px_rgba(244,63,94,0.55)]',
          ringColor: 'border-amber-300/80',
        }
      : comboMultiplier >= 2.5
      ? {
          border: 'border-amber-400/95',
          badgeBg: 'from-amber-400 via-orange-400 to-rose-500 text-slate-950',
          barBg: 'from-amber-400 via-yellow-300 to-orange-400',
          accentText: 'text-amber-300',
          glow: 'shadow-[0_0_20px_rgba(251,191,36,0.5)]',
          ringColor: 'border-amber-300/80',
        }
      : comboMultiplier >= 1.5
      ? {
          border: 'border-emerald-400/85',
          badgeBg: 'from-emerald-400 to-cyan-400 text-slate-950',
          barBg: 'from-emerald-400 to-cyan-300',
          accentText: 'text-emerald-300',
          glow: 'shadow-[0_0_18px_rgba(52,211,153,0.4)]',
          ringColor: 'border-cyan-300/80',
        }
      : {
          border: 'border-cyan-400/75',
          badgeBg: 'from-cyan-400 to-sky-500 text-slate-950',
          barBg: 'from-cyan-400 to-sky-300',
          accentText: 'text-cyan-300',
          glow: 'shadow-[0_0_14px_rgba(56,189,248,0.35)]',
          ringColor: 'border-cyan-300/75',
        };

  return (
    <div className="relative pointer-events-none">
      {/* Particle Burst Sparks & Neon Shockwave Ring when Combo > 10x (intensifies at 15x+) */}
      {isHighCombo && burstKey > 0 && (
        <div key={burstKey} className="pointer-events-none absolute inset-0 overflow-visible">
          <div
            className={`animate-combo-ring absolute -inset-1 rounded-2xl border-2 ${
              isSurge15 ? 'border-fuchsia-300/90' : tierStyles.ringColor
            }`}
          />
          <div className="absolute right-4 top-3">
            {SPARK_CLASSES.slice(
              0,
              isOmegaCombo ? 10 : isHyperCombo ? 9 : isSurge15 ? 8 : 6
            ).map((sparkCls, i) => (
              <span
                key={i}
                className={`animate-combo-spark absolute w-1.5 h-1.5 rounded-[2px] rotate-45 ${sparkCls}`}
              />
            ))}
          </div>
        </div>
      )}

      <div
        className={`relative pointer-events-none flex flex-col gap-1 bg-slate-950/92 border-2 ${tierStyles.border} rounded-xl sm:rounded-2xl px-2.5 py-1.5 sm:px-3 sm:py-2 w-32 sm:w-44 backdrop-blur-none ${tierStyles.glow} ${
          isHyperCombo
            ? 'animate-combo-neon-hyper ring-1 ring-amber-300/85'
            : isSurge15
            ? 'animate-combo-neon-15x ring-1 ring-fuchsia-300/85'
            : isHighCombo
            ? 'animate-combo-neon ring-1 ring-cyan-300/70'
            : ''
        } transition-colors`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <Flame
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${tierStyles.accentText} ${
                isSurge15 ? 'animate-streak-flame' : isHighCombo ? 'animate-pulse' : ''
              }`}
            />
            <div className="flex flex-col leading-none">
              <span className="font-game font-black text-xs sm:text-sm text-white tabular-nums">
                {comboCount}{' '}
                <span
                  className={`text-[9px] sm:text-[10px] font-cyber ${
                    isSurge15 ? 'text-fuchsia-300' : 'text-slate-300'
                  }`}
                >
                  {isOmegaCombo
                    ? 'OMEGA'
                    : isHyperCombo
                    ? 'HYPER'
                    : isSurge15
                    ? 'SURGE'
                    : isHighCombo
                    ? 'NEON'
                    : 'COMBO'}
                </span>
              </span>
            </div>
          </div>

          <span
            className={`px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg bg-gradient-to-r ${tierStyles.badgeBg} font-game font-black text-[10px] sm:text-xs tabular-nums shadow whitespace-nowrap ${
              isSurge15
                ? 'animate-combo-multiplier-15x ring-2 ring-amber-200/90'
                : isHighCombo
                ? 'animate-combo-multiplier-neon ring-1 ring-white/80'
                : ''
            }`}
          >
            {comboMultiplier.toFixed(1)}x
          </span>
        </div>

        {/* Decaying Time Bar */}
        <div className="w-full h-1 sm:h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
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
    </div>
  );
};
