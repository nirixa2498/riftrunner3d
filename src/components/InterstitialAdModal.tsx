/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X, Sparkles, ShieldCheck, ExternalLink } from 'lucide-react';
import { soundManager } from '../game/audio';

interface InterstitialAdModalProps {
  reason?: string;
  onClose: () => void;
  onActionClick?: () => void;
}

const INTERSTITIAL_COUNTDOWN_SEC = 3;

const SPONSOR_SHOWCASE_OFFERS = [
  {
    badge: 'Featured Sky Partner',
    headline: 'Aether Forge Booster Bundle',
    body: 'Equip double Coin Magnets & Guardian Shields on your next sky citadel run.',
    cta: 'Open Armory Deals',
    accent: 'from-cyan-500/20 via-indigo-500/20 to-purple-500/20 border-cyan-400/60',
  },
  {
    badge: 'Sponsored Showcase',
    headline: 'Lucky Sky Wheel Jackpot',
    body: 'Test your luck for +300 Sky Coins or +50 Rift Crystals between runs.',
    cta: 'Visit Lucky Wheel',
    accent: 'from-amber-500/20 via-orange-500/20 to-rose-500/20 border-amber-400/60',
  },
];

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  reason = 'transition',
  onClose,
  onActionClick,
}) => {
  const [secondsLeft, setSecondsLeft] = useState<number>(INTERSTITIAL_COUNTDOWN_SEC);
  const [offerIdx] = useState<number>(() => (reason === 'menu_transition' ? 1 : 0));
  const offer = SPONSOR_SHOWCASE_OFFERS[offerIdx % SPONSOR_SHOWCASE_OFFERS.length];

  useEffect(() => {
    const start = performance.now();
    const totalMs = INTERSTITIAL_COUNTDOWN_SEC * 1000;
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const rem = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        window.clearInterval(timer);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  const canClose = secondsLeft === 0;

  return (
    <div className="absolute inset-0 z-50 bg-slate-950/92 backdrop-blur-none flex items-center justify-center p-4 select-none pointer-events-auto">
      <div
        className={`w-full max-w-md rounded-3xl border bg-gradient-to-br ${offer.accent} bg-slate-900 p-6 shadow-2xl flex flex-col items-center text-center relative`}
      >
        <div className="w-full flex items-center justify-between mb-4">
          <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[10px] uppercase tracking-wider">
            Ad · Interstitial Break
          </span>

          {canClose ? (
            <button
              type="button"
              onClick={() => {
                soundManager.playLaneShift();
                onClose();
              }}
              aria-label="Close Ad"
              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-cyber font-bold text-xs flex items-center gap-1.5 transition"
            >
              <span>Close</span>
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <span className="px-3 py-1 rounded-xl bg-slate-950/90 border border-slate-700 text-amber-300 font-cyber font-bold text-xs tabular-nums">
              Skip in {secondsLeft}s
            </span>
          )}
        </div>

        <div className="w-16 h-16 rounded-2xl bg-slate-950/80 border border-amber-400/50 flex items-center justify-center mb-3 shadow-lg">
          <Sparkles className="w-8 h-8 text-amber-300" />
        </div>

        <div className="text-[11px] font-cyber font-bold uppercase tracking-widest text-cyan-300 mb-1">
          {offer.badge}
        </div>
        <h3 className="font-game font-black text-2xl text-white mb-2">{offer.headline}</h3>
        <p className="text-xs font-cyber text-slate-200 leading-relaxed mb-5 max-w-xs">
          {offer.body}
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full">
          {onActionClick && (
            <button
              type="button"
              onClick={() => {
                soundManager.playCrystal();
                onActionClick();
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:brightness-110 active:scale-95 transition"
            >
              <span>{offer.cta}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!canClose) return;
              soundManager.playLaneShift();
              onClose();
            }}
            disabled={!canClose}
            className={`flex-1 py-3 px-4 rounded-xl font-game font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
              canClose
                ? 'bg-emerald-400 text-slate-950 hover:brightness-110 active:scale-95'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{canClose ? 'Continue Game' : `Wait ${secondsLeft}s`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
