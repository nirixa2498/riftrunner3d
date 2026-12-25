/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  Zap,
  Crown,
  FastForward,
} from 'lucide-react';
import { admobManager } from '../game/admob';

export type RewardedBonusType =
  | 'revive'
  | 'double_coins'
  | 'free_coins'
  | 'free_crystals'
  | 'headstart'
  | 'extra_spin'
  | 'spin_double_boost'
  | 'multiplier_token_bundle'
  | 'triple_mega_bonus'
  | 'mystery_crate'
  | 'refresh_daily_quests'
  | 'battle_pass_xp'
  | 'jackpot_double_up'
  | 'treasure_hint'
  | 'scratch_card_bonus'
  | 'ad_ladder_step'
  | 'free_pet_egg'
  | 'starter_boost_ad'
  | 'ad_skip_bundle';

interface RewardedBonusModalProps {
  rewardType: RewardedBonusType;
  coinsToDouble?: number;
  adSkipTickets?: number;
  onUseAdSkipTicket?: () => void;
  onComplete: () => void;
  onCancel: () => void;
}

const BONUS_DURATION_SECONDS = 3;
const NATIVE_AD_STALL_TIMEOUT_MS = 6500;
const MANUAL_FALLBACK_SHOW_MS = 3500;

export const RewardedBonusModal: React.FC<RewardedBonusModalProps> = ({
  rewardType,
  coinsToDouble = 0,
  adSkipTickets = 0,
  onUseAdSkipTicket,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(BONUS_DURATION_SECONDS);
  const [progress, setProgress] = useState<number>(0);
  const [awaitingNativeAd, setAwaitingNativeAd] = useState<boolean>(false);
  const [showManualFallbackBtn, setShowManualFallbackBtn] = useState<boolean>(false);
  const completedRef = useRef<boolean>(false);
  const fallbackTimerRef = useRef<number | undefined>(undefined);
  const watchdogTimerRef = useRef<number | undefined>(undefined);
  const manualBtnTimerRef = useRef<number | undefined>(undefined);

  // Keep latest parent callbacks in refs so FPS/state updates in App never reset active ad playback!
  const onCompleteRef = useRef(onComplete);
  const onCancelRef = useRef(onCancel);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  const startWebFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== undefined) return;
    if (watchdogTimerRef.current !== undefined) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = undefined;
    }
    if (manualBtnTimerRef.current !== undefined) {
      window.clearTimeout(manualBtnTimerRef.current);
      manualBtnTimerRef.current = undefined;
    }
    setShowManualFallbackBtn(false);
    setAwaitingNativeAd(false);
    setSecondsLeft(BONUS_DURATION_SECONDS);
    setProgress(0);

    const start = performance.now();
    const totalMs = BONUS_DURATION_SECONDS * 1000;

    fallbackTimerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      const remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      setProgress(pct);
      setSecondsLeft(remaining);

      if (elapsed >= totalMs && fallbackTimerRef.current !== undefined) {
        window.clearInterval(fallbackTimerRef.current);
        fallbackTimerRef.current = undefined;
      }
    }, 50);
  }, []);

  useEffect(() => {
    completedRef.current = false;
    setShowManualFallbackBtn(false);

    const unsubscribe = admobManager.subscribe((evt) => {
      if (completedRef.current) return;
      if (evt.type === 'rewarded_earned') {
        completedRef.current = true;
        if (watchdogTimerRef.current !== undefined) {
          window.clearTimeout(watchdogTimerRef.current);
          watchdogTimerRef.current = undefined;
        }
        if (manualBtnTimerRef.current !== undefined) {
          window.clearTimeout(manualBtnTimerRef.current);
          manualBtnTimerRef.current = undefined;
        }
        setProgress(100);
        setSecondsLeft(0);
        setAwaitingNativeAd(false);
        onCompleteRef.current();
      } else if (evt.type === 'rewarded_failed') {
        // Offline or no-fill: switch seamlessly to Sponsor Fallback timer so user isn't blocked
        startWebFallbackTimer();
      } else if (evt.type === 'rewarded_closed') {
        if (!completedRef.current) {
          onCancelRef.current();
        }
      }
    });

    const nativeTriggered = admobManager.showRewardedAd(rewardType);
    if (nativeTriggered) {
      setAwaitingNativeAd(true);
      manualBtnTimerRef.current = window.setTimeout(() => {
        if (!completedRef.current) {
          setShowManualFallbackBtn(true);
        }
      }, MANUAL_FALLBACK_SHOW_MS);

      watchdogTimerRef.current = window.setTimeout(() => {
        if (!completedRef.current) {
          // Native ad activity failed to return or stalled; recover smoothly
          startWebFallbackTimer();
        }
      }, NATIVE_AD_STALL_TIMEOUT_MS);
    } else {
      startWebFallbackTimer();
    }

    return () => {
      unsubscribe();
      if (fallbackTimerRef.current !== undefined) {
        window.clearInterval(fallbackTimerRef.current);
        fallbackTimerRef.current = undefined;
      }
      if (watchdogTimerRef.current !== undefined) {
        window.clearTimeout(watchdogTimerRef.current);
        watchdogTimerRef.current = undefined;
      }
      if (manualBtnTimerRef.current !== undefined) {
        window.clearTimeout(manualBtnTimerRef.current);
        manualBtnTimerRef.current = undefined;
      }
    };
  }, [rewardType, startWebFallbackTimer]);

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
          title: 'Free +150 Sky Coins',
          desc: 'Claim an instant Sponsor Treasury Drop of 150 Sky Coins for upgrades.',
          cta: 'Claim +150 Coins',
          accentClass: 'bg-amber-500/20 border-amber-400/60 text-amber-300',
          icon: <Coins className="w-8 h-8" />,
        };
      case 'free_crystals':
        return {
          title: 'Free +20 Rift Crystals',
          desc: 'Claim an instant Rift Crystal Cache to unlock legendary armor and blades.',
          cta: 'Claim +20 Crystals',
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
      case 'spin_double_boost':
        return {
          title: '2x Wheel Jackpot Boost',
          desc: 'Doubles your next Lucky Sky Wheel reward — win up to +600 Coins or +100 Rift Crystals!',
          cta: 'Arm 2x Wheel Jackpot',
          accentClass: 'bg-amber-500/25 border-amber-400/75 text-amber-300',
          icon: <Zap className="w-8 h-8" />,
        };
      case 'multiplier_token_bundle':
        return {
          title: 'Multiplier Token Vault',
          desc: 'Tiered Armory Sponsor Drop: +2 Multiplier Tokens & +250 Sky Coins for boosted crystal runs.',
          cta: 'Claim +2 Tokens & +250c',
          accentClass: 'bg-gradient-to-br from-fuchsia-500/25 to-amber-500/25 border-fuchsia-400/70 text-fuchsia-300',
          icon: <Zap className="w-8 h-8" />,
        };
      case 'triple_mega_bonus':
        return {
          title: '3x Mega Post-Run Payout',
          desc: `Claim +${coinsToDouble} Bonus Coins, +15 Rift Crystals, AND +1 Multiplier Token!`,
          cta: 'Claim 3x Mega Payout',
          accentClass: 'bg-gradient-to-br from-amber-500/30 to-cyan-500/25 border-amber-300/80 text-amber-200',
          icon: <Crown className="w-8 h-8" />,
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
      case 'battle_pass_xp':
        return {
          title: 'Free +250 Battle Pass XP',
          desc: 'Instantly advance one full tier on Season 1: Astral Zenith to unlock Free & Mythic loot!',
          cta: 'Claim +250 Pass XP',
          accentClass: 'bg-gradient-to-br from-fuchsia-500/25 to-cyan-500/25 border-fuchsia-400/80 text-fuchsia-200',
          icon: <Crown className="w-8 h-8" />,
        };
      case 'jackpot_double_up':
        return {
          title: '2x Boss Jackpot Double-Up',
          desc: 'Sponsor Jackpot Boost: Receive a full SECOND copy of your Boss Victory Jackpot Wheel prize!',
          cta: 'Double My Jackpot (2x)!',
          accentClass: 'bg-gradient-to-br from-amber-500/30 to-rose-500/25 border-amber-300/85 text-amber-200',
          icon: <Sparkles className="w-8 h-8" />,
        };
      case 'treasure_hint':
        return {
          title: 'Instant Compass Reveal',
          desc: 'Break the seal on your next locked Daily Treasure Map island chest immediately!',
          cta: 'Unlock Next Sky Chest',
          accentClass: 'bg-gradient-to-br from-amber-500/25 to-emerald-500/25 border-amber-300/85 text-amber-200',
          icon: <Gift className="w-8 h-8" />,
        };
      case 'scratch_card_bonus':
        return {
          title: 'Bonus Lucky Scratch Card',
          desc: 'Claim an extra 3x3 foil Scratch Card with guaranteed coins, crystals, and triple-match prizes!',
          cta: 'Collect Bonus Card',
          accentClass: 'bg-gradient-to-br from-fuchsia-500/25 to-amber-500/25 border-amber-300/85 text-amber-200',
          icon: <Sparkles className="w-8 h-8" />,
        };
      case 'ad_ladder_step':
        return {
          title: 'Ad Chest Ladder Unlock',
          desc: 'Open the next treasure chest on today’s 5-Step Daily Ad Reward Ladder!',
          cta: 'Open Treasure Chest',
          accentClass: 'bg-gradient-to-br from-amber-500/30 to-cyan-500/25 border-amber-200 text-amber-200',
          icon: <Gift className="w-8 h-8" />,
        };
      case 'free_pet_egg':
        return {
          title: 'Free Daily Sky Egg',
          desc: 'Hatch a winged 3D Sky Pet companion right now (or earn evolution shards)!',
          cta: 'Hatch Free Sky Egg',
          accentClass: 'bg-gradient-to-br from-emerald-500/30 to-sky-500/25 border-emerald-300 text-emerald-200',
          icon: <Sparkles className="w-8 h-8" />,
        };
      case 'starter_boost_ad':
        return {
          title: 'Free Starter Run Boost',
          desc: 'Equip a free Energy Shield & 15-Second Coin Magnet for your very next run!',
          cta: 'Arm Free Boost',
          accentClass: 'bg-gradient-to-br from-emerald-500/30 to-cyan-500/25 border-emerald-200 text-emerald-200',
          icon: <ShieldPlus className="w-8 h-8" />,
        };
      case 'ad_skip_bundle':
        return {
          title: 'Bonus +2 Ad-Skip Tickets',
          desc: 'Claim 2 instant Ad-Skip Tickets to redeem future rewarded bonuses with zero wait!',
          cta: 'Claim +2 Ad Skips',
          accentClass: 'bg-gradient-to-br from-emerald-500/30 to-amber-500/25 border-emerald-200 text-emerald-200',
          icon: <FastForward className="w-8 h-8" />,
        };
    }
  })();

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-none flex items-center justify-center p-3 sm:p-4 select-none pointer-events-auto">
      <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto cartoon-card border-amber-300/80 bg-slate-900 p-5 sm:p-6 flex flex-col items-center text-center relative">
        <button
          type="button"
          onClick={() => onCancelRef.current()}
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
          onClick={() => {
            if (!isReady || completedRef.current) return;
            completedRef.current = true;
            onCompleteRef.current();
          }}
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

        {adSkipTickets > 0 && rewardType !== 'ad_skip_bundle' && onUseAdSkipTicket && (
          <button
            type="button"
            onClick={() => {
              if (completedRef.current) return;
              completedRef.current = true;
              onUseAdSkipTicket();
            }}
            className="cartoon-btn-gold w-full mt-2.5 py-2.5 text-xs font-game font-black uppercase flex items-center justify-center gap-1.5"
          >
            <FastForward className="w-4 h-4" />
            Use Ad-Skip Ticket ({adSkipTickets} left) · Instant Claim
          </button>
        )}

        {awaitingNativeAd && showManualFallbackBtn && (
          <button
            type="button"
            onClick={startWebFallbackTimer}
            className="mt-2.5 text-[11px] font-cyber font-bold text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
          >
            Video taking too long? Switch to Instant Sponsor Ad
          </button>
        )}
      </div>
    </div>
  );
};
