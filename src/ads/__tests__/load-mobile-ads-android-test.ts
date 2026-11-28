import type * as LoaderModule from '@/ads/load-mobile-ads.android';
import { type FullScreenAdEvent, type NativeMobileAds } from '@/ads/types';

/** How often the package mock factory ran, and whether requiring it fails. */
const mockPackage = { runs: 0, fail: false };

jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn() }));

/** A fake ad object of the package's classic API: listeners by event type, then `fire`. */
class MockAd {
  readonly listeners = new Map<string, ((payload?: unknown) => void)[]>();
  readonly load = jest.fn();
  readonly show = jest.fn(() => Promise.resolve());

  constructor(readonly rejectsLoadedEvent: boolean) {}

  addAdEventListener(type: string, listener: (payload?: unknown) => void): () => void {
    if (this.rejectsLoadedEvent && type === 'loaded') {
      throw new Error('use RewardedAdEventType.LOADED');
    }
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
    return () => {
      this.listeners.set(
        type,
        (this.listeners.get(type) ?? []).filter((candidate) => candidate !== listener),
      );
    };
  }

  fire(type: string, payload?: unknown): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(payload);
    }
  }
}

jest.mock('react-native-google-mobile-ads', () => {
  mockPackage.runs += 1;
  if (mockPackage.fail) {
    throw new Error("TurboModuleRegistry.getEnforcing(...): 'RNGoogleMobileAdsModule' not found");
  }
  const mobileAds = { initialize: jest.fn(() => Promise.resolve([])) };
  return {
    AdsConsent: {
      gatherConsent: jest.fn(),
      getConsentInfo: jest.fn(),
      showPrivacyOptionsForm: jest.fn(),
    },
    AdsConsentDebugGeography: { DISABLED: 0, EEA: 1, NOT_EEA: 2, REGULATED_US_STATE: 3, OTHER: 4 },
    AdsConsentPrivacyOptionsRequirementStatus: {
      UNKNOWN: 'UNKNOWN',
      REQUIRED: 'REQUIRED',
      NOT_REQUIRED: 'NOT_REQUIRED',
    },
    AdEventType: { LOADED: 'loaded', ERROR: 'error', OPENED: 'opened', CLOSED: 'closed' },
    RewardedAdEventType: { LOADED: 'rewarded_loaded', EARNED_REWARD: 'rewarded_earned_reward' },
    BannerAdSize: { BANNER: 'BANNER' },
    BannerAd: function BannerAd() {
      return null;
    },
    TestIds: {
      BANNER: 'test/banner',
      INTERSTITIAL: 'test/interstitial',
      REWARDED: 'test/rewarded',
    },
    MobileAds: jest.fn(() => mobileAds),
    InterstitialAd: { createForAdRequest: jest.fn() },
    RewardedAd: { createForAdRequest: jest.fn() },
  };
});

type PackageMock = {
  AdsConsent: Record<'gatherConsent' | 'getConsentInfo' | 'showPrivacyOptionsForm', jest.Mock>;
  MobileAds: jest.Mock<{ initialize: jest.Mock }>;
  InterstitialAd: { createForAdRequest: jest.Mock };
  RewardedAd: { createForAdRequest: jest.Mock };
};

/** A fresh Android loader with a fresh package mock; `mockPackage.runs` counts from here. */
function setup({ expoGo = false, fail = false } = {}) {
  jest.resetModules();
  mockPackage.runs = 0;
  mockPackage.fail = fail;
  jest
    .requireMock<{ isRunningInExpoGo: jest.Mock }>('expo')
    .isRunningInExpoGo.mockReturnValue(expoGo);
  const { loadMobileAds } = jest.requireActual<typeof LoaderModule>(
    '@/ads/load-mobile-ads.android',
  );
  return { loadMobileAds };
}

function loadAdapter(): { native: NativeMobileAds; lib: PackageMock } {
  const { loadMobileAds } = setup();
  const result = loadMobileAds();
  if (result.native === null) {
    throw new Error(`expected an adapter, got ${result.reason}`);
  }
  return {
    native: result.native,
    lib: jest.requireMock<PackageMock>('react-native-google-mobile-ads'),
  };
}

describe('loadMobileAds on Android (AC-5)', () => {
  it('is expoGo in Expo Go, without evaluating the package', () => {
    const { loadMobileAds } = setup({ expoGo: true });
    expect(loadMobileAds()).toEqual({ native: null, reason: 'expoGo' });
    expect(mockPackage.runs).toBe(0);
  });

  it('is loadFailed when requiring the package throws', () => {
    const { loadMobileAds } = setup({ fail: true });
    expect(loadMobileAds()).toEqual({ native: null, reason: 'loadFailed' });
  });

  it('builds the adapter without requesting anything', () => {
    const { native, lib } = loadAdapter();
    expect(mockPackage.runs).toBe(1);
    expect(native.testUnitIds).toEqual({
      banner: 'test/banner',
      interstitial: 'test/interstitial',
      rewarded: 'test/rewarded',
    });
    expect(native.banner.size).toBe('BANNER');
    expect(lib.MobileAds).not.toHaveBeenCalled();
    expect(lib.AdsConsent.gatherConsent).not.toHaveBeenCalled();
    expect(lib.InterstitialAd.createForAdRequest).not.toHaveBeenCalled();
  });
});

