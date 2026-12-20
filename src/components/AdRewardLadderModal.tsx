/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Crown,
  Egg,
  Gem,
  Gift,
  Lock,
  Magnet,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import {
  AD_LADDER_STEPS,
  DailyAdRewardsState,
  getNextAdLadderStep,
} from '../game/adRewards';
import { soundManager } from '../game/audio';

interface AdRewardLadderModalProps {
  adRewardsState: DailyAdRewardsState;
  coins: number;
  crystals: number;
  onWatchNextLadderStep: () => void;
  onWatchStarterBoostAd: () => void;
  onWatchFreeEggAd: () => void;
  onWatchMysteryCrateAd: () => void;
  onBack: () => void;
}

const ACCENT_STYLES: Record<
  'sky' | 'cyan' | 'emerald' | 'fuchsia' | 'gold',
  { card: string; badge: string; iconBg: string }
> = {
  sky: {
    card: 'border-sky-300/70 bg-gradient-to-br from-sky-900/90 to-slate-900',
    badge: 'bg-sky-400 text-slate-950',
    iconBg: 'bg-sky-400/20 border-sky-300/70 text-sky-200',
  },
  cyan: {
    card: 'border-cyan-300/75 bg-gradient-to-br from-cyan-900/90 to-slate-900',
    badge: 'bg-cyan-300 text-slate-950',
    iconBg: 'bg-cyan-400/20 border-cyan-300/70 text-cyan-200',
  },
  emerald: {
    card: 'border-emerald-300/80 bg-gradient-to-br from-emerald-900/90 to-slate-900',
    badge: 'bg-emerald-300 text-slate-950',
    iconBg: 'bg-emerald-400/20 border-emerald-300/70 text-emerald-200',
  },
  fuchsia: {
    card: 'border-fuchsia-300/80 bg-gradient-to-br from-fuchsia-900/90 to-slate-900',
    badge: 'bg-fuchsia-300 text-slate-950',
    iconBg: 'bg-fuchsia-400/20 border-fuchsia-300/70 text-fuchsia-200',
  },
  gold: {
    card: 'border-amber-200 bg-gradient-to-br from-amber-600/85 via-orange-700/80 to-slate-900',
    badge: 'bg-amber-300 text-slate-950',
    iconBg: 'bg-amber-300/25 border-amber-200 text-amber-100',
  },
};

