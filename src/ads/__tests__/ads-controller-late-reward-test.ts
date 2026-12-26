import {
  type AdsHarness,
  createHarness,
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

async function ready(): Promise<AdsHarness> {
  const harness = createHarness();
  await startWithLoadedAds(harness);
  return harness;
}

function watch(harness: AdsHarness, placement: RewardedPlacement, amount: number) {
  const onEarned = jest.fn<void, [boolean]>();
  const onClosed = jest.fn<void, [boolean]>();
  harness.controller.showRewarded({ placement, amount, onEarned, onClosed });
  return { onEarned, onClosed };
}

/** Shows a rewarded ad that opens and closes with no reward, then loads the next one. */
function watchWithoutReward(harness: AdsHarness) {
  const show = watch(harness, 'shop_coins', 20);
  harness.rewarded().emit({ type: 'opened' });
  harness.rewarded().emit({ type: 'closed' });
  harness.rewarded().emit({ type: 'loaded' });
  return show;
}

describe('a late reward (T0.5: never silent, and only for its own show)', () => {
  it('grants a reward that arrives on time as not late, before the show closes', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness, 'double_coins', 10);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(onEarned).toHaveBeenCalledWith(false);
    harness.rewarded().emit({ type: 'closed' });
    expect(onClosed).toHaveBeenCalledWith(true);
  });

  it('grants a reward that arrives after CLOSED as late, so it confirms itself', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness, 'double_coins', 10);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'closed' });
    expect(onClosed).toHaveBeenCalledWith(false);
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(onEarned).toHaveBeenCalledTimes(1);
    expect(onEarned).toHaveBeenCalledWith(true);
    expect(loggedParams(harness, 'ad_reward_earned')).toEqual([
      { placement: 'double_coins', amount: 10 },
    ]);
  });

  it('grants a reward as late when its ad opened after the open timeout', async () => {
    const harness = await ready();
    const { onEarned, onClosed } = watch(harness, 'free_heart', 1);
    jest.advanceTimersByTime(FULL_SCREEN_AD_OPEN_TIMEOUT_MS.rewarded);
    expect(onClosed).toHaveBeenCalledWith(false);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(onEarned).toHaveBeenCalledWith(true);
  });

  it('credits a reward that arrives after the next show started, before it opened, to the earlier show', async () => {
    const harness = await ready();
    const first = watchWithoutReward(harness);
    const second = watch(harness, 'free_heart', 1);
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(first.onEarned).toHaveBeenCalledWith(true);
    expect(second.onEarned).not.toHaveBeenCalled();
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(second.onEarned).toHaveBeenCalledWith(false);
    expect(first.onEarned).toHaveBeenCalledTimes(1);
    expect(loggedParams(harness, 'ad_reward_earned')).toEqual([
      { placement: 'shop_coins', amount: 20 },
      { placement: 'free_heart', amount: 1 },
    ]);
  });

  it('credits a reward once the next show opened to that show', async () => {
    const harness = await ready();
    const first = watchWithoutReward(harness);
    const second = watch(harness, 'free_heart', 1);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(second.onEarned).toHaveBeenCalledWith(false);
    expect(first.onEarned).not.toHaveBeenCalled();
  });

  it('ignores a second reward for a show that already earned one', async () => {
    const harness = await ready();
    const { onEarned } = watch(harness, 'double_coins', 10);
    harness.rewarded().emit({ type: 'opened' });
    harness.rewarded().emit({ type: 'earnedReward' });
    harness.rewarded().emit({ type: 'closed' });
    harness.rewarded().emit({ type: 'earnedReward' });
    expect(onEarned).toHaveBeenCalledTimes(1);
  });
});
