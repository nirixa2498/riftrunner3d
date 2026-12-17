/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ExternalLink, Coins, Gem } from 'lucide-react';
import { admobManager } from '../game/admob';
import { soundManager } from '../game/audio';

interface AdMobBannerBarProps {
  onOpenRewarded?: (rewardType: 'free_coins' | 'free_crystals') => void;
  className?: string;
}

const BANNER_OFFERS: Array<{
  title: string;
  subtitle: string;
  cta: string;
  rewardType: 'free_coins' | 'free_crystals';
}> = [
  {
    title: 'Rift Sky Armory & Partner Vault',
    subtitle: 'Watch a quick sponsor ad to claim +150 Sky Coins for blade & trail upgrades.',
    cta: 'Watch +150c',
    rewardType: 'free_coins',
  },
  {
    title: 'Aether Crystal Sponsor Drop',
    subtitle: 'Unlock +20 Rift Crystals instantly with a rewarded partner showcase.',
    cta: 'Watch +20 Gems',
    rewardType: 'free_crystals',
  },
];

export const AdMobBannerBar: React.FC<AdMobBannerBarProps> = React.memo(({
  onOpenRewarded,
  className = '',
}) => {
  const [nativeBannerActive, setNativeBannerActive] = useState<boolean>(() =>
    admobManager.isNativeBannerLoaded()
  );
  const [offerIdx, setOfferIdx] = useState<number>(0);

  useEffect(() => {
    setNativeBannerActive(admobManager.isNativeBannerLoaded());
    admobManager.preloadBannerAndNative('banner_bar');
    const unsubscribe = admobManager.subscribe((evt) => {
      if (evt.type === 'banner_loaded') {
        setNativeBannerActive(true);
      } else if (evt.type === 'banner_failed') {
        setNativeBannerActive(false);
      }
    });
    const intervalMs = admobManager.isLowRamDevice() ? 18000 : 10000;
    const rotateTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (admobManager.isGameplayActive()) return;
      setOfferIdx((prev) => (prev + 1) % BANNER_OFFERS.length);
    }, intervalMs);

    return () => {
      unsubscribe();
      window.clearInterval(rotateTimer);
    };
  }, []);

  // When Google Mobile Ads native Android Adaptive Banner is visibly docked at the bottom of the Activity,
  // avoid stacking a second duplicate HTML banner above it.
  if (nativeBannerActive) {
    return null;
  }

  const offer = BANNER_OFFERS[offerIdx];

  const handleBannerClick = () => {
    soundManager.playCoin();
    onOpenRewarded?.(offer.rewardType);
  };

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-40 h-[56px] min-h-[56px] max-h-[56px] bg-slate-950/95 border-t border-amber-500/40 px-3 sm:px-5 shadow-[0_-4px_20px_rgba(0,0,0,0.7)] select-none pointer-events-auto flex items-center ${className}`}
    >
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-2.5 sm:gap-4 min-w-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] uppercase tracking-wider shrink-0">
            AdMob Ad
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-game font-bold text-xs text-white truncate">
                {offer.title}
              </span>
              <span className="text-[10px] font-cyber text-cyan-300 hidden md:inline shrink-0">
                Sponsored Banner
              </span>
            </div>
            <p className="text-[10px] font-cyber text-slate-300 truncate leading-tight">
              {offer.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleBannerClick}
          className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-[11px] uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0 shadow-md shadow-amber-500/30"
        >
          {offer.rewardType === 'free_crystals' ? (
            <Gem className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Coins className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{offer.cta}</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </button>
      </div>
    </div>
  );
});
