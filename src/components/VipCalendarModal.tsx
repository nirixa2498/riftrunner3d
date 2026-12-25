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
  FastForward,
  Gem,
  Gift,
  Sparkles,
} from 'lucide-react';
import {
  MONTHLY_VIP_REWARDS,
  VipCalendarState,
  VipDayReward,
  getNextClaimableVipDay,
} from '../game/vipCalendar';
import { soundManager } from '../game/audio';

interface VipCalendarModalProps {
  vipState: VipCalendarState;
  coins: number;
  crystals: number;
  onClaimDay: (reward: VipDayReward) => void;
  onWatchAdForSkipTicket: () => void;
  onBack: () => void;
}

export const VipCalendarModal: React.FC<VipCalendarModalProps> = ({
  vipState,
  coins,
  crystals,
  onClaimDay,
  onWatchAdForSkipTicket,
  onBack,
}) => {
  const nextClaimDay = getNextClaimableVipDay(vipState);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-none p-3 sm:p-5 overflow-y-auto select-none pointer-events-auto">
      <div className="w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden cartoon-card border-amber-300/85 bg-slate-900 text-white">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-gradient-to-r from-amber-950/80 via-slate-900 to-fuchsia-950/75 border-b-2 border-amber-300/40">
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
                <Crown className="w-6 h-6 text-amber-300" />
                Monthly VIP Reward Calendar
              </h2>
              <p className="text-[11px] sm:text-xs font-cyber text-slate-200">
                30 days of coins, gems, milestone chests &amp; instant Ad-Skip Tickets!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-black tabular-nums flex-wrap">
            <div className="cartoon-hud-chip px-3 py-1.5 border-emerald-300/75 text-emerald-200 flex items-center gap-1.5">
              <FastForward className="w-4 h-4 text-emerald-300" />
              {vipState.adSkipTickets} Ad Skips
            </div>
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

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Ad-Skip Ticket Bank Callout */}
          <div className="cartoon-card border-emerald-300/70 bg-gradient-to-r from-emerald-950/80 via-slate-900 to-cyan-950/75 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-emerald-400/20 border-2 border-emerald-300 flex items-center justify-center shrink-0">
                <FastForward className="w-6 h-6 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <div className="font-game font-black text-sm uppercase text-emerald-200">
                  Instant Ad-Skip Ticket Bank ({vipState.adSkipTickets})
                </div>
                <div className="text-[11px] font-cyber text-slate-200">
                  Use a ticket inside any Rewarded Drop modal to claim rewards instantly with zero waiting!
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onWatchAdForSkipTicket}
              className="cartoon-btn-primary px-3.5 py-2 text-xs font-game font-black uppercase flex items-center gap-1.5 shrink-0"
            >
              <Gift className="w-4 h-4" />
              Earn +2 Skips
            </button>
          </div>

          {/* 30-Day Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-6 gap-2.5">
            {MONTHLY_VIP_REWARDS.map((item) => {
              const claimed = vipState.claimedDays.includes(item.day);
              const isReady = nextClaimDay === item.day;

              return (
                <button
                  key={item.day}
                  type="button"
                  disabled={!isReady}
                  onClick={() => {
                    if (!isReady) return;
                    soundManager.playUiClick('claim');
                    onClaimDay(item);
                  }}
                  className={`rounded-2xl border-2 p-2.5 text-left flex flex-col justify-between gap-1.5 transition relative ${
                    claimed
                      ? 'bg-emerald-950/55 border-emerald-400/70 opacity-85 cursor-default'
                      : isReady
                      ? 'bg-gradient-to-br from-amber-500/80 via-orange-600/75 to-slate-900 border-amber-200 ring-2 ring-amber-200 shadow-[0_4px_0_rgba(2,6,23,0.9),0_0_20px_rgba(251,191,36,0.45)] cursor-pointer hover:brightness-110 active:translate-y-0.5'
                      : item.isMilestone
                      ? 'bg-gradient-to-br from-fuchsia-950/85 to-slate-900 border-fuchsia-300/70 cursor-default'
                      : 'bg-slate-950/85 border-slate-700/85 cursor-default'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-game font-black uppercase px-1.5 py-0.5 rounded ${
                        claimed
                          ? 'bg-emerald-400 text-slate-950'
                          : isReady
                          ? 'bg-white text-slate-950'
                          : item.isMilestone
                          ? 'bg-fuchsia-400 text-slate-950'
                          : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      Day {item.day}
                    </span>
                    {claimed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    ) : isReady ? (
                      <Sparkles className="w-4 h-4 text-amber-100 animate-pulse shrink-0" />
                    ) : item.isMilestone ? (
                      <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                    ) : null}
                  </div>

                  <div className="font-game font-black text-[11px] uppercase text-white leading-tight">
                    {item.label}
                  </div>

                  <div className="text-[10px] font-cyber text-slate-200 tabular-nums space-y-0.5">
                    {item.coins > 0 && <div className="text-amber-200">+{item.coins} Coins</div>}
                    {item.crystals > 0 && <div className="text-cyan-200">+{item.crystals} Gems</div>}
                    {item.adSkips > 0 && (
                      <div className="text-emerald-300 font-bold">+{item.adSkips} Ad Skip{item.adSkips > 1 ? 's' : ''}</div>
                    )}
                    {item.spins ? <div className="text-fuchsia-200">+{item.spins} Spin</div> : null}
                  </div>

                  {isReady && (
                    <div className="mt-1 py-1 rounded-lg bg-slate-950 text-amber-300 text-center text-[10px] font-game font-black uppercase">
                      Claim Now
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
