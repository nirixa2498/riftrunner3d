/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Sparkles, Star } from 'lucide-react';
import { admobManager, NativeAdPayload } from '../game/admob';

interface NativeAdCardProps {
  placement: string;
  compact?: boolean;
  onFallbackAction?: (action?: NativeAdPayload['fallbackAction']) => void;
  className?: string;
}

export const NativeAdCard: React.FC<NativeAdCardProps> = React.memo(({
  placement,
  compact = false,
  onFallbackAction,
  className = '',
}) => {
  const rotationOffsetRef = useRef<number>(0);
  const [ad, setAd] = useState<NativeAdPayload>(() => admobManager.requestNativeAd(placement, 0));
  const [iconFailed, setIconFailed] = useState<boolean>(false);

  useEffect(() => {
    setIconFailed(false);
    admobManager.preloadBannerAndNative(placement);
    setAd(admobManager.requestNativeAd(placement, rotationOffsetRef.current));
    const unsubscribe = admobManager.subscribe((evt) => {
      if (evt.type === 'native_loaded' && evt.ad) {
        setIconFailed(false);
        setAd({
          id: evt.ad.id || `native_${Date.now()}`,
          headline: evt.ad.headline || 'Featured Partner Offer',
          body: evt.ad.body || 'Tap to view sponsored offer details.',
          cta: evt.ad.cta || 'Open',
          advertiser: evt.ad.advertiser || 'Sponsored',
          starRating: typeof evt.ad.starRating === 'number' ? evt.ad.starRating : undefined,
          price: evt.ad.price || 'Free',
          iconUrl: evt.ad.iconUrl,
          isNativeAndroid: true,
          placement: evt.ad.placement || placement,
        });
      } else if (evt.type === 'native_failed') {
        setAd((prev) =>
          prev.isNativeAndroid ? prev : admobManager.requestNativeAd(placement, rotationOffsetRef.current)
        );
      }
    });

    const intervalMs = admobManager.isLowRamDevice() ? 24000 : 14000;
    const rotateTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (admobManager.isGameplayActive()) return;
      rotationOffsetRef.current += 1;
      const nextOffset = rotationOffsetRef.current;
      setAd((current) =>
        current.isNativeAndroid ? current : admobManager.requestNativeAd(placement, nextOffset)
      );
    }, intervalMs);

    return () => {
      unsubscribe();
      window.clearInterval(rotateTimer);
    };
  }, [placement]);

  const handlePress = () => {
    if (ad.isNativeAndroid) {
      const handled = admobManager.performNativeAdClick();
      if (handled) return;
    }
    onFallbackAction?.(ad.fallbackAction);
  };

  return (
    <div
      className={`rounded-xl border border-amber-500/35 bg-slate-950/90 ${
        compact ? 'px-2.5 py-2 min-h-[54px]' : 'p-3 min-h-[70px]'
      } text-left shadow-md flex items-center ${className}`}
    >
      <div className="flex items-center justify-between gap-2.5 w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {ad.iconUrl && !iconFailed ? (
            <img
              src={ad.iconUrl}
              alt={ad.headline}
              onError={() => setIconFailed(true)}
              className="w-9 h-9 rounded-lg object-cover border border-amber-400/50 shrink-0 bg-slate-900"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400/25 to-cyan-500/25 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-game font-black text-[9px] uppercase tracking-wider leading-none">
                Ad
              </span>
              <span className="text-[10px] font-cyber font-semibold text-slate-400 truncate">
                {ad.advertiser}
              </span>
              {typeof ad.starRating === 'number' && ad.starRating > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-cyber font-bold text-amber-300 tabular-nums">
                  <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                  {ad.starRating.toFixed(1)}
                </span>
              )}
            </div>

            <div className="text-xs font-game font-bold text-white truncate mt-0.5">
              {ad.headline}
            </div>
            {!compact && (
              <p className="text-[11px] font-cyber text-slate-300 line-clamp-1 mt-0.5">
                {ad.body}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handlePress}
          className="px-3 py-1.5 min-h-[34px] rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-game font-black text-[11px] uppercase tracking-wider flex items-center gap-1 hover:brightness-110 active:scale-95 transition whitespace-nowrap shrink-0"
        >
          <span>{ad.cta}</span>
          <ExternalLink className="w-3 h-3 shrink-0" />
        </button>
      </div>
    </div>
  );
});
