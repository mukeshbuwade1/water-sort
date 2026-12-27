import { type ComponentType } from 'react';

/**
 * The adapter over the ad network SDK (Unity LevelPlay) that the ads controller uses, and the ads
 * state. Only the Android loader builds an adapter; everything else sees `null` and a reason.
 */

export type AdFormat = 'banner' | 'interstitial' | 'rewarded';

/** A full-screen format: the two the controller loads, shows and paces. */
export type FullScreenFormat = Exclude<AdFormat, 'banner'>;

/** A consent geography the consent flow can be told to pretend, in development builds only. */
export type ConsentDebugGeography = 'EEA' | 'REGULATED_US_STATE' | 'OTHER';

export type NativeConsentInfo = { canRequestAds: boolean; privacyOptionsRequired: boolean };

export type FullScreenAdEvent =
  | { type: 'loaded' }
  | { type: 'opened' }
  | { type: 'closed' }
  | { type: 'earnedReward' }
  | { type: 'error'; phase: 'load' | 'show'; reason: string | undefined };

export type NativeFullScreenAd = {
  load(): void;
  /** Rejects when not loaded, already showing, or the platform declines. */
  show(): Promise<void>;
  /** Returns an unsubscribe function. */
  addListener(listener: (event: FullScreenAdEvent) => void): () => void;
};

export type NativeBannerProps = {
  unitId: string;
  size: string;
  onAdLoaded?: () => void;
  onAdFailedToLoad?: (error: { reason?: string }) => void;
};

export type NativeMobileAds = {
  gatherConsent(debugGeography: ConsentDebugGeography | null): Promise<NativeConsentInfo>;
  getConsentInfo(): Promise<NativeConsentInfo>;
  showPrivacyOptionsForm(): Promise<NativeConsentInfo>;
  initialize(): Promise<void>;
  createInterstitial(unitId: string): NativeFullScreenAd;
  createRewarded(unitId: string): NativeFullScreenAd;
  /** The package's banner component and its size name. */
  banner: { Component: ComponentType<NativeBannerProps>; size: string };
};

/**
 * Why there is no ads adapter: switched off for this build (`disabled`, see `areAdsEnabled`), no
 * valid app key in this build (`notConfigured`), Expo Go, not Android, or the package failed to
 * load.
 */
export type MobileAdsUnavailableReason =
  'disabled' | 'notConfigured' | 'expoGo' | 'unsupportedPlatform' | 'loadFailed';

export type MobileAdsLoad =
  { native: NativeMobileAds; reason: null } | { native: null; reason: MobileAdsUnavailableReason };

/**
 * A full-screen ad's status: no ad object (`unavailable`), not loaded (`idle`), loading, loaded
 * (`ready`) or on screen (`showing`).
 */
export type FullScreenStatus = 'unavailable' | 'idle' | 'loading' | 'ready' | 'showing';

/**
 * Why a full-screen ad's last load failed: the ad network answered with no ad (`noFill`), the
 * build's ad unit is wrong (`config`), or the ad network could not be reached (`unreachable`:
 * offline, an ad blocker, a private DNS, or any other error).
 */
export type LoadFailure = 'noFill' | 'config' | 'unreachable';

/**
 * Whether a rewarded ad can show now, and if not, why not, for an offer that must explain itself
 * (Add Bottle): loaded (`ready`), on screen (`showing`), starting up or loading (`loading`), not
 * asked for yet (`idle`), the ad network had no ad (`noFill`), ads could not be reached
 * (`unreachable`: offline, an ad blocker, a private DNS, the SDK failed to start, or no consent),
 * or this build has no rewarded ads at all (`off`).
 */
export type RewardedAvailability =
  'ready' | 'showing' | 'loading' | 'idle' | 'noFill' | 'unreachable' | 'off';

/** The ads state components read. The snapshot object is replaced only when a value changes. */
export type AdsState = Readonly<{
  /** `unavailable`: no adapter; `pending`: not initialized yet; then `initialized` or `failed`. */
  sdk: 'unavailable' | 'pending' | 'initialized' | 'failed';
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
  bannerUnitId: string | null;
  interstitial: FullScreenStatus;
  rewarded: FullScreenStatus;
  rewardedAvailability: RewardedAvailability;
  isFullScreenAdShowing: boolean;
}>;

/** The banner under every screen: the package's component, its size and the unit ID. */
export type BannerAdHandle = Readonly<{
  Component: ComponentType<NativeBannerProps>;
  size: string;
  unitId: string;
}>;

/**
 * Where a rewarded ad was offered: x2 COINS, FREE HEART, the Shop's FREE COINS card, or the game
 * screen's Add Bottle, Undo and Hint.
 */
export type RewardedPlacement =
  'double_coins' | 'free_heart' | 'shop_coins' | 'add_bottle' | 'undo' | 'hint';

export type RewardedRequest = {
  placement: RewardedPlacement;
  /** What the reward pays: coins for `double_coins` and `shop_coins`, 1 heart for `free_heart`, 1 bottle for `add_bottle`, 1 undo for `undo`, 1 hint for `hint`. */
  amount: number;
  /**
   * Runs once, on the first EARNED_REWARD of this show: the only place a reward is granted. Usually
   * before `onClosed(true)`, which confirms it to the player. `isLate` is true when the reward came
   * after the show had ended (`onClosed(false)` already ran: it closed first, or opened after the
   * open timeout), so `onEarned` must confirm it itself, as `onClosed(true)` would have.
   */
  onEarned: (isLate: boolean) => void;
  /** Runs once, when the show ends: closed, failed or timed out. */
  onClosed: (earned: boolean) => void;
};
