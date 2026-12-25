/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Crown,
  Gem,
  Lock,
  PlayCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  BATTLE_PASS_TIERS,
  BattlePassReward,
  BattlePassState,
  CURRENT_SEASON_TITLE,
  MAX_PASS_TIER,
  MYTHIC_PASS_COST_CRYSTALS,
  getBattlePassProgress,
  getSeasonCountdownLabel,
} from '../game/battlePass';
import { NeonAuraOverlay } from './NeonAuraOverlay';

interface BattlePassModalProps {
  state: BattlePassState;
  crystals: number;
  onUnlockMythic: () => void;
  onClaimTier: (tier: number, track: 'free' | 'mythic') => void;
  onClaimAll: () => void;
  onWatchXpBoostAd: () => void;
  onBack: () => void;
}

const RewardBadge: React.FC<{ reward: BattlePassReward; isMythic: boolean }> = ({
  reward,
  isMythic,
}) => {
  const icon =
    reward.kind === 'coins' ? (
      <Coins className="w-4 h-4 text-amber-300 shrink-0" />
    ) : reward.kind === 'crystals' ? (
      <Gem className="w-4 h-4 text-cyan-300 shrink-0" />
    ) : reward.kind === 'spins' ? (
      <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
    ) : reward.kind === 'tokens' ? (
      <Zap className="w-4 h-4 text-emerald-300 shrink-0" />
    ) : (
      <Crown className="w-4 h-4 text-amber-300 shrink-0" />
    );

  return (
    <div
      className={`flex items-center gap-1.5 text-[11px] font-cyber font-bold ${
        isMythic ? 'text-amber-100' : 'text-slate-100'
      }`}
    >
      {icon}
      <span className="truncate">{reward.label}</span>
    </div>
  );
};

