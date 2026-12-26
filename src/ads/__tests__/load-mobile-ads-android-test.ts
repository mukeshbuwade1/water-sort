import { EMPTY_ENV, FULL_ENV } from '@/ads/__fixtures__/ads-harness';
import {
  type GoogleMobileAdsMock,
  mockGoogleMobileAds,
} from '@/ads/__fixtures__/google-mobile-ads-mock';
import { type AdsEnv } from '@/ads/env';
import type * as LoaderModule from '@/ads/load-mobile-ads.android';
import { type FullScreenAdEvent, type NativeMobileAds } from '@/ads/types';

/** How often the package mock factories ran, and whether requiring LevelPlay fails. */
const mockPackage = { runs: 0, fail: false };

jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn() }));

const ENV: AdsEnv = { ...FULL_ENV, EXPO_PUBLIC_LEVELPLAY_APP_KEY: '85460dcd' };

/** A fake LevelPlay interstitial or rewarded ad: its one listener, and the calls made to it. */
class MockAd {
  static instances: MockAd[] = [];

  static first(): MockAd {
    const [first] = MockAd.instances;
    if (first === undefined) {
      throw new Error('no ad was created');
    }
    return first;
  }

  listener: Record<string, (...args: unknown[]) => void> = {};
  ready = true;
  readonly loadAd = jest.fn(() => Promise.resolve());
  readonly showAd = jest.fn(() => Promise.resolve());
  readonly isAdReady = jest.fn(() => Promise.resolve(this.ready));

  constructor(readonly adUnitId: string) {
    MockAd.instances.push(this);
  }

  setListener(listener: Record<string, (...args: unknown[]) => void>) {
    this.listener = listener;
  }
}

jest.mock('unity-levelplay-mediation', () => {
  mockPackage.runs += 1;
  if (mockPackage.fail) {
    throw new Error("TurboModuleRegistry.getEnforcing(...): 'LevelPlayMediation' not found");
  }
  return {
    LevelPlay: { init: jest.fn() },
    LevelPlayInitRequest: { builder: (appKey: string) => ({ build: () => ({ appKey }) }) },
    LevelPlayPrivacySettings: { setGDPRConsent: jest.fn(() => Promise.resolve()) },
    LevelPlayInterstitialAd: class extends MockAd {},
    LevelPlayRewardedAd: class extends MockAd {},
    LevelPlayAdSize: { BANNER: { width: 320, height: 50 } },
    LevelPlayBannerAdView: function LevelPlayBannerAdView() {
      return null;
    },
  };
});

jest.mock('react-native-google-mobile-ads', () => mockGoogleMobileAds());

type PackageMock = {
  LevelPlay: { init: jest.Mock };
  LevelPlayPrivacySettings: { setGDPRConsent: jest.Mock };
};

function setup({ expoGo = false, fail = false } = {}) {
  jest.resetModules();
  mockPackage.runs = 0;
  mockPackage.fail = fail;
  MockAd.instances = [];
  jest
    .requireMock<{ isRunningInExpoGo: jest.Mock }>('expo')
    .isRunningInExpoGo.mockReturnValue(expoGo);
  const { loadMobileAds } = jest.requireActual<typeof LoaderModule>(
    '@/ads/load-mobile-ads.android',
  );
  return { loadMobileAds };
}

function loadAdapter() {
  const { loadMobileAds } = setup();
  const result = loadMobileAds(ENV);
  if (result.native === null) {
    throw new Error(`expected an adapter, got ${result.reason}`);
  }
  return {
    native: result.native,
    lib: jest.requireMock<PackageMock>('unity-levelplay-mediation'),
    consent: jest.requireMock<GoogleMobileAdsMock>('react-native-google-mobile-ads'),
  };
}

describe('loadMobileAds on Android (AC-5)', () => {
  it('is expoGo in Expo Go, without evaluating the packages', () => {
    const { loadMobileAds } = setup({ expoGo: true });
    expect(loadMobileAds(ENV)).toEqual({ native: null, reason: 'expoGo' });
    expect(mockPackage.runs).toBe(0);
  });

  it('is notConfigured without a valid app key, without evaluating the packages', () => {
    const { loadMobileAds } = setup();
    expect(loadMobileAds(EMPTY_ENV)).toEqual({ native: null, reason: 'notConfigured' });
    expect(loadMobileAds({ ...ENV, EXPO_PUBLIC_LEVELPLAY_APP_KEY: 'x' })).toEqual({
      native: null,
      reason: 'notConfigured',
    });
    expect(mockPackage.runs).toBe(0);
  });

  it('is loadFailed when requiring LevelPlay throws', () => {
    const { loadMobileAds } = setup({ fail: true });
    expect(loadMobileAds(ENV)).toEqual({ native: null, reason: 'loadFailed' });
  });

  it('builds the adapter without starting the SDK or requesting anything', () => {
    const { native, lib, consent } = loadAdapter();
    expect(native.banner.size).toBe('BANNER');
    expect(lib.LevelPlay.init).not.toHaveBeenCalled();
    expect(consent.AdsConsent.gatherConsent).not.toHaveBeenCalled();
    expect(MockAd.instances).toHaveLength(0);
  });
});

