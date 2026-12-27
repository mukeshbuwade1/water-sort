import {
  type AdsHarness,
  createHarness,
  flush,
  loggedParams,
  startWithLoadedAds,
} from '@/ads/__fixtures__/ads-harness';
import { FULL_SCREEN_AD_OPEN_TIMEOUT_MS } from '@/ads/full-screen-slot';
import { type RewardedPlacement } from '@/ads/types';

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

function watch(harness: AdsHarness, placement: RewardedPlacement = 'double_coins', amount = 10) {
  const onEarned = jest.fn();
  const onClosed = jest.fn<void, [boolean]>();
  const started = harness.controller.showRewarded({ placement, amount, onEarned, onClosed });
  return { started, onEarned, onClosed };
}

describe('showRewarded: the show and its reward (T3, AC-22)', () => {
  it('starts: the ad is on screen before show(), and OPENED logs ad_shown', async () => {
    const harness = await ready();
    const { started, onEarned, onClosed } = watch(harness, 'free_heart', 1);
    expect(started).toBe(true);
    expect(harness.rewarded().showCalls).toBe(1);
    expect(harness.controller.getState()).toMatchObject({
      rewarded: 'showing',
      isFullScreenAdShowing: true,
    });
    harness.rewarded().emit({ type: 'opened' });
    expect(loggedParams(harness, 'ad_shown')).toEqual([
      { format: 'rewarded', placement: 'free_heart' },
    ]);
    expect(onEarned).not.toHaveBeenCalled();
    expect(onClosed).not.toHaveBeenCalled();
  });

  it('grants no bottle for an ad closed without the reward, and logs the placement', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness, 'add_bottle', 1);
    harness.rewarded().emit({ type: 'opened' });
    expect(loggedParams(harness, 'ad_shown')).toEqual([
      { format: 'rewarded', placement: 'add_bottle' },
    ]);
    harness.rewarded().emit({ type: 'closed' });
    expect(onEarned).not.toHaveBeenCalled();
    expect(onClosed).toHaveBeenCalledWith(false);
    expect(loggedParams(harness, 'ad_reward_earned')).toEqual([]);
  });

  it('grants once for a duplicate EARNED_REWARD, then closes with the reward', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness, 'double_coins', 25);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'earnedReward' });
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(onEarned).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_reward_earned')).toEqual([
      { placement: 'double_coins', amount: 25 },
    ]);
    harness.rewarded().emit({ type: 'closed' });
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(onClosed).toHaveBeenCalledWith(true);
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
    expect(harness.rewarded().loadCalls).toBe(2);
    harness.rewarded().emit({ type: 'closed' });
    expect(onClosed).toHaveBeenCalledTimes(1);
  });

  it('closes without a reward and grants nothing', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'closed' });
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(onClosed).toHaveBeenCalledWith(false);
    expect(onEarned).not.toHaveBeenCalled();
    expect(loggedParams(harness, 'ad_reward_earned')).toEqual([]);
  });

  it('closes without a reward when show() rejects, logging ad_failed', async () => {
    const harness = await ready();
    harness.rewarded().showBehaviour = 'reject';
    const { started, onEarned, onClosed } = watch(harness);
    expect(started).toBe(true);
    await flush();
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(onClosed).toHaveBeenCalledWith(false);
    expect(onEarned).not.toHaveBeenCalled();
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'rewarded', stage: 'show', reason: 'other' },
    ]);
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
  });

  it('closes without a reward on an ERROR with phase show', async () => {
    const harness = await ready();
    const { onClosed } = watch(harness);
    harness.rewarded().emit({ type: 'error', phase: 'show', reason: 'timeout' });
    expect(onClosed).toHaveBeenCalledWith(false);
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'rewarded', stage: 'show', reason: 'network' },
    ]);
  });

  it('honours a reward that arrives after the open timeout', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness, 'free_heart', 1);
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.rewarded);
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(onClosed).toHaveBeenCalledWith(false);
    expect(loggedParams(harness, 'ad_failed')).toEqual([
      { format: 'rewarded', stage: 'show', reason: 'other' },
    ]);
    harness.rewarded().emit({ type: 'opened' });
    expect(loggedParams(harness, 'ad_opened_late')).toEqual([
      { format: 'rewarded', placement: 'free_heart' },
    ]);
    harness.rewarded().emit({ type: 'earnedReward' });
    harness.rewarded().emit({ type: 'closed' });
    expect(onEarned).toHaveBeenCalledTimes(1);
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_reward_earned')).toEqual([
      { placement: 'free_heart', amount: 1 },
    ]);
  });
});

