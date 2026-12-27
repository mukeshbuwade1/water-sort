import { isRunningInExpoGo } from 'expo';
import { type ComponentType, createElement, useCallback, useEffect, useMemo, useRef } from 'react';
import type * as GoogleMobileAds from 'react-native-google-mobile-ads';
import type * as LevelPlay from 'unity-levelplay-mediation';

import { resolveAppKey } from '@/ads/ad-units';
import { type AdsEnv } from '@/ads/env';
import { INVALID_UNIT_REASON } from '@/ads/full-screen-slot';
import {
  type FullScreenAdEvent,
  type MobileAdsLoad,
  type NativeBannerProps,
  type NativeConsentInfo,
  type NativeFullScreenAd,
  type NativeMobileAds,
} from '@/ads/types';

type Consent = typeof GoogleMobileAds;
type Lib = typeof LevelPlay;

/**
 * LevelPlay's error codes the game tells apart (LevelPlay Android error codes reference): no ad from
 * any network (509 mediation no fill, 1024 rewarded and 1035 interstitial "no available ad to
 * load"), a missing or invalid ad unit ID (624, 626), and no internet (520).
 */
const NO_FILL_ERROR_CODES: ReadonlySet<number> = new Set([509, 1024, 1035]);
const INVALID_UNIT_ERROR_CODES: ReadonlySet<number> = new Set([624, 626]);
const ERROR_CODE_NO_INTERNET = 520;

/**
 * `reason` strings the game understands (`adFailReasonParam` for analytics, `loadFailureOf` for
 * Add Bottle); else the code.
 */
function reasonOf(error: { errorCode?: number; errorMessage?: string } | null | undefined) {
  if (error?.errorCode === undefined) {
    return undefined;
  }
  if (NO_FILL_ERROR_CODES.has(error.errorCode)) {
    return 'no-fill';
  }
  if (INVALID_UNIT_ERROR_CODES.has(error.errorCode)) {
    return INVALID_UNIT_REASON;
  }
  if (error.errorCode === ERROR_CODE_NO_INTERNET) {
    return 'network-error';
  }
  if (/timed?[ _-]?out/i.test(error.errorMessage ?? '')) {
    return 'timeout';
  }
  return String(error.errorCode);
}

function toConsentInfo(consent: Consent, info: GoogleMobileAds.AdsConsentInfo): NativeConsentInfo {
  return {
    canRequestAds: info.canRequestAds === true,
    privacyOptionsRequired:
      info.privacyOptionsRequirementStatus ===
      consent.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
  };
}

/**
 * Whether the player agreed to the IAB TCF purposes a personalised ad needs: store and access
 * information on a device (1), create a personalised ads profile (3) and select personalised ads (4).
 */
function agreesToPersonalisedAds(choices: GoogleMobileAds.AdsConsentUserChoices): boolean {
  return (
    choices.storeAndAccessInformationOnDevice &&
    choices.createAPersonalisedAdsProfile &&
    choices.selectPersonalisedAds
  );
}

/**
 * The GDPR consent LevelPlay gets. Not `canRequestAds`: that only says the consent steps are done,
 * so it is also true after the player taps "Do not consent". True where GDPR doesn't apply; false
 * until the player has answered, and whenever their choices can't be read.
 */
async function readGdprConsent(
  consent: Consent,
  info: GoogleMobileAds.AdsConsentInfo,
): Promise<boolean> {
  const { AdsConsent, AdsConsentStatus } = consent;
  if (info.status === AdsConsentStatus.NOT_REQUIRED) {
    return true;
  }
  if (info.status !== AdsConsentStatus.OBTAINED) {
    return false;
  }
  try {
    if (!(await AdsConsent.getGdprApplies())) {
      return true;
    }
    return agreesToPersonalisedAds(await AdsConsent.getUserChoices());
  } catch {
    return false;
  }
}

type FullScreenListener = {
  onAdLoaded: () => void;
  onAdLoadFailed: (error: LevelPlay.LevelPlayAdError) => void;
  onAdDisplayed: () => void;
  onAdDisplayFailed: (error: LevelPlay.LevelPlayAdError) => void;
  onAdClosed: () => void;
  onAdRewarded?: () => void;
};

/**
 * Wraps a LevelPlay interstitial or rewarded ad, which holds one listener: this fans its events out
 * to the game's listeners, and reports a show that is not ready as a rejection.
 */