describe('starting the SDK', () => {
  it('starts LevelPlay once with the app key and resolves on success', async () => {
    const { native, lib } = loadAdapter();
    lib.LevelPlay.init.mockImplementation(
      (_request: unknown, listener: { onInitSuccess: () => void }) => {
        listener.onInitSuccess();
        return Promise.resolve();
      },
    );
    await native.initialize();
    await native.initialize();
    expect(lib.LevelPlay.init).toHaveBeenCalledTimes(1);
    expect(lib.LevelPlay.init.mock.calls[0]?.[0]).toEqual({ appKey: '85460dcd' });
  });

  it('rejects when LevelPlay reports an init failure', async () => {
    const { native, lib } = loadAdapter();
    lib.LevelPlay.init.mockImplementation(
      (_request: unknown, listener: { onInitFailed: (error: unknown) => void }) => {
        listener.onInitFailed({ errorCode: 601, errorMessage: 'bad key' });
        return Promise.resolve();
      },
    );
    await expect(native.initialize()).rejects.toThrow('601');
  });

  it('rejects when init itself throws', async () => {
    const { native, lib } = loadAdapter();
    lib.LevelPlay.init.mockRejectedValue(new Error('no module'));
    await expect(native.initialize()).rejects.toThrow('no module');
  });
});

describe('the full-screen ad adapters', () => {
  function events(ad: ReturnType<NativeMobileAds['createInterstitial']>): FullScreenAdEvent[] {
    const seen: FullScreenAdEvent[] = [];
    ad.addListener((event) => seen.push(event));
    return seen;
  }

  it('loads an interstitial with its unit ID and maps its events', () => {
    const { native } = loadAdapter();
    const ad = native.createInterstitial('unit-a');
    const mock = MockAd.first();
    expect(mock.adUnitId).toBe('unit-a');
    const seen = events(ad);
    ad.load();
    expect(mock.loadAd).toHaveBeenCalledTimes(1);
    mock.listener.onAdLoaded?.({});
    mock.listener.onAdDisplayed?.({});
    mock.listener.onAdClosed?.({});
    mock.listener.onAdLoadFailed?.({ errorCode: 509, errorMessage: 'secret details' });
    mock.listener.onAdDisplayFailed?.({ errorCode: 520 }, {});
    expect(seen).toEqual([
      { type: 'loaded' },
      { type: 'opened' },
      { type: 'closed' },
      { type: 'error', phase: 'load', reason: 'no-fill' },
      { type: 'error', phase: 'show', reason: 'network-error' },
    ]);
  });

  it('maps a timeout message and leaves other codes as their number', () => {
    const { native } = loadAdapter();
    const seen = events(native.createInterstitial('unit-a'));
    const mock = MockAd.first();
    mock.listener.onAdLoadFailed?.({ errorCode: 1, errorMessage: 'Request timed out' });
    mock.listener.onAdLoadFailed?.({ errorCode: 5, errorMessage: 'other' });
    expect(seen).toEqual([
      { type: 'error', phase: 'load', reason: 'timeout' },
      { type: 'error', phase: 'load', reason: '5' },
    ]);
  });

  it('reports a load that rejects as a load error', async () => {
    const { native } = loadAdapter();
    const ad = native.createInterstitial('unit-a');
    const seen = events(ad);
    MockAd.first().loadAd.mockRejectedValue({ errorCode: 509 });
    ad.load();
    await Promise.resolve();
    await Promise.resolve();
    expect(seen).toEqual([{ type: 'error', phase: 'load', reason: 'no-fill' }]);
  });

  it('reports the reward from a rewarded ad', () => {
    const { native } = loadAdapter();
    const seen = events(native.createRewarded('unit-r'));
    const mock = MockAd.first();
    mock.listener.onAdLoaded?.({});
    mock.listener.onAdRewarded?.({}, {});
    expect(seen).toEqual([{ type: 'loaded' }, { type: 'earnedReward' }]);
  });

  it('shows only a ready ad, and rejects otherwise', async () => {
    const { native } = loadAdapter();
    const ad = native.createRewarded('unit-r');
    const mock = MockAd.first();
    await ad.show();
    expect(mock.showAd).toHaveBeenCalledTimes(1);
    mock.ready = false;
    await expect(ad.show()).rejects.toMatchObject({ reason: 'not-ready' });
    expect(mock.showAd).toHaveBeenCalledTimes(1);
  });

  it('stops reporting after unsubscribing', () => {
    const { native } = loadAdapter();
    const listener = jest.fn();
    const unsubscribe = native.createInterstitial('unit-a').addListener(listener);
    unsubscribe();
    MockAd.first().listener.onAdLoaded?.({});
    expect(listener).not.toHaveBeenCalled();
  });
});
