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
  setGameplayActive?: (active: boolean) => void;
  isBannerLoaded?: () => boolean;
  isInterstitialReady?: () => boolean;
  isRewardedReady?: () => boolean;
  isAppOpenReady?: () => boolean;
  isLowRamDevice?: () => boolean;
  getBannerHeightDp?: () => number;
  getCachedNativeAdJson?: () => string | null;
  preloadAllAds?: () => void;
  refreshAllAds?: () => void;
}

export interface AdBridgeEvent {
  type:
    | 'rewarded_earned'
    | 'rewarded_closed'
    | 'rewarded_failed'
    | 'interstitial_closed'
    | 'app_open_closed'
    | 'web_interstitial'
    | 'banner_loaded'
    | 'banner_failed'
    | 'native_loaded'
    | 'native_failed';
  rewardType?: string;
  reason?: string;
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
  appOpen: 'ca-app-pub-3940256099942544/9257395921',
} as const;

const INTERSTITIAL_MIN_COOLDOWN_MS = 45_000;
const REWARDED_GRACE_PERIOD_MS = 60_000;
const NATIVE_ROTATE_INTERVAL_MS = 15_000;
const RUNS_BETWEEN_INTERSTITIALS = 2;

export const WEB_NATIVE_SPONSORS: NativeAdPayload[] = [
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
  {
    id: 'sponsor_seraph_armory',
    headline: 'Solaris Seraph Gear Upgrade',
    body: 'Power up Dash Energy & Coin Magnet in the Sky Armory.',
    cta: 'Open Armory',
    advertiser: 'Zenith Forge Partners',
    starRating: 4.9,
    price: 'Featured',
    isNativeAndroid: false,
    fallbackAction: 'shop',
  },
];

