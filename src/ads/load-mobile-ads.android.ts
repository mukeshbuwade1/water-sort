import { isRunningInExpoGo } from 'expo';
import { type ComponentType, createElement } from 'react';
import type * as GoogleMobileAds from 'react-native-google-mobile-ads';

import {
  type FullScreenAdEvent,
  type MobileAdsLoad,
  type NativeBannerProps,
  type NativeConsentInfo,
  type NativeFullScreenAd,
  type NativeMobileAds,
} from '@/ads/types';

type Lib = typeof GoogleMobileAds;

/** An event as the package reports it: an ERROR may lack a phase. */
type RawAdEvent =
  | Exclude<FullScreenAdEvent, { type: 'error' }>
  | { type: 'error'; phase: 'load' | 'show' | null; reason: string | undefined };

type Emit = (event: RawAdEvent) => void;

/** The `reason` of an ad error payload, when it has a string one. */
function reasonOf(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'reason' in error) {
    const { reason } = error;
    return typeof reason === 'string' ? reason : undefined;
  }
  return undefined;
}

/** The `phase` of an ad error payload, when it has a valid one. */
function phaseOf(error: unknown): 'load' | 'show' | null {
  if (typeof error === 'object' && error !== null && 'phase' in error) {
    const { phase } = error;
    return phase === 'load' || phase === 'show' ? phase : null;
  }
  return null;
}

function errorEvent(error: unknown): RawAdEvent {
  return { type: 'error', phase: phaseOf(error), reason: reasonOf(error) };
}

function toConsentInfo(lib: Lib, info: GoogleMobileAds.AdsConsentInfo): NativeConsentInfo {
  return {
    canRequestAds: info.canRequestAds === true,
    privacyOptionsRequired:
      info.privacyOptionsRequirementStatus ===
      lib.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  };
}

/**
 * Wraps an interstitial or rewarded ad, whose `subscribe` adds its format's listeners. An ERROR
 * without a phase counts as a show failure while a show is pending, else as a load failure.
 */
function wrapFullScreenAd(
  ad: { load(): void; show(): Promise<void> },
  subscribe: (emit: Emit) => (() => void)[],
): NativeFullScreenAd {
  let isShowPending = false;

  return {
    load: () => ad.load(),
    async show() {
      isShowPending = true;
      try {
        await ad.show();
      } catch (error: unknown) {
        isShowPending = false;
        throw error;
      }
    },
    addListener(listener) {
      const unsubscribers = subscribe((event) => {
        if (event.type === 'error') {
          const phase = event.phase ?? (isShowPending ? 'show' : 'load');
          isShowPending = false;
          listener({ type: 'error', phase, reason: event.reason });
          return;
        }
        if (event.type === 'closed') {
          isShowPending = false;
        }
        listener(event);
      });
      return () => {
        for (const unsubscribe of unsubscribers) {
          unsubscribe();
        }
      };
    },
  };
}

function createInterstitial(lib: Lib, unitId: string): NativeFullScreenAd {
  const ad = lib.InterstitialAd.createForAdRequest(unitId);
  const { AdEventType } = lib;
  return wrapFullScreenAd(ad, (emit) => [
    ad.addAdEventListener(AdEventType.LOADED, () => emit({ type: 'loaded' })),
    ad.addAdEventListener(AdEventType.OPENED, () => emit({ type: 'opened' })),
    ad.addAdEventListener(AdEventType.CLOSED, () => emit({ type: 'closed' })),
    ad.addAdEventListener(AdEventType.ERROR, (error) => emit(errorEvent(error))),
  ]);
}

/** A rewarded ad reports LOADED through `RewardedAdEventType`: its `AdEventType.LOADED` throws. */
function createRewarded(lib: Lib, unitId: string): NativeFullScreenAd {
  const ad = lib.RewardedAd.createForAdRequest(unitId);
  const { AdEventType, RewardedAdEventType } = lib;
  return wrapFullScreenAd(ad, (emit) => [
    ad.addAdEventListener(RewardedAdEventType.LOADED, () => emit({ type: 'loaded' })),
    ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => emit({ type: 'earnedReward' })),
    ad.addAdEventListener(AdEventType.OPENED, () => emit({ type: 'opened' })),
    ad.addAdEventListener(AdEventType.CLOSED, () => emit({ type: 'closed' })),
    ad.addAdEventListener(AdEventType.ERROR, (error) => emit(errorEvent(error))),
  ]);
}

/** The package's banner, with its callbacks narrowed to what the game uses. */
function createBannerComponent(lib: Lib): ComponentType<NativeBannerProps> {
  const { BannerAd } = lib;

  function AdMobBanner({ unitId, size, onAdLoaded, onAdFailedToLoad }: NativeBannerProps) {
    return createElement(BannerAd, {
      unitId,
      size,
      onAdLoaded: () => onAdLoaded?.(),
      onAdFailedToLoad: (error: unknown) => onAdFailedToLoad?.({ reason: reasonOf(error) }),
    });
  }

  return AdMobBanner;
}

/** The adapter over the package's v17 classic API (Technical plan section 2). */
function createAdapter(lib: Lib): NativeMobileAds {
  const { AdsConsent } = lib;
  return {
    async gatherConsent(debugGeography) {
      const options =
        debugGeography === null
          ? {}
          : { debugGeography: lib.AdsConsentDebugGeography[debugGeography] };
      return toConsentInfo(lib, await AdsConsent.gatherConsent(options));
    },
    getConsentInfo: async () => toConsentInfo(lib, await AdsConsent.getConsentInfo()),
    showPrivacyOptionsForm: async () =>
      toConsentInfo(lib, await AdsConsent.showPrivacyOptionsForm()),
    async initialize() {
      await lib.MobileAds().initialize();
    },
    createInterstitial: (unitId) => createInterstitial(lib, unitId),
    createRewarded: (unitId) => createRewarded(lib, unitId),
    banner: { Component: createBannerComponent(lib), size: lib.BannerAdSize.BANNER },
    testUnitIds: {
      banner: lib.TestIds.BANNER,
      interstitial: lib.TestIds.INTERSTITIAL,
      rewarded: lib.TestIds.REWARDED,
    },
  };
}

/**
 * Android: `react-native-google-mobile-ads`, loaded lazily. In Expo Go no module of the package is
 * evaluated at all, since Expo Go has none of its native code. The package loads inside `try`, so
 * a missing native module turns into `loadFailed` instead of a crash. Nothing here requests an ad:
 * the controller does that, and only once consent allows it.
 */
export function loadMobileAds(): MobileAdsLoad {
  if (isRunningInExpoGo()) {
    return { native: null, reason: 'expoGo' };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily so Expo Go never evaluates it, and a load failure is caught
    const lib = require('react-native-google-mobile-ads') as Lib;
    return { native: createAdapter(lib), reason: null };
  } catch {
    return { native: null, reason: 'loadFailed' };
  }
}
