/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type RewardedAdPlacement =
  | 'revive'
  | 'double_coins'
  | 'free_coins'
  | 'free_crystals'
  | 'headstart'
  | 'extra_spin'
  | 'mystery_crate'
  | 'refresh_daily_quests';

export interface NativeAdPayload {
  id: string;
  headline: string;
  body: string;
  cta: string;
  advertiser: string;
  starRating?: number;
  price?: string;
  iconUrl?: string;
  isNativeAndroid: boolean;
  placement?: string;
  fallbackAction?: 'lucky_spin' | 'shop' | 'free_coins' | 'free_crystals';
}

export interface AndroidAdsBridge {
  showBanner?: () => void;
  hideBanner?: () => void;
  showInterstitial?: () => boolean;
  showRewarded?: (rewardType: string) => boolean;
  requestNativeAd?: (placement: string) => void;
  performNativeAdClick?: () => void;
}

export interface AdBridgeEvent {
  type:
    | 'rewarded_earned'
    | 'rewarded_closed'
    | 'rewarded_failed'
    | 'interstitial_closed'
    | 'native_loaded'
    | 'native_failed';
  rewardType?: string;
  ad?: Partial<NativeAdPayload>;
}

/**
 * Official Google AdMob Android Test Unit IDs.
 * Replace these with your production AdMob App & Ad Unit IDs in strings.xml + here before Play Store release.
 */
export const ADMOB_UNIT_IDS = {
  androidAppId: 'ca-app-pub-3940256099942544~3347511713',
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  native: 'ca-app-pub-3940256099942544/2247696110',
} as const;

const INTERSTITIAL_MIN_COOLDOWN_MS = 45_000;
const RUNS_BETWEEN_INTERSTITIALS = 2;

const WEB_NATIVE_SPONSORS: NativeAdPayload[] = [
  {
    id: 'sponsor_sky_crate',
    headline: 'Sky Armory Mystery Drop',
    body: 'Unlock Mythic trails, +250 Sky Coins, and bonus Lucky Spins.',
    cta: 'Claim Drop',
    advertiser: 'Rift Sponsor Network',
    starRating: 4.9,
    price: 'Free Reward',
    isNativeAndroid: false,
    fallbackAction: 'free_coins',
  },
  {
    id: 'sponsor_crystal_vault',
    headline: 'Crystal Forge Boost Pack',
    body: 'Collect +15 Rift Crystals instantly for high-tier Guardian blades.',
    cta: 'Get Crystals',
    advertiser: 'Aether Partners',
    starRating: 4.8,
    price: 'Sponsored',
    isNativeAndroid: false,
    fallbackAction: 'free_crystals',
  },
  {
    id: 'sponsor_lucky_wheel',
    headline: 'Turbo Sky Wheel Jackpot',
    body: 'Spin for 300 Coins or 50 Rift Crystals with zero entry cost.',
    cta: 'Spin Wheel',
    advertiser: 'Sky Arena Rewards',
    starRating: 4.9,
    price: 'Free Spin',
    isNativeAndroid: false,
    fallbackAction: 'lucky_spin',
  },
];

export function evaluateInterstitialPacing(
  endedRunsSinceLastAd: number,
  lastShownAtMs: number,
  nowMs: number = Date.now(),
  totalRunsCompleted: number = 2
): boolean {
  // Never interrupt the very first run so onboarding stays friction-free
  if (totalRunsCompleted <= 1) return false;
  if (endedRunsSinceLastAd < RUNS_BETWEEN_INTERSTITIALS) return false;
  if (lastShownAtMs > 0 && nowMs - lastShownAtMs < INTERSTITIAL_MIN_COOLDOWN_MS) {
    return false;
  }
  return true;
}

export function isAndroidNativeBridgeAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { AndroidAds?: AndroidAdsBridge };
  return Boolean(win.AndroidAds);
}

type AdEventListener = (event: AdBridgeEvent) => void;

class AdMobManager {
  private listeners = new Set<AdEventListener>();
  private bannerVisible: boolean | null = null;
  private endedRunsSinceLastInterstitial = 0;
  private totalEndedRuns = 0;
  private lastInterstitialAtMs = 0;
  private cachedNativeAd: NativeAdPayload | null = null;

  constructor() {
    this.installWindowCallback();
  }

