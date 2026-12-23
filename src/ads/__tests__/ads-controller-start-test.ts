import {
  CONSENT_DENIED,
  CONSENT_GRANTED,
  createFakeNative,
  createHarness,
  EMPTY_ENV,
  FULL_ENV,
  flush,
  UNIT_IDS,
  startWithLoadedAds,
} from '@/ads/__fixtures__/ads-harness';
import { loadMobileAds } from '@/ads/load-mobile-ads';
import { type MobileAdsLoad, type NativeConsentInfo } from '@/ads/types';
import { ADS_WARNINGS } from '@/ads/warnings';

const AD1 =
  'Ads are off in this build (switched off with EXPO_PUBLIC_ADS_ENABLED, no valid EXPO_PUBLIC_LEVELPLAY_APP_KEY, Expo Go, not Android, or the ads module failed to load), so the game shows no ads.';
const AD2 =
  'Ad consent could not be gathered; using the consent saved by an earlier session, if any.';
const AD3 = 'The ads SDK could not start, so the game shows no ads this session.';
const AD4 =
  'Some LevelPlay ad unit IDs are missing or invalid in this build, so those ads are off.';
const AD5 = 'The privacy options form could not be shown.';
const AD6 =
  'The banner could not load, so it hides and tries again later. no-fill usually means the LevelPlay banner ad unit has no ad network instance yet.';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((_resolve) => {
    resolve = _resolve;
  });
  return { promise, resolve };
}

function codedError(code: string): Error {
  return Object.assign(new Error('native failure with details'), { code });
}

describe('the ads warnings (Table W)', () => {
  it('uses the exact messages', () => {
    expect(ADS_WARNINGS).toEqual({
      unavailable: AD1,
      consentFailed: AD2,
      initializeFailed: AD3,
      invalidAdUnitIds: AD4,
      privacyOptionsFailed: AD5,
      bannerFailed: AD6,
    });
  });
});