export const AdRewardLadderModal: React.FC<AdRewardLadderModalProps> = ({
  adRewardsState,
  coins,
  crystals,
  onWatchNextLadderStep,
  onWatchStarterBoostAd,
  onWatchFreeEggAd,
  onWatchMysteryCrateAd,
  onBack,
}) => {
  const nextStep = getNextAdLadderStep(adRewardsState);
  const progressPct = Math.round((adRewardsState.stepsClaimed / AD_LADDER_STEPS.length) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-5 overflow-y-auto select-none pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden cartoon-card bg-slate-900 text-white border-amber-300/85">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-gradient-to-r from-indigo-950 via-slate-900 to-amber-950/60 border-b-2 border-amber-300/40">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundManager.playUiClick('back');
                onBack();
              }}
              className="cartoon-btn-secondary px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs font-black uppercase"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <h2 className="font-cartoon text-xl sm:text-2xl font-bold tracking-wide text-amber-200 flex items-center gap-2">
                <Gift className="w-6 h-6 text-amber-300" />
                Daily Ad Chest Ladder
              </h2>
              <p className="text-[11px] sm:text-xs font-cyber text-slate-200">
                Watch quick sponsor videos to climb 5 treasure chests &amp; claim free boosts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black tabular-nums">
            <div className="cartoon-hud-chip px-3 py-1.5 border-amber-300/70 text-amber-200 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-300" />
              {coins.toLocaleString()}
            </div>
            <div className="cartoon-hud-chip px-3 py-1.5 border-cyan-300/70 text-cyan-200 flex items-center gap-1.5">
              <Gem className="w-4 h-4 text-cyan-300" />
              {crystals.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* Progress Track */}
          <div className="cartoon-card bg-slate-950/90 border-cyan-300/50 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="font-game font-black text-sm uppercase tracking-wider text-cyan-200">
                Today&apos;s Chest Progress
              </div>
              <span className="font-game font-black text-sm text-amber-300 tabular-nums">
                {adRewardsState.stepsClaimed} / {AD_LADDER_STEPS.length} Opened
              </span>
            </div>
            <div className="w-full h-4 rounded-full bg-slate-800 border-2 border-slate-700 overflow-hidden p-0.5">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 transition-all duration-300"
              />
            </div>
          </div>

          {/* 5-Step Chest Ladder Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {AD_LADDER_STEPS.map((item) => {
              const claimed = item.step <= adRewardsState.stepsClaimed;
              const isCurrent = nextStep?.step === item.step;
              const style = ACCENT_STYLES[item.accent];

              return (
                <div
                  key={item.step}
                  className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 transition relative ${
                    claimed
                      ? 'bg-emerald-950/60 border-emerald-400/80'
                      : isCurrent
                      ? `${style.card} shadow-[0_5px_0_rgba(2,6,23,0.9),0_0_24px_rgba(251,191,36,0.4)] ring-2 ring-amber-200`
                      : 'bg-slate-900/75 border-slate-700/80 opacity-80'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] font-game font-black uppercase px-2 py-0.5 rounded-lg ${
                          claimed ? 'bg-emerald-400 text-slate-950' : style.badge
                        }`}
                      >
                        Step {item.step}
                      </span>
                      {claimed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      ) : !isCurrent ? (
                        <Lock className="w-4 h-4 text-slate-400" />
                      ) : (
                        <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
                      )}
                    </div>

                    <div
                      className={`w-12 h-12 mx-auto rounded-2xl border-2 flex items-center justify-center ${
                        claimed
                          ? 'bg-emerald-400/20 border-emerald-300 text-emerald-200'
                          : style.iconBg
                      }`}
                    >
                      {item.grantsFreeEgg ? (
                        <Egg className="w-6 h-6" />
                      ) : item.grantsSpinAndScratch ? (
                        <Ticket className="w-6 h-6" />
                      ) : item.step === 5 ? (
                        <Crown className="w-6 h-6" />
                      ) : item.crystals > 0 ? (
                        <Gem className="w-6 h-6" />
                      ) : (
                        <Coins className="w-6 h-6" />
                      )}
                    </div>

                    <div className="text-center">
                      <div className="font-game font-black text-sm text-white uppercase leading-tight">
                        {item.title}
                      </div>
                      <div className="text-[11px] font-cyber font-bold text-amber-200 mt-0.5">
                        {item.rewardLabel}
                      </div>
                    </div>
                  </div>

                  {claimed ? (
                    <div className="py-2 rounded-xl bg-emerald-400/20 border border-emerald-300/60 text-emerald-200 text-center text-[11px] font-game font-black uppercase">
                      Claimed
                    </div>
                  ) : isCurrent ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playUiClick('tap');
                        onWatchNextLadderStep();
                      }}
                      className="cartoon-btn-gold w-full py-2 rounded-xl text-[11px] font-game font-black uppercase flex items-center justify-center gap-1"
                    >
                      <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                      Watch Ad
                    </button>
                  ) : (
                    <div className="py-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-400 text-center text-[10px] font-cyber font-bold uppercase">
                      Step {item.step - 1} First
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Extra Instant Ad Boost Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
            {/* Free Starter Shield + Magnet Ad */}
            <div className="cartoon-card bg-gradient-to-br from-emerald-950/90 to-slate-900 border-emerald-300/75 p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-emerald-400/20 border-2 border-emerald-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-game font-black text-base text-white uppercase leading-tight">
                    Free Starter Boost
                  </h3>
                  <p className="text-[11px] font-cyber text-emerald-100/90 mt-0.5 flex items-center gap-1 flex-wrap">
                    <Magnet className="w-3 h-3 text-cyan-300" />
                    Shield + 15s Coin Magnet for your next run!
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={adRewardsState.starterBoostAdActive}
                onClick={onWatchStarterBoostAd}
                className={`w-full py-2.5 rounded-xl text-xs font-game font-black uppercase flex items-center justify-center gap-1.5 ${
                  adRewardsState.starterBoostAdActive
                    ? 'bg-emerald-500/25 border-2 border-emerald-300 text-emerald-200 cursor-default'
                    : 'cartoon-btn-primary'
                }`}
              >
                {adRewardsState.starterBoostAdActive ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Armed For Next Run
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4" /> Watch Ad · Arm Boost
                  </>
                )}
              </button>
            </div>

            {/* Daily Free Sky Egg Ad */}
            <div className="cartoon-card bg-gradient-to-br from-sky-950/90 to-slate-900 border-sky-300/75 p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-sky-400/20 border-2 border-sky-300 flex items-center justify-center shrink-0">
                  <Egg className="w-6 h-6 text-sky-200" />
                </div>
                <div>
                  <h3 className="font-game font-black text-base text-white uppercase leading-tight">
                    Free Daily Sky Egg
                  </h3>
                  <p className="text-[11px] font-cyber text-sky-100/90 mt-0.5">
                    Hatch a winged Sky Pet companion or earn evolution shards!
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={adRewardsState.freeEggClaimedToday}
                onClick={onWatchFreeEggAd}
                className={`w-full py-2.5 rounded-xl text-xs font-game font-black uppercase flex items-center justify-center gap-1.5 ${
                  adRewardsState.freeEggClaimedToday
                    ? 'bg-sky-500/20 border-2 border-sky-400/60 text-sky-200 cursor-default'
                    : 'cartoon-btn-primary'
                }`}
              >
                {adRewardsState.freeEggClaimedToday ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Claimed Today
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4" /> Watch Ad · Hatch Egg
                  </>
                )}
              </button>
            </div>

            {/* Mystery Crate Bonus Ad */}
            <div className="cartoon-card bg-gradient-to-br from-fuchsia-950/90 to-slate-900 border-fuchsia-300/75 p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-fuchsia-400/20 border-2 border-fuchsia-300 flex items-center justify-center shrink-0">
                  <Gift className="w-6 h-6 text-amber-200" />
                </div>
                <div>
                  <h3 className="font-game font-black text-base text-white uppercase leading-tight">
                    Mega Mystery Crate
                  </h3>
                  <p className="text-[11px] font-cyber text-fuchsia-100/90 mt-0.5">
                    +250 Coins, +25 Gems &amp; +1 Free Lucky Wheel Spin!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onWatchMysteryCrateAd}
                className="cartoon-btn-gold w-full py-2.5 rounded-xl text-xs font-game font-black uppercase flex items-center justify-center gap-1.5"
              >
                <PlayCircle className="w-4 h-4" /> Watch Ad · Open Crate
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