  private installWindowCallback(): void {
    if (typeof window === 'undefined') return;
    const win = window as unknown as {
      __onAndroidAdEvent?: (raw: string | AdBridgeEvent) => void;
    };
    win.__onAndroidAdEvent = (raw: string | AdBridgeEvent) => {
      try {
        const parsed: AdBridgeEvent =
          typeof raw === 'string' ? (JSON.parse(raw) as AdBridgeEvent) : raw;
        if (!parsed || typeof parsed.type !== 'string') return;
        if (parsed.type === 'native_loaded' && parsed.ad) {
          this.cachedNativeAd = {
            id: parsed.ad.id || `native_${Date.now()}`,
            headline: parsed.ad.headline || 'Featured Partner Offer',
            body: parsed.ad.body || 'Tap to view details from our sponsor.',
            cta: parsed.ad.cta || 'Install',
            advertiser: parsed.ad.advertiser || 'Sponsored',
            starRating:
              typeof parsed.ad.starRating === 'number' ? parsed.ad.starRating : undefined,
            price: parsed.ad.price || 'Free',
            iconUrl: parsed.ad.iconUrl,
            isNativeAndroid: true,
            placement: parsed.ad.placement,
          };
        }
        for (const listener of this.listeners) {
          listener(parsed);
        }
      } catch {
        // Ignore malformed native bridge payloads
      }
    };
  }

  private getBridge(): AndroidAdsBridge | undefined {
    if (typeof window === 'undefined') return undefined;
    return (window as unknown as { AndroidAds?: AndroidAdsBridge }).AndroidAds;
  }

  subscribe(listener: AdEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  setBannerVisible(visible: boolean): void {
    if (this.bannerVisible === visible) return;
    this.bannerVisible = visible;
    try {
      const bridge = this.getBridge();
      if (!bridge) return;
      if (visible) {
        bridge.showBanner?.();
      } else {
        bridge.hideBanner?.();
      }
    } catch {
      // Safe no-op in web browser
    }
  }

  recordRunEndedAndMaybeShowInterstitial(isTutorial: boolean): boolean {
    if (isTutorial) return false;
    this.totalEndedRuns += 1;
    this.endedRunsSinceLastInterstitial += 1;
    const now = Date.now();

    if (
      !evaluateInterstitialPacing(
        this.endedRunsSinceLastInterstitial,
        this.lastInterstitialAtMs,
        now,
        this.totalEndedRuns
      )
    ) {
      return false;
    }

    const bridge = this.getBridge();
    if (bridge?.showInterstitial) {
      try {
        const shown = bridge.showInterstitial();
        if (shown) {
          this.endedRunsSinceLastInterstitial = 0;
          this.lastInterstitialAtMs = now;
          return true;
        }
      } catch {
        return false;
      }
    }
    return false;
  }

  triggerMenuTransitionInterstitial(): boolean {
    const now = Date.now();
    if (this.lastInterstitialAtMs > 0 && now - this.lastInterstitialAtMs < 60_000) {
      return false;
    }
    const bridge = this.getBridge();
    if (bridge?.showInterstitial) {
      try {
        const shown = bridge.showInterstitial();
        if (shown) {
          this.lastInterstitialAtMs = now;
          this.endedRunsSinceLastInterstitial = 0;
          return true;
        }
      } catch {
        return false;
      }
    }
    return false;
  }

  showRewardedAd(rewardType: RewardedAdPlacement): boolean {
    const bridge = this.getBridge();
    if (!bridge?.showRewarded) return false;
    try {
      return Boolean(bridge.showRewarded(rewardType));
    } catch {
      return false;
    }
  }

  requestNativeAd(placement: string): NativeAdPayload {
    const bridge = this.getBridge();
    if (bridge?.requestNativeAd) {
      try {
        bridge.requestNativeAd(placement);
      } catch {
        // Fall through to cached or web fallback
      }
    }
    if (this.cachedNativeAd) {
      return this.cachedNativeAd;
    }
    const index =
      Math.abs(
        placement.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
      ) % WEB_NATIVE_SPONSORS.length;
    return {
      ...WEB_NATIVE_SPONSORS[index],
      placement,
    };
  }

  performNativeAdClick(): boolean {
    const bridge = this.getBridge();
    if (!bridge?.performNativeAdClick) return false;
    try {
      bridge.performNativeAdClick();
      return true;
    } catch {
      return false;
    }
  }
}

export const admobManager = new AdMobManager();