function wrapFullScreenAd(
  ad: {
    setListener(listener: never): void;
    loadAd(): Promise<void>;
    showAd(placement?: string | null): Promise<void>;
    isAdReady(): Promise<boolean>;
  },
  rewarded: boolean,
): NativeFullScreenAd {
  const listeners = new Set<(event: FullScreenAdEvent) => void>();
  const emit = (event: FullScreenAdEvent) => {
    for (const listener of [...listeners]) {
      listener(event);
    }
  };
  const handlers: FullScreenListener = {
    onAdLoaded: () => emit({ type: 'loaded' }),
    onAdLoadFailed: (error) => emit({ type: 'error', phase: 'load', reason: reasonOf(error) }),
    onAdDisplayed: () => emit({ type: 'opened' }),
    onAdDisplayFailed: (error) => emit({ type: 'error', phase: 'show', reason: reasonOf(error) }),
    onAdClosed: () => emit({ type: 'closed' }),
    ...(rewarded ? { onAdRewarded: () => emit({ type: 'earnedReward' }) } : {}),
  };
  ad.setListener(handlers as never);

  return {
    load: () => {
      ad.loadAd().catch((error: unknown) => {
        emit({ type: 'error', phase: 'load', reason: reasonOf(error as { errorCode?: number }) });
      });
    },
    async show() {
      if (!(await ad.isAdReady())) {
        throw Object.assign(new Error('The ad is not ready'), { reason: 'not-ready' });
      }
      await ad.showAd(null);
    },
    addListener(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** LevelPlay's banner view at the fixed 320 x 50 size the game screen reserves for it. */
function createBannerComponent(lib: Lib): ComponentType<NativeBannerProps> {
  const { LevelPlayBannerAdView, LevelPlayAdSize } = lib;

  function LevelPlayBanner({ unitId, onAdLoaded, onAdFailedToLoad }: NativeBannerProps) {
    const viewRef = useRef<LevelPlay.LevelPlayBannerAdViewMethods | null>(null);
    const listener = useMemo(
      () => ({
        onAdLoaded: () => onAdLoaded?.(),
        onAdLoadFailed: (error: LevelPlay.LevelPlayAdError) =>
          onAdFailedToLoad?.({ reason: reasonOf(error) }),
      }),
      [onAdLoaded, onAdFailedToLoad],
    );
    // The banner view loads only when asked to.
    useEffect(() => {
      viewRef.current?.loadAd();
      const view = viewRef.current;
      return () => view?.destroy();
    }, [unitId]);
    const setRef = useCallback((view: LevelPlay.LevelPlayBannerAdViewMethods | null) => {
      viewRef.current = view;
    }, []);

    return createElement(LevelPlayBannerAdView, {
      ref: setRef,
      adUnitId: unitId,
      adSize: LevelPlayAdSize.BANNER,
      placementName: null,
      listener,
      style: { width: '100%', height: '100%' },
    });
  }

  return LevelPlayBanner;
}

/**
 * LevelPlay has no consent form of its own, so Google's UMP form (from
 * `react-native-google-mobile-ads`, used only for `AdsConsent`) collects consent, and the player's
 * choice is passed on to LevelPlay. Every consent read passes it on, including the cached one the
 * game falls back to when the form can't load, so LevelPlay never starts without it.
 */
function createAdapter(lib: Lib, consent: Consent, appKey: string): NativeMobileAds {
  const { AdsConsent } = consent;
  let initialized: Promise<void> | null = null;

  async function passConsentToLevelPlay(
    info: GoogleMobileAds.AdsConsentInfo,
  ): Promise<NativeConsentInfo> {
    await lib.LevelPlayPrivacySettings.setGDPRConsent(await readGdprConsent(consent, info));
    return toConsentInfo(consent, info);
  }

  return {
    async gatherConsent(debugGeography) {
      const options =
        debugGeography === null
          ? {}
          : { debugGeography: consent.AdsConsentDebugGeography[debugGeography] };
      return passConsentToLevelPlay(await AdsConsent.gatherConsent(options));
    },
    getConsentInfo: async () => passConsentToLevelPlay(await AdsConsent.getConsentInfo()),
    showPrivacyOptionsForm: async () =>
      passConsentToLevelPlay(await AdsConsent.showPrivacyOptionsForm()),
    // One start at a time. A failed start is forgotten, so a later call (the player's retry)
    // starts LevelPlay again, as its docs recommend once the connection is back.
    initialize() {
      if (initialized === null) {
        const attempt = new Promise<void>((resolve, reject) => {
          lib.LevelPlay.init(lib.LevelPlayInitRequest.builder(appKey).build(), {
            onInitSuccess: () => resolve(),
            onInitFailed: (error) => reject(new Error(`LevelPlay init failed: ${error.errorCode}`)),
          }).catch(reject);
        });
        initialized = attempt;
        attempt.catch(() => {
          if (initialized === attempt) {
            initialized = null;
          }
        });
      }
      return initialized;
    },
    createInterstitial: (unitId) =>
      wrapFullScreenAd(new lib.LevelPlayInterstitialAd(unitId), false),
    createRewarded: (unitId) => wrapFullScreenAd(new lib.LevelPlayRewardedAd(unitId), true),
    banner: { Component: createBannerComponent(lib), size: 'BANNER' },
  };
}

/**
 * Android: `unity-levelplay-mediation` for the ads and `react-native-google-mobile-ads` for the
 * consent form, both loaded lazily. In Expo Go neither is evaluated, since Expo Go has none of their
 * native code. They load inside `try`, so a missing native module turns into `loadFailed` instead
 * of a crash. Without a valid app key (`EXPO_PUBLIC_LEVELPLAY_APP_KEY`) ads are off
 * (`notConfigured`). Nothing here requests an ad: the controller does that, once consent allows it.
 */
export function loadMobileAds(env: AdsEnv): MobileAdsLoad {
  if (isRunningInExpoGo()) {
    return { native: null, reason: 'expoGo' };
  }
  const appKey = resolveAppKey(env);
  if (appKey === null) {
    return { native: null, reason: 'notConfigured' };
  }
  try {
    /* eslint-disable @typescript-eslint/no-require-imports -- loaded lazily so Expo Go never evaluates them, and a load failure is caught */
    const lib = require('unity-levelplay-mediation') as Lib;
    const consent = require('react-native-google-mobile-ads') as Consent;
    /* eslint-enable @typescript-eslint/no-require-imports */
    return { native: createAdapter(lib, consent, appKey), reason: null };
  } catch {
    return { native: null, reason: 'loadFailed' };
  }
}
