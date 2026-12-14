/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ExternalLink, Coins } from 'lucide-react';
import { admobManager } from '../game/admob';
import { soundManager } from '../game/audio';

interface AdMobBannerBarProps {
  onRewardBonus?: (rewardType: 'free_coins' | 'free_crystals') => void;
  className?: string;
}

export const AdMobBannerBar: React.FC<AdMobBannerBarProps> = ({ onRewardBonus, className = '' }) => {
  const [clicked, setClicked] = useState(false);

  const handleBannerClick = () => {
    soundManager.playCoin();
    setClicked(true);
    admobManager.showRewardedAd('free_coins');
    onRewardBonus?.('free_coins');
    window.setTimeout(() => setClicked(false), 2000);
  };

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 border-t border-amber-500/40 px-4 py-2 flex items-center justify-between gap-3 shadow-[0_-4px_20px_rgba(0,0,0,0.7)] select-none pointer-events-auto ${className}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] uppercase tracking-wider shrink-0">
          AdMob Ad
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-game font-bold text-xs text-white truncate">
              Rift Sky Armory &amp; Partner Vault
            </span>
            <span className="text-[10px] font-cyber text-cyan-300 hidden sm:inline">
              Sponsored Banner
            </span>
          </div>
          <p className="text-[10px] font-cyber text-slate-300 truncate">
            {clicked ? 'Reward Claimed! +50 Coins added to your vault.' : 'Tap to unlock free bonus coins &amp; rare mythic gear.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleBannerClick}
        className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0 shadow-md shadow-amber-500/30"
      >
        <Coins className="w-3.5 h-3.5 shrink-0" />
        <span>{clicked ? 'Claimed!' : 'Claim +50c'}</span>
        <ExternalLink className="w-3 h-3 shrink-0" />
      </button>
    </div>
  );
};
