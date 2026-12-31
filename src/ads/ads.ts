import { createAdsController } from '@/ads/ads-controller';
import { type AdsEnv, readAdsEnabled, readAdsEnv } from '@/ads/env';
import { loadMobileAds } from '@/ads/load-mobile-ads';
import { readPacing, writePacing } from '@/ads/pacing-storage';
import {
  type AdsState,
  type BannerAdHandle,
  type MobileAdsLoad,
  type RewardedAvailability,
  type RewardedRequest,
} from '@/ads/types';
import { logEvent } from '@/analytics/analytics';
import { reportWarning } from '@/monitoring';
import { getPlayerSnapshot } from '@/player/store';
import { getRemoteSettings } from '@/remote-settings';

/**
 * Whether this build shows ads (`EXPO_PUBLIC_ADS_ENABLED=true`). When off, the controller never
 * loads the ads package: no consent form, no SDK start and no ad requests, every ad format is
 * unavailable, and the No Ads offers are hidden.
 */
export const ADS_ENABLED = readAdsEnabled();

function loadAdsSwitchedOff(_env: AdsEnv): MobileAdsLoad {
  return { native: null, reason: 'disabled' };
}

/**
 * The app's one ads controller. Creating it calls nothing native and starts no async work: the
 * adapter loads, and consent is gathered, only when `startAds()` runs.
 */
const controller = createAdsController({
  load: ADS_ENABLED ? loadMobileAds : loadAdsSwitchedOff,
  isDev: __DEV__,
  env: readAdsEnv(),
  getSettings: getRemoteSettings,
  isNoAds: () => getPlayerSnapshot().noAds,
  loadPacing: readPacing,
  savePacing: writePacing,
  now: () => Date.now(),
  logEvent,
  warn: reportWarning,
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) => clearTimeout(handle),
});

/**
 * Starts ads in the background, once: gathers consent (Google's consent form, when required),
 * then starts the ads SDK if consent allows ads. It returns at once, never throws, and nothing
 * waits on it. In Expo Go, on iOS and on web, ads stay off.
 */
export function startAds(): void {
  controller.start();
}

/** Loads the rewarded ad, and the interstitial unless the player has No Ads, when they are idle. */
export function ensureFullScreenAdsLoaded(): void {
  controller.ensureFullScreenAdsLoaded();
}

/** A level was won: it may earn an interstitial, which stays due until one opens. */
export function countCompletedLevel(completedLevel: number): void {
  controller.countCompletedLevel(completedLevel);
}

/**
 * A break between levels (NEXT LEVEL, a result's Home, PLAY): shows the earned interstitial when
 * the gap allows and one is loaded, and runs `onContinue(true)` exactly once, after it closes (or
 * fails, or does not open in time). Otherwise it runs `onContinue(false)`: at once, before returning
 * (none due, none loaded, ads off or No Ads), or, with `maxWaitMs`, once a loading ad has not arrived
 * in that time.
 */
export function continueWithInterstitial(
  onContinue: (interstitialShown: boolean) => void,
  maxWaitMs = 0,
): void {
  controller.continueWithInterstitial(onContinue, maxWaitMs);
}

/**
 * How long PLAY waits for a due interstitial that is still loading, such as right after the app
 * opens. Without it, closing the app on every result and tapping PLAY at once would put the ad off.
 */
export const PLAY_AD_WAIT_MS = 3000;

/**
 * Shows the rewarded ad for an offer. Returns false, calling nothing, when none is loaded or ads
 * cannot be requested. No Ads does not block it.
 */
export function showRewarded(request: RewardedRequest): boolean {
  return controller.showRewarded(request);
}

/**
 * For an offer the player asked for whose ad could not show (Add Bottle's Try again): gathers
 * consent again when there is none, starts the ads SDK again when it failed to start, else loads
 * the rewarded ad. Never throws.
 */
export function retryRewardedAd(): void {
  controller.retryRewarded();
}

/** Opens the privacy options (consent) form and applies the new consent. Never rejects. */
export function showPrivacyOptions(): Promise<void> {
  return controller.showPrivacyOptions();
}

export function getAdsState(): AdsState {
  return controller.getState();
}

/** The rewarded ad's availability now (`RewardedAvailability`). */
export function getRewardedAvailability(): RewardedAvailability {
  return controller.getState().rewardedAvailability;
}

/** Calls `listener` with the rewarded ad's availability each time it changes. Returns unsubscribe. */
export function subscribeRewardedAvailability(
  listener: (availability: RewardedAvailability) => void,
): () => void {
  let last = getRewardedAvailability();
  return controller.subscribe(() => {
    const next = getRewardedAvailability();
    if (next !== last) {
      last = next;
      listener(next);
    }
  });
}

export function subscribeAds(listener: () => void): () => void {
  return controller.subscribe(listener);
}

/**
 * The banner when ads can be requested, the player does not have No Ads and the build has a banner
 * unit ID; else null. The same object until it changes.
 */
export function getBanner(): BannerAdHandle | null {
  return controller.getBanner();
}

/** Logs the banner's `ad_shown`; the banner hook calls it on each banner view's first load. */
export function reportBannerLoaded(): void {
  controller.reportBannerLoaded();
}

/**
 * Logs the banner's `ad_failed`, and warns once per session with the reason; the banner hook calls
 * it when a banner view fails before anything loaded.
 */
export function reportBannerFailed(reason: string | undefined): void {
  controller.reportBannerFailed(reason);
}
