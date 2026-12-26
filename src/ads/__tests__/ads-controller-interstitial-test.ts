import {
  type AdsHarness,
  createHarness,
  DEFAULT_INTERSTITIAL_SETTINGS,
  flush,
  loggedParams,
  startWithLoadedAds,
} from '@/ads/__fixtures__/ads-harness';
import { FULL_SCREEN_AD_OPEN_TIMEOUT_MS } from '@/ads/full-screen-slot';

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

async function ready(options: Parameters<typeof createHarness>[0] = {}): Promise<AdsHarness> {
  const harness = createHarness(options);
  await startWithLoadedAds(harness);
  return harness;
}

/** Taps CONTINUE on COMPLETED! of `level`; returns its `onContinue` mock. */
function tapContinue(harness: AdsHarness, level: number): jest.Mock {
  const onContinue = jest.fn();
  harness.controller.continueWithInterstitial(level, onContinue);
  return onContinue;
}

describe('the interstitial decision (T2, AC-17, AC-18)', () => {
  it('counts every call and shows on the Nth from the first level', async () => {
    const harness = await ready();
    const shown = [3, 4, 5, 6].map((level) => {
      const onContinue = tapContinue(harness, level);
      return onContinue.mock.calls.length === 0;
    });
    expect(shown).toEqual([false, false, false, true]);
    expect(harness.interstitial().showCalls).toBe(1);
  });

  it('runs onContinue synchronously when no interstitial is due', async () => {
    const harness = await ready();
    const onContinue = tapContinue(harness, 3);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
  });

  it('when one is due but not loaded, continues at once and requests a load', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    expect(harness.controller.getState().interstitial).toBe('idle');
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'interstitial', stage: 'load', reason: 'no_fill' },
    ]);
    const onContinue = tapContinue(harness, 8);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().loadCalls).toBe(2);
    expect(harness.controller.getState().interstitial).toBe('loading');
  });

  it('reads the settings on every call', async () => {
    const harness = await ready();
    expect(harness.getSettings).not.toHaveBeenCalled();
    expect(tapContinue(harness, 10)).toHaveBeenCalledTimes(1);
    expect(harness.getSettings).toHaveBeenCalledTimes(1);
    harness.setSettings(EVERY_LEVEL);
    expect(tapContinue(harness, 11)).not.toHaveBeenCalled();
    expect(harness.getSettings).toHaveBeenCalledTimes(2);
  });

  it('never shows while another full-screen ad is on screen', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    harness.controller.showRewarded({
      placement: 'free_heart',
      amount: 1,
      onEarned: jest.fn(),
      onClosed: jest.fn(),
    });
    expect(tapContinue(harness, 10)).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
  });
});

describe('showing the interstitial (T2, AC-20)', () => {
  it('marks the ad on screen before show(), and continues once on CLOSED', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    const onContinue = tapContinue(harness, 10);
    expect(harness.controller.getState()).toMatchObject({
      interstitial: 'showing',
      isFullScreenAdShowing: true,
    });
    harness.interstitial().emit({ type: 'opened' });
    expect(onContinue).not.toHaveBeenCalled();
    expect(loggedParams(harness, 'ad_shown')).toEqual([
      { format: 'interstitial', placement: 'level_complete' },
    ]);
    harness.interstitial().emit({ type: 'closed' });
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
    expect(harness.interstitial().loadCalls).toBe(2);
    harness.interstitial().emit({ type: 'closed' });
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.interstitial * 2);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('resets the count and starts the gap on OPENED', async () => {
    const harness = await ready();
    [3, 4, 5].forEach((level) => tapContinue(harness, level));
    tapContinue(harness, 6);
    harness.interstitial().emit({ type: 'opened' });
    harness.interstitial().emit({ type: 'closed' });
    harness.interstitial().emit({ type: 'loaded' });

    // One level since the ad: not due yet.
    harness.advanceClock(60_000);
    expect(tapContinue(harness, 7)).toHaveBeenCalledTimes(1);
    // Two levels, but only 80 s since the ad: too soon, so the count stays due.
    harness.advanceClock(20_000);
    expect(tapContinue(harness, 8)).toHaveBeenCalledTimes(1);
    // 100 s: it shows.
    harness.advanceClock(20_000);
    expect(tapContinue(harness, 9)).not.toHaveBeenCalled();
    expect(harness.interstitial().showCalls).toBe(2);
  });

  it.each([
    [
      'show() rejecting',
      (harness: AdsHarness) => (harness.interstitial().showBehaviour = 'reject'),
    ],
    ['show() throwing', (harness: AdsHarness) => (harness.interstitial().showBehaviour = 'throw')],
  ])('logs ad_failed and continues once on %s', async (_name, arrange) => {
    const harness = await ready({ settings: EVERY_LEVEL });
    arrange(harness);
    const onContinue = tapContinue(harness, 10);
    await flush();
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'interstitial', stage: 'show', reason: 'other' },
    ]);
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.interstitial);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('logs ad_failed and continues once on an ERROR with phase show', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    const onContinue = tapContinue(harness, 10);
    harness.interstitial().emit({ type: 'error', phase: 'show', reason: 'network-error' });
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'interstitial', stage: 'show', reason: 'network' },
    ]);
    harness.interstitial().emit({ type: 'closed' });
    harness.interstitial().emit({ type: 'error', phase: 'show', reason: 'network-error' });
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_failed')).toHaveLength(1);
    expect(harness.interstitial().loadCalls).toBe(2);
  });

  it('waits 5000 ms for the ad to open, then continues once, and logs a late open', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    const onContinue = tapContinue(harness, 10);
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.interstitial - 1);
    expect(onContinue).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'interstitial', stage: 'show', reason: 'other' },
    ]);
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);

    harness.interstitial().emit({ type: 'opened' });
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(true);
    expect(loggedParams(harness, 'ad_opened_late')).toEqual([
      { format: 'interstitial', placement: 'level_complete' },
    ]);
    harness.interstitial().emit({ type: 'closed' });
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_failed')).toHaveLength(1);
  });

  it('cancels the open timeout once the ad opens', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    const onContinue = tapContinue(harness, 10);
    harness.interstitial().emit({ type: 'opened' });
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.interstitial * 5);
    expect(onContinue).not.toHaveBeenCalled();
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(true);
    expect(loggedParams(harness, 'ad_failed')).toEqual([]);
    expect(loggedParams(harness, 'ad_opened_late')).toEqual([]);
  });

  it('survives a throwing onContinue in an ad event', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    harness.controller.continueWithInterstitial(10, () => {
      throw new Error('navigation failed');
    });
    expect(() => harness.interstitial().emit({ type: 'closed' })).not.toThrow();
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
  });
});

