import { type AdsEnv } from '@/ads/env';
import { type TimeoutHandle } from '@/ads/full-screen-slot';
import { type InterstitialSettings, type SavedPacing } from '@/ads/interstitial-policy';
import {
  type AdsState,
  type BannerAdHandle,
  type MobileAdsLoad,
  type RewardedRequest,
} from '@/ads/types';
import { type logEvent } from '@/analytics/analytics';

/** The ads controller's dependencies and its interface (`createAdsController`). */

export type AdsControllerDeps = {
  /** Builds the adapter from the build's ads environment (the SDK key). */
  load: (env: AdsEnv) => MobileAdsLoad;
  /** `__DEV__`: the consent debug geography is honoured. */
  isDev: boolean;
  /** The raw strings from `src/ads/env.ts`. */
  env: AdsEnv;
  /** Read at each won level and break, never earlier. */
  getSettings: () => InterstitialSettings;
  isNoAds: () => boolean;
  /** The interstitial pacing an earlier session saved, and saving it. */
  loadPacing: () => Promise<SavedPacing>;
  savePacing: (pacing: SavedPacing) => void;
  now: () => number;
  logEvent: typeof logEvent;
  warn: (message: string, detail: string) => void;
  setTimeout: (callback: () => void, ms: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
};

/** COMPLETED!'s continuation; `interstitialShown` is true once `show()` was called for the break. */
export type OnContinue = (interstitialShown: boolean) => void;

/** The ads controller. Call its functions as methods: `controller.start()`. */
export type AdsController = {
  /** Loads the adapter, gathers consent, then initializes the SDK. Once; never throws. */
  start(): void;
  getState(): AdsState;
  subscribe(listener: () => void): () => void;
  /** The banner to render, or null. The same object until it changes. */
  getBanner(): BannerAdHandle | null;
  ensureFullScreenAdsLoaded(): void;
  /** A level was won: it may earn an interstitial for the next break. */
  countCompletedLevel(completedLevel: number): void;
  /**
   * `onContinue(true)` once an interstitial's `show()` was called for this break, else `false`.
   * With `maxWaitMs`, a due interstitial that is still loading (or ads still starting) is waited
   * for up to that long.
   */
  continueWithInterstitial(onContinue: OnContinue, maxWaitMs?: number): void;
  showRewarded(request: RewardedRequest): boolean;
  /**
   * The player asked for a rewarded ad that could not show: when there is no consent or the SDK
   * failed to start, runs the start-up again (consent, then the SDK), else loads the rewarded ad
   * when idle. Does nothing while consent or the SDK is still starting. Never throws.
   */
  retryRewarded(): void;
  /** Never rejects. */
  showPrivacyOptions(): Promise<void>;
  reportBannerLoaded(): void;
  reportBannerFailed(reason: string | undefined): void;
};
