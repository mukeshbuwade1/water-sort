import { type AdsController, createAdsController } from '@/ads/ads-controller';
import { type AdsEnv } from '@/ads/env';
import { type InterstitialSettings } from '@/ads/interstitial-policy';
import {
  type ConsentDebugGeography,
  type FullScreenAdEvent,
  type MobileAdsLoad,
  type NativeConsentInfo,
  type NativeFullScreenAd,
  type NativeMobileAds,
} from '@/ads/types';

/**
 * A fake `react-native-google-mobile-ads` adapter and a controller wired to it, with fake time.
 * Tests use Jest's fake timers, so the open timeout runs only when they advance them.
 */

export const EMPTY_ENV: AdsEnv = {
  EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID: undefined,
  EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: undefined,
  EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: undefined,
  EXPO_PUBLIC_ADMOB_CONSENT_DEBUG_GEOGRAPHY: undefined,
};

/** The remote-settings defaults: every 3 levels, from level 6, at least 180 s apart. */
export const DEFAULT_INTERSTITIAL_SETTINGS: InterstitialSettings = {
  interstitialEveryNLevels: 3,
  firstInterstitialLevel: 6,
  interstitialMinSeconds: 180,
};

export const TEST_UNIT_IDS = {
  banner: 'test-banner-id',
  interstitial: 'test-interstitial-id',
  rewarded: 'test-rewarded-id',
} as const;

export const CONSENT_GRANTED: NativeConsentInfo = {
  canRequestAds: true,
  privacyOptionsRequired: false,
};

export const CONSENT_DENIED: NativeConsentInfo = {
  canRequestAds: false,
  privacyOptionsRequired: true,
};

/** A full-screen ad whose events the test emits. `show()` resolves unless told otherwise. */
export class FakeFullScreenAd implements NativeFullScreenAd {
  loadCalls = 0;
  showCalls = 0;
  showBehaviour: 'resolve' | 'reject' | 'throw' = 'resolve';
  constructor(readonly unitId: string) {}
  private readonly listeners = new Set<(event: FullScreenAdEvent) => void>();

  load(): void {
    this.loadCalls += 1;
  }

  show(): Promise<void> {
    this.showCalls += 1;
    if (this.showBehaviour === 'throw') {
      throw new Error('destroyed');
    }
    if (this.showBehaviour === 'reject') {
      return Promise.reject(Object.assign(new Error('not loaded'), { reason: 'internal-error' }));
    }
    return Promise.resolve();
  }

  addListener(listener: (event: FullScreenAdEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  emit(event: FullScreenAdEvent): void {
    for (const listener of [...this.listeners]) {
      listener(event);
    }
  }
}

function FakeBanner() {
  return null;
}

export type FakeNative = NativeMobileAds & {
  gatherConsent: jest.Mock<Promise<NativeConsentInfo>, [ConsentDebugGeography | null]>;
  getConsentInfo: jest.Mock<Promise<NativeConsentInfo>, []>;
  showPrivacyOptionsForm: jest.Mock<Promise<NativeConsentInfo>, []>;
  initialize: jest.Mock<Promise<void>, []>;
  createInterstitial: jest.Mock<FakeFullScreenAd, [string]>;
  createRewarded: jest.Mock<FakeFullScreenAd, [string]>;
};

/** A fake adapter that grants consent, initializes and creates fake ads, all by default. */
export function createFakeNative(): FakeNative {
  return {
    gatherConsent: jest.fn((_debugGeography: ConsentDebugGeography | null) =>
      Promise.resolve(CONSENT_GRANTED),
    ),
    getConsentInfo: jest.fn(() => Promise.resolve(CONSENT_GRANTED)),
    showPrivacyOptionsForm: jest.fn(() => Promise.resolve(CONSENT_GRANTED)),
    initialize: jest.fn(() => Promise.resolve()),
    createInterstitial: jest.fn((unitId: string) => new FakeFullScreenAd(unitId)),
    createRewarded: jest.fn((unitId: string) => new FakeFullScreenAd(unitId)),
    banner: { Component: FakeBanner, size: 'BANNER' },
    testUnitIds: TEST_UNIT_IDS,
  };
}

type HarnessOptions = {
  native?: FakeNative;
  load?: () => MobileAdsLoad;
  isDev?: boolean;
  env?: AdsEnv;
  settings?: InterstitialSettings;
  noAds?: boolean;
};

export type AdsHarness = {
  controller: AdsController;
  native: FakeNative;
  load: jest.Mock<MobileAdsLoad, []>;
  logEvent: jest.Mock;
  warn: jest.Mock<void, [string, string]>;
  getSettings: jest.Mock<InterstitialSettings, []>;
  /** Changes what `getSettings` returns from the next call on. */
  setSettings(settings: InterstitialSettings): void;
  setNoAds(noAds: boolean): void;
  /** Moves the controller's clock (not the timers) forward. */
  advanceClock(ms: number): void;
  /** The interstitial the controller created (the first one). */
  interstitial(): FakeFullScreenAd;
  rewarded(): FakeFullScreenAd;
};

export function createHarness(options: HarnessOptions = {}): AdsHarness {
  const native = options.native ?? createFakeNative();
  let settings = options.settings ?? DEFAULT_INTERSTITIAL_SETTINGS;
  let noAds = options.noAds ?? false;
  let now = 1_000_000;
  const load = jest.fn(options.load ?? ((): MobileAdsLoad => ({ native, reason: null })));
  const logEvent = jest.fn();
  const warn = jest.fn<void, [string, string]>();
  const getSettings = jest.fn(() => settings);
  const controller = createAdsController({
    load,
    isDev: options.isDev ?? true,
    env: options.env ?? EMPTY_ENV,
    getSettings,
    isNoAds: () => noAds,
    now: () => now,
    logEvent,
    warn,
    setTimeout: (callback, ms) => setTimeout(callback, ms),
    clearTimeout: (handle) => clearTimeout(handle),
  });

  function firstAd(mock: jest.Mock<FakeFullScreenAd, [string]>): FakeFullScreenAd {
    const result = mock.mock.results[0];
    if (result === undefined || result.type !== 'return') {
      throw new Error('no ad object was created');
    }
    return result.value;
  }

  return {
    controller,
    native,
    load,
    logEvent,
    warn,
    getSettings,
    setSettings(next) {
      settings = next;
    },
    setNoAds(next) {
      noAds = next;
    },
    advanceClock(ms) {
      now += ms;
    },
    interstitial: () => firstAd(native.createInterstitial),
    rewarded: () => firstAd(native.createRewarded),
  };
}

/** Lets pending promise callbacks run (works with Jest's fake timers). */
export async function flush(): Promise<void> {
  for (let index = 0; index < 10; index += 1) {
    await Promise.resolve();
  }
}

/** Starts the controller, lets consent and `initialize()` settle, and loads both ads. */
export async function startWithLoadedAds(harness: AdsHarness): Promise<void> {
  harness.controller.start();
  await flush();
  harness.interstitial().emit({ type: 'loaded' });
  harness.rewarded().emit({ type: 'loaded' });
}

/** The params of every `logEvent` call with this name. */
export function loggedParams(harness: AdsHarness, name: string): unknown[] {
  return harness.logEvent.mock.calls
    .filter((call: unknown[]) => call[0] === name)
    .map((call: unknown[]) => call[1]);
}