export const BattlePassModal: React.FC<BattlePassModalProps> = ({
  state,
  crystals,
  onUnlockMythic,
  onClaimTier,
  onClaimAll,
  onWatchXpBoostAd,
  onBack,
}) => {
  const progress = useMemo(() => getBattlePassProgress(state), [state]);
  const countdown = useMemo(() => getSeasonCountdownLabel(), []);
  const canAffordMythic = crystals >= MYTHIC_PASS_COST_CRYSTALS;

  const fireBurst = (big = false) => {
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      confetti({
        particleCount: big ? 110 : 60,
        spread: big ? 88 : 65,
        origin: { y: 0.65 },
        colors: ['#fde047', '#e879f9', '#22d3ee', '#34d399', '#fb7185'],
      });
    }
  };

  return (
    <div className="cartoon-pro-max absolute inset-0 z-40 flex flex-col bg-slate-950/96 text-white overflow-hidden select-none">
      <NeonAuraOverlay variant={state.mythicUnlocked ? 'raid' : 'menu'} intensity={0.72} />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b border-fuchsia-500/45 bg-slate-950/90 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400 text-slate-200 hover:text-white font-cyber font-bold text-xs uppercase active:scale-95 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/25 border border-fuchsia-400/70 text-[9px] font-cyber font-black uppercase text-fuchsia-200">
                {countdown}
              </span>
              <span className="text-[10px] font-cyber text-amber-300 tabular-nums">
                Tier {progress.currentTier}/{MAX_PASS_TIER}
              </span>
            </div>
            <h1 className="font-game font-black text-base sm:text-2xl uppercase tracking-wider bg-gradient-to-r from-cyan-200 via-fuchsia-300 to-amber-300 bg-clip-text text-transparent truncate">
              {CURRENT_SEASON_TITLE}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-cyan-500/50 text-xs font-cyber font-bold text-cyan-200 tabular-nums">
            <Gem className="w-3.5 h-3.5 text-cyan-300" />
            <span>{crystals}</span>
          </div>
          {progress.unclaimedTotal > 0 && (
            <button
              type="button"
              onClick={() => {
                fireBurst(true);
                onClaimAll();
              }}
              className="px-3 py-1.5 min-h-[36px] rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider active:scale-95 transition whitespace-nowrap"
            >
              Claim All ({progress.unclaimedTotal})
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-4 max-w-5xl w-full mx-auto">
        {/* Progress & Mythic Unlock Banner */}
        <section className="rounded-3xl p-4 sm:p-5 border-2 border-fuchsia-400/70 bg-gradient-to-r from-indigo-950/90 via-slate-950/95 to-amber-950/75 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-300/60 text-cyan-200 text-[10px] font-cyber font-black uppercase">
                Battle Pass XP: {state.xp.toLocaleString()}
              </span>
              {state.mythicUnlocked && (
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-game font-black uppercase">
                  Mythic Track Active
                </span>
              )}
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-cyber font-bold">
                <span className="text-slate-200">
                  Progress to Tier {Math.min(MAX_PASS_TIER, progress.currentTier + 1)}
                </span>
                <span className="text-amber-300 tabular-nums">
                  {progress.intoTierXp} / {progress.xpPerTier} XP ({progress.progressPct}%)
                </span>
              </div>
              <div className="relative h-3 rounded-full bg-slate-900 border border-fuchsia-400/45 overflow-hidden">
                <div
                  style={{ width: `${progress.progressPct}%` }}
                  className="relative h-full rounded-full bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 transition-all duration-300 overflow-hidden"
                >
                  <span className="animate-hud-neon-sweep pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onWatchXpBoostAd}
              className="px-3.5 py-2.5 rounded-2xl bg-cyan-950/90 border border-cyan-400/75 hover:border-cyan-200 text-cyan-100 font-game font-bold text-xs uppercase flex items-center gap-1.5 active:scale-95 transition whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4 text-cyan-300" />
              <span>+250 XP Free</span>
            </button>

            {!state.mythicUnlocked && (
              <button
                type="button"
                disabled={!canAffordMythic}
                onClick={() => {
                  fireBurst(true);
                  onUnlockMythic();
                }}
                className={`px-4 py-2.5 rounded-2xl font-game font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition active:scale-95 whitespace-nowrap ${
                  canAffordMythic
                    ? 'bg-gradient-to-r from-amber-400 via-fuchsia-400 to-rose-400 text-slate-950 border-2 border-amber-100 shadow-[0_0_24px_rgba(232,121,249,0.5)] hover:brightness-110'
                    : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Crown className="w-4 h-4" />
                <span>Unlock Mythic · {MYTHIC_PASS_COST_CRYSTALS}g</span>
              </button>
            )}
          </div>
        </section>

        {/* Tier List (Free + Mythic Track Side by Side) */}
        <section className="space-y-2">
          <div className="grid grid-cols-[56px_1fr_1fr] gap-2 px-2 text-[10px] font-cyber font-black uppercase tracking-widest">
            <span className="text-slate-400 text-center">Tier</span>
            <span className="text-cyan-300">Free Track</span>
            <span className="text-amber-300 flex items-center gap-1">
              <Crown className="w-3 h-3" />
              Mythic Track
            </span>
          </div>

          <div className="space-y-2">
            {BATTLE_PASS_TIERS.map((tier) => {
              const unlocked = progress.currentTier >= tier.tier;
              const freeClaimed = state.claimedFreeTiers.includes(tier.tier);
              const mythicClaimed = state.claimedMythicTiers.includes(tier.tier);
              const isMilestone = tier.tier % 5 === 0;

              return (
                <div
                  key={tier.tier}
                  className={`grid grid-cols-[56px_1fr_1fr] gap-2 items-stretch rounded-2xl p-1.5 border ${
                    isMilestone
                      ? 'border-amber-400/75 bg-amber-950/20'
                      : unlocked
                      ? 'border-cyan-500/45 bg-slate-900/80'
                      : 'border-slate-800 bg-slate-950/80 opacity-85'
                  }`}
                >
                  {/* Tier Badge */}
                  <div
                    className={`rounded-xl flex flex-col items-center justify-center font-game font-black ${
                      unlocked
                        ? 'bg-gradient-to-br from-cyan-400 to-fuchsia-400 text-slate-950'
                        : 'bg-slate-900 text-slate-400'
                    }`}
                  >
                    <span className="text-base leading-none tabular-nums">{tier.tier}</span>
                    <span className="text-[8px] font-cyber font-bold uppercase opacity-80">
                      {tier.xpRequired}xp
                    </span>
                  </div>

                  {/* Free Track Cell */}
                  <div className="rounded-xl bg-slate-950/90 border border-slate-700/80 px-2.5 py-2 flex items-center justify-between gap-2 min-w-0">
                    <RewardBadge reward={tier.freeReward} isMythic={false} />
                    {freeClaimed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          fireBurst(false);
                          onClaimTier(tier.tier, 'free');
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-400 text-slate-950 font-game font-black text-[10px] uppercase shrink-0 active:scale-95 transition"
                      >
                        Claim
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                  </div>

                  {/* Mythic Track Cell */}
                  <div
                    className={`rounded-xl px-2.5 py-2 flex items-center justify-between gap-2 min-w-0 border ${
                      state.mythicUnlocked
                        ? 'bg-gradient-to-r from-fuchsia-950/70 to-amber-950/55 border-amber-400/60'
                        : 'bg-slate-950/70 border-slate-800'
                    }`}
                  >
                    <RewardBadge reward={tier.mythicReward} isMythic />
                    {mythicClaimed ? (
                      <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                    ) : unlocked && state.mythicUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          fireBurst(tier.tier % 5 === 0);
                          onClaimTier(tier.tier, 'mythic');
                        }}
                        className="px-2 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-fuchsia-400 text-slate-950 font-game font-black text-[10px] uppercase shrink-0 active:scale-95 transition"
                      >
                        Claim
                      </button>
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-amber-500/50 shrink-0" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