describe('ads unavailable (T5, AC-5, AC-7)', () => {
  it('is unsupportedPlatform outside Android', () => {
    expect(loadMobileAds(EMPTY_ENV)).toEqual({ native: null, reason: 'unsupportedPlatform' });
  });

  it.each([
    ['expoGo', (): MobileAdsLoad => ({ native: null, reason: 'expoGo' })],
    [
      'loadFailed',
      (): MobileAdsLoad => {
        throw new Error('native module missing');
      },
    ],
  ] as const)('warns AD1 once with %p, and every API is inert', async (reason, load) => {
    const { controller, native, warn, load: loadMock } = createHarness({ load });
    controller.start();
    controller.start();
    await flush();
    expect(loadMock).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(AD1, reason);
    expect(controller.getState().sdk).toBe('unavailable');

    const onContinue = jest.fn();
    controller.continueWithInterstitial(10, onContinue);
    expect(onContinue).toHaveBeenCalledTimes(1);
    const onEarned = jest.fn();
    const onClosed = jest.fn();
    expect(
      controller.showRewarded({ placement: 'free_heart', amount: 1, onEarned, onClosed }),
    ).toBe(false);
    expect(controller.getBanner()).toBeNull();
    await expect(controller.showPrivacyOptions()).resolves.toBeUndefined();
    controller.ensureFullScreenAdsLoaded();
    await flush();
    jest.runAllTimers();

    expect(onEarned).not.toHaveBeenCalled();
    expect(onClosed).not.toHaveBeenCalled();
    for (const mock of [
      native.gatherConsent,
      native.getConsentInfo,
      native.showPrivacyOptionsForm,
      native.initialize,
      native.createInterstitial,
      native.createRewarded,
    ]) {
      expect(mock).not.toHaveBeenCalled();
    }
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('start order (T6, AC-6, AC-7)', () => {
  it('returns at once and calls initialize only after consent settles', async () => {
    const native = createFakeNative();
    const consent = deferred<NativeConsentInfo>();
    native.gatherConsent.mockReturnValue(consent.promise);
    const { controller } = createHarness({ native });

    expect(controller.start()).toBeUndefined();
    await flush();
    expect(native.gatherConsent).toHaveBeenCalledTimes(1);
    expect(native.initialize).not.toHaveBeenCalled();
    expect(native.createInterstitial).not.toHaveBeenCalled();
    expect(controller.getBanner()).toBeNull();

    consent.resolve(CONSENT_GRANTED);
    await flush();
    expect(native.initialize).toHaveBeenCalledTimes(1);
    expect(native.createInterstitial).toHaveBeenCalledWith(UNIT_IDS.interstitial);
    expect(native.createRewarded).toHaveBeenCalledWith(UNIT_IDS.rewarded);
    expect(controller.getState()).toMatchObject({
      sdk: 'initialized',
      canRequestAds: true,
      interstitial: 'loading',
      rewarded: 'loading',
    });
  });

  it('loads both full-screen ads once the SDK is initialized', async () => {
    const harness = createHarness();
    harness.controller.start();
    await flush();
    expect(harness.interstitial().loadCalls).toBe(1);
    expect(harness.rewarded().loadCalls).toBe(1);
    expect(harness.controller.getBanner()).toEqual({
      Component: harness.native.banner.Component,
      size: 'BANNER',
      unitId: UNIT_IDS.banner,
    });
  });

  it('does nothing more on a second start', async () => {
    const { controller, native, load } = createHarness();
    controller.start();
    controller.start();
    await flush();
    controller.start();
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(native.gatherConsent).toHaveBeenCalledTimes(1);
    expect(native.initialize).toHaveBeenCalledTimes(1);
  });

  it('with canRequestAds false, never initializes or creates an ad object', async () => {
    const native = createFakeNative();
    native.gatherConsent.mockResolvedValue(CONSENT_DENIED);
    const { controller, warn } = createHarness({ native });
    controller.start();
    await flush();
    expect(native.initialize).not.toHaveBeenCalled();
    expect(native.createInterstitial).not.toHaveBeenCalled();
    expect(native.createRewarded).not.toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      sdk: 'pending',
      canRequestAds: false,
      privacyOptionsRequired: true,
    });
    expect(controller.getBanner()).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('consent and SDK failures (T6, AC-7)', () => {
  it('warns AD2 when gathering consent rejects, then uses the saved consent', async () => {
    const native = createFakeNative();
    native.gatherConsent.mockRejectedValue(codedError('consent/network'));
    native.getConsentInfo.mockResolvedValue({ canRequestAds: true, privacyOptionsRequired: true });
    const { controller, warn } = createHarness({ native });
    controller.start();
    await flush();
    expect(warn).toHaveBeenCalledWith(AD2, 'consent/network');
    expect(native.getConsentInfo).toHaveBeenCalledTimes(1);
    expect(native.initialize).toHaveBeenCalledTimes(1);
    expect(controller.getState()).toMatchObject({
      canRequestAds: true,
      privacyOptionsRequired: true,
    });
  });

  it('has no consent when the saved consent cannot be read either', async () => {
    const native = createFakeNative();
    native.gatherConsent.mockRejectedValue(new Error('no code'));
    native.getConsentInfo.mockRejectedValue(new Error('also failed'));
    const { controller, warn } = createHarness({ native });
    controller.start();
    await flush();
    expect(warn).toHaveBeenCalledWith(AD2, 'unknown');
    expect(native.initialize).not.toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({
      canRequestAds: false,
      privacyOptionsRequired: false,
    });
  });

  it('warns AD3 when initialize rejects, and shows no ads', async () => {
    const native = createFakeNative();
    native.initialize.mockRejectedValue(codedError('sdk/failed'));
    const { controller, warn } = createHarness({ native });
    controller.start();
    await flush();
    expect(warn).toHaveBeenCalledWith(AD3, 'sdk/failed');
    expect(controller.getState().sdk).toBe('failed');
    expect(native.createInterstitial).not.toHaveBeenCalled();
    expect(native.createRewarded).not.toHaveBeenCalled();
    expect(controller.getBanner()).toBeNull();
    const onContinue = jest.fn();
    controller.continueWithInterstitial(10, onContinue);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});

describe('the consent debug geography (T6, AC-9)', () => {
  it('passes the debug geography in development builds only', async () => {
    const env = { ...FULL_ENV, EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY: ' eea ' };
    const dev = createHarness({ isDev: true, env });
    dev.controller.start();
    await flush();
    expect(dev.native.gatherConsent).toHaveBeenCalledWith('EEA');

    const release = createHarness({
      isDev: false,
      env: {
        ...env,
        EXPO_PUBLIC_LEVELPLAY_BANNER_ID: 'aaaa1111bbbb',
        EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID: 'cccc2222dddd',
        EXPO_PUBLIC_LEVELPLAY_REWARDED_ID: 'eeee3333ffff',
      },
    });
    release.controller.start();
    await flush();
    expect(release.native.gatherConsent).toHaveBeenCalledWith(null);
    expect(release.native.createInterstitial).toHaveBeenCalledWith('cccc2222dddd');
    expect(release.warn).not.toHaveBeenCalled();
  });

  it('passes no debug geography for junk', async () => {
    const env = { ...FULL_ENV, EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY: 'europe' };
    const { controller, native } = createHarness({ env });
    controller.start();
    await flush();
    expect(native.gatherConsent).toHaveBeenCalledWith(null);
  });
});

describe('release ad unit IDs (T7, AC-8)', () => {
  it('warns AD4 once, naming only the variables, and turns those formats off', async () => {
    const env = {
      ...EMPTY_ENV,
      EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID: 'cccc2222dddd',
      EXPO_PUBLIC_LEVELPLAY_REWARDED_ID: 'bad-value',
    };
    const { controller, native, warn } = createHarness({ isDev: false, env });
    controller.start();
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      AD4,
      'EXPO_PUBLIC_LEVELPLAY_BANNER_ID,EXPO_PUBLIC_LEVELPLAY_REWARDED_ID',
    );
    expect(native.createInterstitial).toHaveBeenCalledTimes(1);
    expect(native.createRewarded).not.toHaveBeenCalled();
    expect(controller.getBanner()).toBeNull();
    expect(controller.getState()).toMatchObject({ bannerUnitId: null, rewarded: 'unavailable' });
  });
});

describe('the ads state store (AC-10)', () => {
  it('replaces the snapshot only when a value changes', async () => {
    const harness = createHarness();
    const listener = jest.fn();
    harness.controller.subscribe(listener);
    await startWithLoadedAds(harness);
    const snapshot = harness.controller.getState();
    const calls = listener.mock.calls.length;
    harness.controller.ensureFullScreenAdsLoaded();
    harness.controller.getBanner();
    expect(harness.controller.getState()).toBe(snapshot);
    expect(listener).toHaveBeenCalledTimes(calls);
    expect(Object.isFrozen(snapshot)).toBe(true);
  });

  it('returns the same banner object until it changes', async () => {
    const harness = createHarness();
    await startWithLoadedAds(harness);
    expect(harness.controller.getBanner()).toBe(harness.controller.getBanner());
  });
});