export function evaluateInterstitialPacing(
  endedRunsSinceLastAd: number,
  lastShownAtMs: number,
  nowMs: number = Date.now(),
  totalRunsCompleted: number = 2,
  lastRewardedAtMs: number = 0
): boolean {
  // Never interrupt the very first run so onboarding stays friction-free
  if (totalRunsCompleted <= 1) return false;
  if (endedRunsSinceLastAd < RUNS_BETWEEN_INTERSTITIALS) return false;
  // Give a 60s ad-free grace period after a player voluntarily watches a Rewarded Video
  if (lastRewardedAtMs > 0 && nowMs - lastRewardedAtMs < REWARDED_GRACE_PERIOD_MS) {
    return false;
  }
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
  private nativeBannerLoaded = false;
  private gameplayActive = false;
  private lowRamCached: boolean | null = null;
  private bannerHeightPx = 56;
  private endedRunsSinceLastInterstitial = 0;
  private totalEndedRuns = 0;
  private lastInterstitialAtMs = 0;
  private lastRewardedCompletedAtMs = 0;
  private lastPreloadAtMs = 0;
  private lastNativeRequestAtMs = 0;
  private cachedNativeAd: NativeAdPayload | null = null;

  constructor() {
    this.installWindowCallback();
    this.hydrateFromAndroidBridge();
  }

  private emit(event: AdBridgeEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch {
        // Isolate subscriber errors
      }
    }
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
        if (parsed.type === 'banner_loaded') {
          this.nativeBannerLoaded = true;
        } else if (parsed.type === 'banner_failed') {
          this.nativeBannerLoaded = false;
        } else if (parsed.type === 'native_loaded' && parsed.ad) {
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
        } else if (parsed.type === 'rewarded_earned') {
          this.lastRewardedCompletedAtMs = Date.now();
        } else if (parsed.type === 'native_failed') {
          // Keep any previously loaded ad or let caller use web sponsor cards
        }
        this.emit(parsed);
      } catch {
        // Ignore malformed native bridge payloads
      }
    };
  }

  private getBridge(): AndroidAdsBridge | undefined {
    if (typeof window === 'undefined') return undefined;
    return (window as unknown as { AndroidAds?: AndroidAdsBridge }).AndroidAds;
  }

  private hydrateFromAndroidBridge(): void {
    const bridge = this.getBridge();
    if (!bridge) return;
    try {
      if (bridge.isBannerLoaded?.()) {
        this.nativeBannerLoaded = true;
      }
      const hDp = bridge.getBannerHeightDp?.();
      if (typeof hDp === 'number' && Number.isFinite(hDp) && hDp > 0) {
        this.bannerHeightPx = Math.max(50, Math.min(90, Math.round(hDp)));
      }
      const rawNative = bridge.getCachedNativeAdJson?.();
      if (rawNative && typeof rawNative === 'string') {
        const parsed = JSON.parse(rawNative) as Partial<NativeAdPayload>;
        if (parsed && parsed.headline) {
          this.cachedNativeAd = {
            id: parsed.id || `native_${Date.now()}`,
            headline: parsed.headline || 'Featured Partner Offer',
            body: parsed.body || 'Tap to view details from our sponsor.',
            cta: parsed.cta || 'Open',
            advertiser: parsed.advertiser || 'Sponsored',
            starRating: typeof parsed.starRating === 'number' ? parsed.starRating : undefined,
            price: parsed.price || 'Free',
            iconUrl: parsed.iconUrl,
            isNativeAndroid: true,
            placement: parsed.placement || 'cached',
          };
        }
      }
    } catch {
      // Safe fallback to web sponsor cards
    }
  }

  subscribe(listener: AdEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getReservedBannerHeightPx(): number {
    return this.bannerHeightPx;
  }

  isNativeBannerLoaded(): boolean {
    const bridge = this.getBridge();
    if (bridge?.isBannerLoaded) {
      try {
        this.nativeBannerLoaded = Boolean(bridge.isBannerLoaded());
      } catch {
        // Keep last known value
      }
    }
    return Boolean(bridge && this.nativeBannerLoaded && this.bannerVisible !== false);
  }

  isLowRamDevice(): boolean {
    if (this.lowRamCached !== null) return this.lowRamCached;
    try {
      const bridge = this.getBridge();
      if (bridge?.isLowRamDevice) {
        this.lowRamCached = Boolean(bridge.isLowRamDevice());
        return this.lowRamCached;
      }
      if (typeof navigator !== 'undefined') {
        const nav = navigator as Navigator & { deviceMemory?: number };
        if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 3) {
          this.lowRamCached = true;
          return true;
        }
      }
    } catch {
      // Ignore detection failure
    }
    this.lowRamCached = false;
    return false;
  }

  isGameplayActive(): boolean {
    return this.gameplayActive;
  }

  preloadBannerAndNative(placement: string = 'menu'): void {
    if (this.gameplayActive) return;
    const now = Date.now();
    this.hydrateFromAndroidBridge();
    const minIntervalMs = this.isLowRamDevice() ? 16_000 : 8_000;
    if (now - this.lastPreloadAtMs < minIntervalMs && this.cachedNativeAd) {
      return;
    }
    this.lastPreloadAtMs = now;
    try {
      const bridge = this.getBridge();
      if (!bridge) return;
      if (bridge.preloadAllAds) {
        bridge.preloadAllAds();
      } else {
        bridge.refreshAllAds?.();
        bridge.requestNativeAd?.(placement);
      }
    } catch {
      // Safe no-op
    }
  }

  refreshAllAds(): void {
    this.preloadBannerAndNative('refresh');
  }

  setGameplayActive(active: boolean): void {
    this.gameplayActive = active;
    try {
      this.getBridge()?.setGameplayActive?.(active);
    } catch {
      // Safe no-op in web browser
    }
  }

  recordRewardedCompleted(): void {
    this.lastRewardedCompletedAtMs = Date.now();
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
        this.totalEndedRuns,
        this.lastRewardedCompletedAtMs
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
        // Fall through to web interstitial fallback
      }
    }

    this.endedRunsSinceLastInterstitial = 0;
    this.lastInterstitialAtMs = now;
    this.emit({ type: 'web_interstitial', reason: 'run_ended' });
    return true;
  }

  triggerMenuTransitionInterstitial(): boolean {
    const now = Date.now();
    if (
      this.lastRewardedCompletedAtMs > 0 &&
      now - this.lastRewardedCompletedAtMs < REWARDED_GRACE_PERIOD_MS
    ) {
      return false;
    }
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
        // Fall through to web interstitial fallback
      }
    }

    // In Web preview (no Android bridge) or if native interstitial isn't ready yet, show clean non-blocking sponsor break
    if (this.totalEndedRuns >= 1) {
      this.lastInterstitialAtMs = now;
      this.endedRunsSinceLastInterstitial = 0;
      this.emit({ type: 'web_interstitial', reason: 'menu_transition' });
      return true;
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

  requestNativeAd(placement: string, offsetIndex: number = 0): NativeAdPayload {
    this.hydrateFromAndroidBridge();
    const now = Date.now();
    const bridge = this.getBridge();
    const rotateIntervalMs = this.isLowRamDevice()
      ? NATIVE_ROTATE_INTERVAL_MS * 2
      : NATIVE_ROTATE_INTERVAL_MS;
    if (
      !this.gameplayActive &&
      bridge?.requestNativeAd &&
      (!this.cachedNativeAd || now - this.lastNativeRequestAtMs >= rotateIntervalMs)
    ) {
      this.lastNativeRequestAtMs = now;
      try {
        bridge.requestNativeAd(placement);
      } catch {
        // Fall through to cached or web fallback
      }
    }
    if (this.cachedNativeAd) {
      return this.cachedNativeAd;
    }
    const hash = placement.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const index = Math.abs(hash + offsetIndex) % WEB_NATIVE_SPONSORS.length;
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
