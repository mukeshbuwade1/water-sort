import {
  type AdsHarness,
  createFakeNative,
  createHarness,
  flush,
  startWithLoadedAds,
} from '@/ads/__fixtures__/ads-harness';
import { interstitialWaitStep } from '@/ads/interstitial-break';

/** Every completed level may show one, with no gap. */
const EVERY_LEVEL = {
  interstitialEveryNLevels: 1,
  firstInterstitialLevel: 1,
  interstitialMinSeconds: 0,
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

async function ready(): Promise<AdsHarness> {
  const harness = createHarness({ settings: EVERY_LEVEL });
  await startWithLoadedAds(harness);
  return harness;
}

function tapContinue(harness: AdsHarness, level: number): jest.Mock {
  const onContinue = jest.fn();
  harness.controller.countCompletedLevel(level);
  harness.controller.continueWithInterstitial(onContinue);
  return onContinue;
}

describe('PLAY waits for a due interstitial that is still loading', () => {
  const WAIT_MS = 3000;

  it('shows the ad when it loads within the wait', async () => {
    const harness = await ready();
    harness.controller.countCompletedLevel(8);
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(onContinue, WAIT_MS);
    expect(onContinue).not.toHaveBeenCalled();
    expect(harness.controller.getState().interstitial).toBe('loading');
    harness.interstitial().emit({ type: 'loaded' });
    expect(harness.interstitial().showCalls).toBe(1);
    expect(onContinue).not.toHaveBeenCalled();
    harness.interstitial().emit({ type: 'opened' });
    harness.interstitial().emit({ type: 'closed' });
    expect(onContinue).toHaveBeenCalledWith(true);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('continues without it after the wait, and keeps it due', async () => {
    const harness = await ready();
    harness.controller.countCompletedLevel(8);
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(onContinue, WAIT_MS);
    jest.advanceTimersByTime(WAIT_MS);
    expect(onContinue).toHaveBeenCalledWith(false);
    harness.interstitial().emit({ type: 'loaded' });
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
    expect(tapContinue(harness, 9)).not.toHaveBeenCalled();
    expect(harness.interstitial().showCalls).toBe(1);
  });

  it('continues at once when the load fails during the wait', async () => {
    const harness = await ready();
    harness.controller.countCompletedLevel(8);
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(onContinue, WAIT_MS);
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    expect(onContinue).toHaveBeenCalledWith(false);
  });

  it('waits while ads start after the app opens', async () => {
    const native = createFakeNative();
    let finishInit: () => void = () => undefined;
    native.initialize.mockReturnValue(new Promise<void>((resolve) => (finishInit = resolve)));
    const harness = createHarness({
      native,
      settings: EVERY_LEVEL,
      savedPacing: {
        completedSinceLast: 1,
        isDue: true,
        hadRewarded: false,
        lastFullScreenAdAt: null,
      },
    });
    harness.controller.start();
    await flush();
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(onContinue, WAIT_MS);
    expect(onContinue).not.toHaveBeenCalled();
    finishInit();
    await flush();
    harness.interstitial().emit({ type: 'loaded' });
    expect(harness.interstitial().showCalls).toBe(1);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('does not wait when nothing is due', async () => {
    const harness = await ready();
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(onContinue, WAIT_MS);
    expect(onContinue).toHaveBeenCalledWith(false);
  });
});

describe('interstitialWaitStep', () => {
  const base = {
    isStartingUp: false,
    canShow: true,
    canRequestAds: true,
    status: 'loading',
    lastLoadFailure: null,
  } as const;

  it('shows a loaded ad, waits for a loading one, and stops when it cannot come', () => {
    expect(interstitialWaitStep({ ...base, status: 'ready' })).toBe('show');
    expect(interstitialWaitStep(base)).toBe('wait');
    expect(interstitialWaitStep({ ...base, status: 'idle' })).toBe('wait');
    expect(interstitialWaitStep({ ...base, status: 'idle', lastLoadFailure: 'noFill' })).toBe(
      'stop',
    );
    expect(interstitialWaitStep({ ...base, canShow: false })).toBe('stop');
    expect(interstitialWaitStep({ ...base, canRequestAds: false })).toBe('stop');
    expect(interstitialWaitStep({ ...base, canRequestAds: false, isStartingUp: true })).toBe(
      'wait',
    );
  });
});