describe('the consent adapter (T8)', () => {
  it('passes the debug geography only when there is one', async () => {
    const { native, lib } = loadAdapter();
    lib.AdsConsent.gatherConsent.mockResolvedValue({
      canRequestAds: true,
      privacyOptionsRequirementStatus: 'REQUIRED',
    });
    await native.gatherConsent('EEA');
    await native.gatherConsent('REGULATED_US_STATE');
    await native.gatherConsent(null);
    expect(lib.AdsConsent.gatherConsent.mock.calls).toEqual([
      [{ debugGeography: 1 }],
      [{ debugGeography: 3 }],
      [{}],
    ]);
  });

  it.each([
    ['REQUIRED', true],
    ['NOT_REQUIRED', false],
    ['UNKNOWN', false],
  ])('maps privacyOptionsRequirementStatus %p to %p', async (status, required) => {
    const { native, lib } = loadAdapter();
    const info = { canRequestAds: true, privacyOptionsRequirementStatus: status };
    lib.AdsConsent.gatherConsent.mockResolvedValue(info);
    lib.AdsConsent.getConsentInfo.mockResolvedValue(info);
    lib.AdsConsent.showPrivacyOptionsForm.mockResolvedValue({ ...info, canRequestAds: false });
    const expected = { canRequestAds: true, privacyOptionsRequired: required };
    await expect(native.gatherConsent(null)).resolves.toEqual(expected);
    await expect(native.getConsentInfo()).resolves.toEqual(expected);
    await expect(native.showPrivacyOptionsForm()).resolves.toEqual({
      canRequestAds: false,
      privacyOptionsRequired: required,
    });
  });

  it('forwards rejections', async () => {
    const { native, lib } = loadAdapter();
    lib.AdsConsent.gatherConsent.mockRejectedValue(new Error('offline'));
    await expect(native.gatherConsent(null)).rejects.toThrow('offline');
  });

  it('initializes through mobileAds().initialize(), resolving to nothing', async () => {
    const { native, lib } = loadAdapter();
    await expect(native.initialize()).resolves.toBeUndefined();
    expect(lib.MobileAds).toHaveBeenCalledTimes(1);
  });
});

describe('the full-screen ad adapters', () => {
  function events(ad: ReturnType<NativeMobileAds['createInterstitial']>): FullScreenAdEvent[] {
    const seen: FullScreenAdEvent[] = [];
    ad.addListener((event) => seen.push(event));
    return seen;
  }

  it('creates an interstitial with no request options and maps its events', () => {
    const { native, lib } = loadAdapter();
    const mockAd = new MockAd(false);
    lib.InterstitialAd.createForAdRequest.mockReturnValue(mockAd);
    const ad = native.createInterstitial('unit/1');
    expect(lib.InterstitialAd.createForAdRequest).toHaveBeenCalledWith('unit/1');
    const seen = events(ad);
    ad.load();
    expect(mockAd.load).toHaveBeenCalledTimes(1);
    mockAd.fire('loaded');
    mockAd.fire('opened');
    mockAd.fire('closed');
    mockAd.fire('error', { reason: 'no-fill', phase: 'load', message: 'secret details' });
    expect(seen).toEqual([
      { type: 'loaded' },
      { type: 'opened' },
      { type: 'closed' },
      { type: 'error', phase: 'load', reason: 'no-fill' },
    ]);
  });

  it('creates a rewarded ad with the rewarded LOADED and EARNED_REWARD events', () => {
    const { native, lib } = loadAdapter();
    const mockAd = new MockAd(true);
    lib.RewardedAd.createForAdRequest.mockReturnValue(mockAd);
    const ad = native.createRewarded('unit/2');
    expect(lib.RewardedAd.createForAdRequest).toHaveBeenCalledWith('unit/2');
    const seen = events(ad);
    mockAd.fire('rewarded_loaded', { type: 'reward', amount: 1 });
    mockAd.fire('rewarded_earned_reward', { type: 'reward', amount: 1 });
    expect(seen).toEqual([{ type: 'loaded' }, { type: 'earnedReward' }]);
  });

  it('takes an ERROR without a phase as a show failure only while a show is pending', async () => {
    const { native, lib } = loadAdapter();
    const mockAd = new MockAd(false);
    lib.InterstitialAd.createForAdRequest.mockReturnValue(mockAd);
    const ad = native.createInterstitial('unit/1');
    const seen = events(ad);
    mockAd.fire('error', {});
    await ad.show();
    mockAd.fire('error', { reason: 'internal-error' });
    mockAd.fire('error', {});
    expect(seen).toEqual([
      { type: 'error', phase: 'load', reason: undefined },
      { type: 'error', phase: 'show', reason: 'internal-error' },
      { type: 'error', phase: 'load', reason: undefined },
    ]);
  });

  it('turns a throwing show() into a rejection', async () => {
    const { native, lib } = loadAdapter();
    const mockAd = new MockAd(false);
    mockAd.show.mockImplementation(() => {
      throw new Error('destroyed');
    });
    lib.InterstitialAd.createForAdRequest.mockReturnValue(mockAd);
    await expect(native.createInterstitial('unit/1').show()).rejects.toThrow('destroyed');
  });

  it('stops reporting after unsubscribing', () => {
    const { native, lib } = loadAdapter();
    const mockAd = new MockAd(false);
    lib.InterstitialAd.createForAdRequest.mockReturnValue(mockAd);
    const listener = jest.fn();
    const unsubscribe = native.createInterstitial('unit/1').addListener(listener);
    unsubscribe();
    mockAd.fire('loaded');
    expect(listener).not.toHaveBeenCalled();
  });
});
