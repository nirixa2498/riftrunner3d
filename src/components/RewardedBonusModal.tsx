/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  ShieldPlus,
  Play,
  X,
  Coins,
  Gem,
  Rocket,
  RotateCw,
  Gift,
} from 'lucide-react';
import { admobManager } from '../game/admob';

export type RewardedBonusType =
  | 'revive'
  | 'double_coins'
  | 'free_coins'
  | 'free_crystals'
  | 'headstart'
  | 'extra_spin'
  | 'mystery_crate'
  | 'refresh_daily_quests';

interface RewardedBonusModalProps {
  rewardType: RewardedBonusType;
  coinsToDouble?: number;
  onComplete: () => void;
  onCancel: () => void;
}

const BONUS_DURATION_SECONDS = 3;

export const RewardedBonusModal: React.FC<RewardedBonusModalProps> = ({
  rewardType,
  coinsToDouble = 0,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(BONUS_DURATION_SECONDS);
  const [progress, setProgress] = useState<number>(0);
  const [awaitingNativeAd, setAwaitingNativeAd] = useState<boolean>(false);
  const completedRef = useRef<boolean>(false);

  useEffect(() => {
    completedRef.current = false;
    let fallbackTimer: number | undefined;

    const startWebFallbackTimer = () => {
      if (fallbackTimer !== undefined) return;
      setAwaitingNativeAd(false);
      const start = performance.now();
      const totalMs = BONUS_DURATION_SECONDS * 1000;

      fallbackTimer = window.setInterval(() => {
        const elapsed = performance.now() - start;
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        const remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
        setProgress(pct);
        setSecondsLeft(remaining);

        if (elapsed >= totalMs && fallbackTimer !== undefined) {
          window.clearInterval(fallbackTimer);
          fallbackTimer = undefined;
        }
      }, 50);
    };

    const unsubscribe = admobManager.subscribe((evt) => {
      if (completedRef.current) return;
      if (evt.type === 'rewarded_earned') {
        completedRef.current = true;
        setProgress(100);
        setSecondsLeft(0);
        setAwaitingNativeAd(false);
        onComplete();
      } else if (evt.type === 'rewarded_failed') {
        // Offline or no-fill: switch seamlessly to Sponsor Fallback timer so user isn't blocked
        startWebFallbackTimer();
      } else if (evt.type === 'rewarded_closed') {
        if (!completedRef.current) {
          onCancel();
        }
      }
    });

    const nativeTriggered = admobManager.showRewardedAd(rewardType);
    if (nativeTriggered) {
      setAwaitingNativeAd(true);
    } else {
      startWebFallbackTimer();
    }

    return () => {
      unsubscribe();
      if (fallbackTimer !== undefined) {
        window.clearInterval(fallbackTimer);
      }
    };
  }, [onCancel, onComplete, rewardType]);

  const isReady = !awaitingNativeAd && secondsLeft === 0 && progress >= 100;

  const meta = (() => {
    switch (rewardType) {
      case 'revive':
        return {
          title: 'Second Chance Revive',
          desc: 'Re-enter the sky bridge with 60% HP, 3s Invulnerability, and an Energy Shield.',
          cta: 'Revive & Continue',
          accentClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300',
          icon: <ShieldPlus className="w-8 h-8" />,
        };
      case 'double_coins':
        return {
          title: '2x Coin Bonus',
          desc: `Double your run earnings for +${coinsToDouble} bonus Sky Coins.`,
          cta: `Claim +${coinsToDouble} Coins`,
          accentClass: 'bg-amber-500/20 border-amber-400/60 text-amber-300',
          icon: <Coins className="w-8 h-8" />,
        };
      case 'free_coins':
        return {
          title: 'Free +120 Sky Coins',
          desc: 'Claim an instant Sponsor Treasury Drop of 120 Sky Coins for upgrades.',
          cta: 'Claim +120 Coins',
          accentClass: 'bg-amber-500/20 border-amber-400/60 text-amber-300',
          icon: <Coins className="w-8 h-8" />,
        };
      case 'free_crystals':
        return {
          title: 'Free +15 Rift Crystals',
          desc: 'Claim an instant Rift Crystal Cache to unlock legendary armor and blades.',
          cta: 'Claim +15 Crystals',
          accentClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300',
          icon: <Gem className="w-8 h-8" />,
        };
      case 'headstart':
        return {
          title: 'Turbo Headstart Boost',
          desc: 'Launch your run with an active Energy Shield, 12s Coin Magnet, and 2x Score Boost.',
          cta: 'Launch With Boost',
          accentClass: 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-300',
          icon: <Rocket className="w-8 h-8" />,
        };
      case 'extra_spin':
        return {
          title: 'Bonus Lucky Spin',
          desc: 'Unlock +1 extra spin on the Lucky Sky Wheel for up to +300 Coins or +50 Crystals.',
          cta: 'Claim +1 Lucky Spin',
          accentClass: 'bg-purple-500/20 border-purple-400/60 text-purple-300',
          icon: <RotateCw className="w-8 h-8" />,
        };
      case 'mystery_crate':
        return {
          title: 'Sky Mystery Crate',
          desc: 'Sponsor Jackpot Drop: +250 Coins, +25 Rift Crystals, and +1 Bonus Lucky Spin!',
          cta: 'Open Mystery Crate',
          accentClass: 'bg-gradient-to-br from-amber-500/25 to-purple-500/25 border-amber-400/70 text-amber-300',
          icon: <Gift className="w-8 h-8" />,
        };
      case 'refresh_daily_quests':
        return {
          title: 'Instant Daily Quest Refresh',
          desc: 'Swap all incomplete daily quests immediately for a brand-new set of missions.',
          cta: 'Refresh Daily Quests',
          accentClass: 'bg-cyan-500/20 border-cyan-400/70 text-cyan-300',
          icon: <RotateCw className="w-8 h-8" />,
        };
    }
  })();

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-none flex items-center justify-center p-3 sm:p-4 select-none pointer-events-auto">
      <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto rounded-2xl border border-amber-500/60 bg-slate-900 p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center relative">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel Bonus"
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="text-[11px] font-cyber font-bold uppercase tracking-widest text-amber-300 mb-2">
          Ad · Rewarded Sponsor Drop
        </span>

        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 border shadow-lg ${meta.accentClass}`}
        >
          {meta.icon}
        </div>

        <h3 className="font-game font-extrabold text-xl sm:text-2xl text-white mb-1">{meta.title}</h3>
        <p className="text-xs text-slate-300 font-cyber mb-4">{meta.desc}</p>

        {/* Progress Bar */}
        <div className="w-full mb-5">
          <div className="flex items-center justify-between text-[11px] font-cyber font-bold text-slate-300 mb-1.5">
            <span>
              {awaitingNativeAd
                ? 'Loading Video Ad...'
                : isReady
                ? 'Reward Unlocked!'
                : 'Sponsor Boost Playing...'}
            </span>
            <span className="tabular-nums text-amber-300">
              {awaitingNativeAd ? 'AD' : isReady ? 'READY' : `${secondsLeft}s`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
            <div
              style={{ width: `${awaitingNativeAd ? 55 : progress}%` }}
              className={`h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-75 rounded-full ${
                awaitingNativeAd ? 'animate-pulse' : ''
              }`}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onComplete}
          disabled={!isReady}
          className={`w-full py-3.5 rounded-2xl font-game font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition ${
            isReady
              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 hover:brightness-110 active:scale-95 shadow-lg shadow-emerald-500/30'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
          }`}
        >
          {isReady ? (
            <>
              <Play className="w-4 h-4 fill-slate-950" />
              {meta.cta}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {awaitingNativeAd ? 'Waiting for Ad Reward...' : `Unlocking in ${secondsLeft}s...`}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
