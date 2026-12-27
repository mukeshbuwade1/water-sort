import { isAdServerReachable, isInternetReachable } from '@/ads';
import {
  AD_WAIT_TIMEOUT_MS,
  limitAdWait,
  type PanelContext,
  runPanelStep,
} from '@/game-ui/use-add-bottle-ad-panel';

jest.mock('@/ads', () => ({
  getRewardedAvailability: jest.fn(),
  isAdServerReachable: jest.fn(),
  isInternetReachable: jest.fn(),
  retryRewardedAd: jest.fn(),
  subscribeRewardedAvailability: jest.fn(),
  useRewardedAvailability: jest.fn(),
}));

const isOnline = jest.mocked(isInternetReachable);
const reachesAds = jest.mocked(isAdServerReachable);

beforeEach(() => {
  isOnline.mockResolvedValue(true);
  reachesAds.mockResolvedValue(true);
});

function panel() {
  const onFree = jest.fn();
  const onWatch = jest.fn();
  const context: PanelContext = {
    setIsOpen: jest.fn(),
    setNote: jest.fn(),
    callbacksRef: { current: { onFree, onWatch } },
    attemptRef: { current: 0 },
    waitingRef: { current: true },
  };
  return { context, onFree };
}

async function settle() {
  for (let index = 0; index < 5; index += 1) {
    await Promise.resolve();
  }
}

describe('runPanelStep: the Add Bottle ad panel while it waits', () => {
  it('keeps waiting while the ad loads, and keeps the panel for a loaded ad', () => {
    const { context, onFree } = panel();
    runPanelStep('loading', context);
    runPanelStep('ready', context);
    expect(context.setIsOpen).not.toHaveBeenCalled();
    expect(context.setNote).not.toHaveBeenCalled();
    expect(onFree).not.toHaveBeenCalled();
    expect(context.waitingRef.current).toBe(true);
  });

  it('adds the bottle free and closes when the build has no rewarded ads', () => {
    const { context, onFree } = panel();
    runPanelStep('off', context);
    expect(context.setIsOpen).toHaveBeenCalledWith(false);
    expect(onFree).toHaveBeenCalledTimes(1);
    expect(context.waitingRef.current).toBe(false);
  });

  it("says ads can't load, and adds no bottle, when they can't be reached", () => {
    const { context, onFree } = panel();
    runPanelStep('unreachable', context);
    expect(context.setNote).toHaveBeenCalledWith('blocked');
    expect(onFree).not.toHaveBeenCalled();
    expect(context.waitingRef.current).toBe(false);
  });

  it('adds the bottle free for no fill when the phone is online', async () => {
    isOnline.mockResolvedValue(true);
    const { context, onFree } = panel();
    runPanelStep('noFill', context);
    expect(onFree).not.toHaveBeenCalled();
    await settle();
    expect(onFree).toHaveBeenCalledTimes(1);
    expect(context.setIsOpen).toHaveBeenCalledWith(false);
  });

  it('says the phone is offline, and adds no bottle, for no fill while offline', async () => {
    isOnline.mockResolvedValue(false);
    const { context, onFree } = panel();
    runPanelStep('noFill', context);
    await settle();
    expect(context.setNote).toHaveBeenCalledWith('offline');
    expect(onFree).not.toHaveBeenCalled();
  });

  it('drops an internet check overtaken by a later step, close or retry', async () => {
    isOnline.mockResolvedValue(true);
    const { context, onFree } = panel();
    runPanelStep('noFill', context);
    runPanelStep('loading', context);
    await settle();
    expect(onFree).not.toHaveBeenCalled();
  });

  it('closes, without a bottle, when an ad is on screen', () => {
    const { context, onFree } = panel();
    runPanelStep('showing', context);
    expect(context.setIsOpen).toHaveBeenCalledWith(false);
    expect(onFree).not.toHaveBeenCalled();
  });

  it("says ads can't load for no fill when ad servers are blocked", async () => {
    reachesAds.mockResolvedValue(false);
    const { context, onFree } = panel();
    runPanelStep('noFill', context);
    await settle();
    expect(context.setNote).toHaveBeenCalledWith('blocked');
    expect(onFree).not.toHaveBeenCalled();
  });
});

describe('limitAdWait: the wait for an ad ends', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('at once when the phone is offline', async () => {
    isOnline.mockResolvedValue(false);
    const { context, onFree } = panel();
    limitAdWait(context);
    await settle();
    expect(context.setNote).toHaveBeenCalledWith('offline');
    expect(onFree).not.toHaveBeenCalled();
  });

  it('after the time limit when the ad network never answers', async () => {
    const { context, onFree } = panel();
    limitAdWait(context);
    await settle();
    expect(context.setNote).not.toHaveBeenCalled();
    jest.advanceTimersByTime(AD_WAIT_TIMEOUT_MS);
    await settle();
    expect(context.setNote).toHaveBeenCalledWith('blocked');
    expect(onFree).not.toHaveBeenCalled();
  });

  it('not once cancelled', async () => {
    const { context } = panel();
    limitAdWait(context)();
    jest.advanceTimersByTime(AD_WAIT_TIMEOUT_MS);
    await settle();
    expect(context.setNote).not.toHaveBeenCalled();
  });
});
