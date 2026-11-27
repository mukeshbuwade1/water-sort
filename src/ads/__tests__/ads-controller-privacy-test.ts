import {
  CONSENT_DENIED,
  createFakeNative,
  createHarness,
  flush,
  startWithLoadedAds,
} from '@/ads/__fixtures__/ads-harness';

const AD5 = 'The privacy options form could not be shown.';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

function codedError(code: string): Error {
  return Object.assign(new Error('native failure with details'), { code });
}

describe('privacy options (T8, AC-27 to AC-30)', () => {
  it('follows privacyOptionsRequired from consent', async () => {
    const native = createFakeNative();
    native.gatherConsent.mockResolvedValue({ canRequestAds: true, privacyOptionsRequired: true });
    const { controller } = createHarness({ native });
    controller.start();
    await flush();
    expect(controller.getState().privacyOptionsRequired).toBe(true);
  });

  it('applies the form result to the state', async () => {
    const harness = createHarness();
    await startWithLoadedAds(harness);
    harness.native.showPrivacyOptionsForm.mockResolvedValue({
      canRequestAds: true,
      privacyOptionsRequired: true,
    });
    await harness.controller.showPrivacyOptions();
    expect(harness.native.showPrivacyOptionsForm).toHaveBeenCalledTimes(1);
    expect(harness.controller.getState().privacyOptionsRequired).toBe(true);
  });

  it('stops every load and show once consent is withdrawn', async () => {
    const harness = createHarness({
      settings: {
        interstitialEveryNLevels: 1,
        firstInterstitialLevel: 1,
        interstitialMinSeconds: 0,
      },
    });
    await startWithLoadedAds(harness);
    harness.native.showPrivacyOptionsForm.mockResolvedValue(CONSENT_DENIED);
    await harness.controller.showPrivacyOptions();

    expect(harness.controller.getBanner()).toBeNull();
    const onClosed = jest.fn();
    expect(
      harness.controller.showRewarded({
        placement: 'double_coins',
        amount: 10,
        onEarned: jest.fn(),
        onClosed,
      }),
    ).toBe(false);
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(10, onContinue);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
    expect(harness.rewarded().showCalls).toBe(0);
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    harness.controller.ensureFullScreenAdsLoaded();
    expect(harness.interstitial().loadCalls).toBe(1);
  });

  it('initializes the SDK when consent is granted later', async () => {
    const native = createFakeNative();
    native.gatherConsent.mockResolvedValue(CONSENT_DENIED);
    const { controller } = createHarness({ native });
    controller.start();
    await flush();
    expect(native.initialize).not.toHaveBeenCalled();

    native.showPrivacyOptionsForm.mockResolvedValue({
      canRequestAds: true,
      privacyOptionsRequired: true,
    });
    await controller.showPrivacyOptions();
    await flush();
    expect(native.initialize).toHaveBeenCalledTimes(1);
    expect(native.createInterstitial).toHaveBeenCalledTimes(1);
    expect(controller.getState()).toMatchObject({ sdk: 'initialized', canRequestAds: true });
    await controller.showPrivacyOptions();
    await flush();
    expect(native.initialize).toHaveBeenCalledTimes(1);
  });

  it('warns AD5 once on a rejection, never rejects, and leaves the state unchanged', async () => {
    const harness = createHarness();
    await startWithLoadedAds(harness);
    const before = harness.controller.getState();
    harness.native.showPrivacyOptionsForm.mockRejectedValue(codedError('form/unavailable'));
    await expect(harness.controller.showPrivacyOptions()).resolves.toBeUndefined();
    await expect(harness.controller.showPrivacyOptions()).resolves.toBeUndefined();
    expect(harness.warn).toHaveBeenCalledTimes(1);
    expect(harness.warn).toHaveBeenCalledWith(AD5, 'form/unavailable');
    expect(harness.controller.getState()).toBe(before);
  });
});