describe('onContinue reports whether the interstitial showed (AC-35)', () => {
  it('passes false when no interstitial is due', async () => {
    const harness = await ready();
    expect(tapContinue(harness, 3)).toHaveBeenCalledWith(false);
  });

  it('passes false when one is due but none is loaded', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    harness.interstitial().emit({ type: 'error', phase: 'load', reason: 'no-fill' });
    expect(tapContinue(harness, 8)).toHaveBeenCalledWith(false);
  });

  it('passes false with No Ads, and when ads are off', async () => {
    const noAds = await ready({ settings: EVERY_LEVEL, noAds: true });
    expect(tapContinue(noAds, 10)).toHaveBeenCalledWith(false);
    const off = createHarness({ settings: EVERY_LEVEL });
    expect(tapContinue(off, 10)).toHaveBeenCalledWith(false);
  });

  it('passes true, only after show(), once the ad closes', async () => {
    const harness = await ready({ settings: EVERY_LEVEL });
    const onContinue = tapContinue(harness, 10);
    expect(harness.interstitial().showCalls).toBe(1);
    expect(onContinue).not.toHaveBeenCalled();
    harness.interstitial().emit({ type: 'opened' });
    harness.interstitial().emit({ type: 'closed' });
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onContinue).toHaveBeenCalledWith(true);
  });

  it('passes true when show() was called but the ad failed or timed out', async () => {
    const failed = await ready({ settings: EVERY_LEVEL });
    const onFailed = tapContinue(failed, 10);
    failed.interstitial().emit({ type: 'error', phase: 'show', reason: 'network-error' });
    expect(onFailed).toHaveBeenCalledWith(true);

    const late = await ready({ settings: EVERY_LEVEL });
    const onLate = tapContinue(late, 10);
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.interstitial);
    expect(onLate).toHaveBeenCalledWith(true);
  });
});

describe('No Ads (T4, AC-11, AC-13, AC-18)', () => {
  it('never loads or shows an interstitial and gives no banner', async () => {
    const harness = createHarness({ settings: EVERY_LEVEL, noAds: true });
    harness.controller.start();
    await flush();
    expect(harness.interstitial().loadCalls).toBe(0);
    expect(harness.rewarded().loadCalls).toBe(1);
    harness.interstitial().emit({ type: 'loaded' });
    const onContinue = tapContinue(harness, 10);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
    harness.controller.ensureFullScreenAdsLoaded();
    expect(harness.interstitial().loadCalls).toBe(0);
    expect(harness.controller.getBanner()).toBeNull();
  });

  it('removes the banner as soon as No Ads turns on', async () => {
    const harness = await ready({ settings: DEFAULT_INTERSTITIAL_SETTINGS });
    expect(harness.controller.getBanner()).not.toBeNull();
    harness.setNoAds(true);
    expect(harness.controller.getBanner()).toBeNull();
  });
});

describe('the banner reports', () => {
  it('logs ad_shown for a banner load', async () => {
    const harness = await ready();
    harness.controller.reportBannerLoaded();
    expect(loggedParams(harness, 'ad_shown')).toEqual([
      { format: 'banner', placement: 'app_banner' },
    ]);
  });

  it('logs every banner failure, and warns AD6 with the reason once per session', async () => {
    const harness = await ready();
    harness.warn.mockClear();
    harness.controller.reportBannerFailed('no-fill');
    harness.controller.reportBannerFailed('626');
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'banner', stage: 'load', reason: 'no_fill' },
      { format: 'banner', stage: 'load', reason: 'other' },
    ]);
    expect(harness.warn).toHaveBeenCalledTimes(1);
    expect(harness.warn).toHaveBeenCalledWith(expect.stringContaining('banner'), 'no-fill');
  });
});