describe('when showRewarded may start, and pacing (T3, AC-22)', () => {
  it('returns false for a second show while one is on screen', async () => {
    const harness = await ready();
    expect(watch(harness).started).toBe(true);
    const second = watch(harness);
    expect(second.started).toBe(false);
    expect(harness.rewarded().showCalls).toBe(1);
    harness.rewarded().emit({ type: 'closed' });
    expect(second.onClosed).not.toHaveBeenCalled();
  });

  it('returns false, calling nothing, when no ad is loaded', async () => {
    const harness = createHarness();
    harness.controller.start();
    await flush();
    const { started, onEarned, onClosed } = watch(harness);
    expect(started).toBe(false);
    expect(harness.rewarded().showCalls).toBe(0);
    jest.runAllTimers();
    expect(onEarned).not.toHaveBeenCalled();
    expect(onClosed).not.toHaveBeenCalled();
  });

  it('blocks an interstitial within the minimum gap after a rewarded ad opens', async () => {
    const harness = await ready({
      settings: {
        interstitialEveryNLevels: 1,
        firstInterstitialLevel: 1,
        interstitialMinSeconds: 180,
      },
    });
    watch(harness);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'closed' });
    harness.advanceClock(179_000);
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(10, onContinue);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
    harness.advanceClock(1_000);
    harness.controller.continueWithInterstitial(11, jest.fn());
    expect(harness.interstitial().showCalls).toBe(1);
  });

  it('skips the next break, without resetting the count, so it shows after the level after (T0.3)', async () => {
    const harness = await ready({
      settings: {
        interstitialEveryNLevels: 3,
        firstInterstitialLevel: 1,
        interstitialMinSeconds: 0,
      },
    });
    harness.controller.continueWithInterstitial(1, jest.fn());
    harness.controller.continueWithInterstitial(2, jest.fn());
    watch(harness);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'closed' });
    const onContinue = jest.fn();
    harness.controller.continueWithInterstitial(3, onContinue);
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(harness.interstitial().showCalls).toBe(0);
    harness.controller.continueWithInterstitial(4, jest.fn());
    expect(harness.interstitial().showCalls).toBe(1);
  });

  it('skips only one break per rewarded ad, however many levels pass', async () => {
    const harness = await ready({
      settings: {
        interstitialEveryNLevels: 1,
        firstInterstitialLevel: 1,
        interstitialMinSeconds: 0,
      },
    });
    watch(harness);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'closed' });
    watch(harness);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'closed' });
    harness.controller.continueWithInterstitial(5, jest.fn());
    expect(harness.interstitial().showCalls).toBe(0);
    harness.controller.continueWithInterstitial(6, jest.fn());
    expect(harness.interstitial().showCalls).toBe(1);
  });

  it('skips no break for a rewarded ad that never opened', async () => {
    const harness = await ready({
      settings: {
        interstitialEveryNLevels: 1,
        firstInterstitialLevel: 1,
        interstitialMinSeconds: 0,
      },
    });
    watch(harness);
    harness.rewarded().emit({ type: 'error', phase: 'show', reason: 'show-failed' });
    harness.controller.continueWithInterstitial(5, jest.fn());
    expect(harness.interstitial().showCalls).toBe(1);
  });

  it('survives a throwing onEarned or onClosed', async () => {
    const harness = await ready();
    harness.controller.showRewarded({
      placement: 'double_coins',
      amount: 10,
      onEarned: () => {
        throw new Error('grant failed');
      },
      onClosed: () => {
        throw new Error('ui failed');
      },
    });
    expect(() => harness.rewarded().emit({ type: 'earnedReward' })).not.toThrow();
    expect(() => harness.rewarded().emit({ type: 'closed' })).not.toThrow();
    expect(loggedParams(harness, 'ad_reward_earned')).toHaveLength(1);
    expect(harness.controller.getState().isFullScreenAdShowing).toBe(false);
  });
});

describe('rewarded offers with No Ads (T4, AC-22)', () => {
  it('still loads and starts the rewarded ad', async () => {
    const harness = await ready({ noAds: true });
    expect(harness.rewarded().loadCalls).toBe(1);
    expect(watch(harness).started).toBe(true);
  });
});
