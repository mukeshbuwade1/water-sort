import {
  CONSENT_DENIED,
  CONSENT_GRANTED,
  createFakeNative,
  createHarness,
  EMPTY_ENV,
  flush,
} from '@/ads/__fixtures__/ads-harness';
import { loadFailureOf } from '@/ads/full-screen-slot';
import { type MobileAdsLoad } from '@/ads/types';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

function availability(harness: ReturnType<typeof createHarness>) {
  return harness.controller.getState().rewardedAvailability;
}

async function started(options: Parameters<typeof createHarness>[0] = {}) {
  const harness = createHarness(options);
  harness.controller.start();
  await flush();
  return harness;
}

describe('loadFailureOf: what a load error says', () => {
  it('counts only the ad network answering "no ad" as no fill', () => {
    expect(loadFailureOf('no-fill')).toBe('noFill');
    expect(loadFailureOf('mediation-no-fill')).toBe('noFill');
  });

  it('counts a wrong ad unit as the build being misconfigured', () => {
    expect(loadFailureOf('invalid-unit')).toBe('config');
  });

  it('counts every other error, and none at all, as the ad network not being reached', () => {
    expect(loadFailureOf('network-error')).toBe('unreachable');
    expect(loadFailureOf('timeout')).toBe('unreachable');
    expect(loadFailureOf('2070')).toBe('unreachable');
    expect(loadFailureOf(undefined)).toBe('unreachable');
  });
});

describe('rewardedAvailability', () => {
  it('is loading before start, and off when the build has no ads', async () => {
    const off: MobileAdsLoad = { native: null, reason: 'disabled' };
    const harness = createHarness({ load: () => off });
    expect(availability(harness)).toBe('loading');
    harness.controller.start();
    await flush();
    expect(availability(harness)).toBe('off');
  });

  it('is off when the build has no rewarded ad unit', async () => {
    const harness = await started({ env: EMPTY_ENV });
    expect(availability(harness)).toBe('off');
  });

  it('is loading while consent is gathered and the SDK starts', async () => {
    const native = createFakeNative();
    let resolveConsent: (value: typeof CONSENT_GRANTED) => void = () => undefined;
    native.gatherConsent.mockReturnValue(
      new Promise((resolve) => {
        resolveConsent = resolve;
      }),
    );
    let resolveInit: () => void = () => undefined;
    native.initialize.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveInit = resolve;
      }),
    );
    const harness = createHarness({ native });
    harness.controller.start();
    await flush();
    expect(availability(harness)).toBe('loading');
    resolveConsent(CONSENT_GRANTED);
    await flush();
    expect(availability(harness)).toBe('loading');
    resolveInit();
    await flush();
    // The rewarded ad is loading now.
    expect(availability(harness)).toBe('loading');
    harness.rewarded().emit({ type: 'loaded' });
    expect(availability(harness)).toBe('ready');
  });

  it('is unreachable when the SDK failed to start, or there is no consent', async () => {
    const failing = createFakeNative();
    failing.initialize.mockRejectedValue(new Error('LevelPlay init failed: 2070'));
    expect(availability(await started({ native: failing }))).toBe('unreachable');

    const denied = createFakeNative();
    denied.gatherConsent.mockResolvedValue(CONSENT_DENIED);
    expect(availability(await started({ native: denied }))).toBe('unreachable');
  });

  it('tells a no-fill answer from an ad network that cannot be reached', async () => {
    const harness = await started();
    harness.rewarded().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    expect(availability(harness)).toBe('noFill');

    harness.controller.ensureFullScreenAdsLoaded();
    expect(availability(harness)).toBe('loading');
    harness.rewarded().emit({ type: 'error', phase: 'load', reason: 'network-error' });
    expect(availability(harness)).toBe('unreachable');

    harness.controller.ensureFullScreenAdsLoaded();
    harness.rewarded().emit({ type: 'error', phase: 'load', reason: 'invalid-unit' });
    expect(availability(harness)).toBe('off');

    harness.controller.ensureFullScreenAdsLoaded();
    harness.rewarded().emit({ type: 'loaded' });
    expect(availability(harness)).toBe('ready');
  });

  it('is showing while the rewarded ad is on screen', async () => {
    const harness = await started();
    harness.rewarded().emit({ type: 'loaded' });
    harness.controller.showRewarded({
      placement: 'add_bottle',
      amount: 1,
      onEarned: jest.fn(),
      onClosed: jest.fn(),
    });
    expect(availability(harness)).toBe('showing');
  });
});

describe('retryRewarded', () => {
  it('loads the rewarded ad again after no fill', async () => {
    const harness = await started();
    const ad = harness.rewarded();
    ad.emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    const loads = ad.loadCalls;
    harness.controller.retryRewarded();
    expect(ad.loadCalls).toBe(loads + 1);
    expect(availability(harness)).toBe('loading');
  });

  it('starts the SDK again after it failed, then loads the ads', async () => {
    const native = createFakeNative();
    native.initialize.mockRejectedValueOnce(new Error('LevelPlay init failed: 2070'));
    const harness = await started({ native });
    expect(availability(harness)).toBe('unreachable');
    harness.controller.retryRewarded();
    expect(availability(harness)).toBe('loading');
    await flush();
    expect(native.initialize).toHaveBeenCalledTimes(2);
    expect(harness.controller.getState().sdk).toBe('initialized');
    expect(harness.rewarded().loadCalls).toBe(1);
    harness.rewarded().emit({ type: 'loaded' });
    expect(availability(harness)).toBe('ready');
  });

  it('gathers consent again when there was none, then starts the SDK', async () => {
    const native = createFakeNative();
    native.gatherConsent.mockResolvedValueOnce(CONSENT_DENIED);
    const harness = await started({ native });
    expect(native.initialize).not.toHaveBeenCalled();
    harness.controller.retryRewarded();
    expect(availability(harness)).toBe('loading');
    await flush();
    expect(native.gatherConsent).toHaveBeenCalledTimes(2);
    expect(native.initialize).toHaveBeenCalledTimes(1);
    expect(harness.controller.getState().sdk).toBe('initialized');
  });

  it('does nothing before start, without ads, or while the SDK is still starting', async () => {
    const native = createFakeNative();
    native.initialize.mockReturnValue(new Promise<void>(() => undefined));
    const harness = createHarness({ native });
    harness.controller.retryRewarded();
    expect(native.gatherConsent).not.toHaveBeenCalled();
    harness.controller.start();
    await flush();
    harness.controller.retryRewarded();
    expect(native.initialize).toHaveBeenCalledTimes(1);
    expect(native.gatherConsent).toHaveBeenCalledTimes(1);

    const off = createHarness({ load: () => ({ native: null, reason: 'disabled' }) });
    off.controller.start();
    await flush();
    expect(() => off.controller.retryRewarded()).not.toThrow();
  });
});
