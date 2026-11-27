import { ANALYTICS_FAILED_WARNING, createAnalytics } from '@/analytics/analytics';
import { type NativeFirebase } from '@/native-firebase/types';

const A1 = 'An analytics event could not be logged; analytics errors are ignored.';

function fakeNative() {
  const analytics = {
    logEvent: jest.fn<void, [string, Readonly<Record<string, string | number>>]>(),
    logScreenView: jest.fn<Promise<void>, [string]>(() => Promise.resolve()),
  };
  const remoteConfig = {
    setMinimumFetchIntervalMillis: jest.fn(),
    ensureInitialized: jest.fn(),
    getAll: jest.fn(),
    fetchAndActivate: jest.fn(),
  };
  const native: NativeFirebase = { analytics, remoteConfig };
  return { native, analytics, remoteConfig };
}

/** Lets pending promise callbacks run. */
async function flush(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

describe('analytics without native Firebase (T4)', () => {
  it('does nothing and never throws', () => {
    const getNative = jest.fn(() => null);
    const warn = jest.fn();
    const { logEvent, logScreenView } = createAnalytics({ getNative, warn });
    expect(logEvent('level_start', { level: 1, tier: 'easy' })).toBeUndefined();
    expect(logEvent('out_of_hearts')).toBeUndefined();
    expect(logScreenView('home')).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  it('makes no native calls', () => {
    const { native, analytics, remoteConfig } = fakeNative();
    let isOn = false;
    const { logEvent, logScreenView } = createAnalytics({
      getNative: () => (isOn ? native : null),
      warn: jest.fn(),
    });
    logEvent('hearts_refill');
    logScreenView('game');
    for (const mock of [...Object.values(analytics), ...Object.values(remoteConfig)]) {
      expect(mock).not.toHaveBeenCalled();
    }
    isOn = true;
    logEvent('hearts_refill');
    expect(analytics.logEvent).toHaveBeenCalledTimes(1);
  });

  it('never throws when getNative throws', () => {
    const warn = jest.fn();
    const { logEvent, logScreenView } = createAnalytics({
      getNative: () => {
        throw new Error('boom');
      },
      warn,
    });
    expect(() => logEvent('out_of_hearts')).not.toThrow();
    expect(() => logScreenView('home')).not.toThrow();
  });
});

describe('analytics with native Firebase (T5)', () => {
  it('uses the A1 message from Table W', () => {
    expect(ANALYTICS_FAILED_WARNING).toBe(A1);
  });

  it('forwards the name and params unchanged', () => {
    const { native, analytics } = fakeNative();
    const { logEvent } = createAnalytics({ getNative: () => native, warn: jest.fn() });
    const params = { level: 12, stars: 2, coins: 15, helper_uses: 1, seconds: 42 } as const;
    logEvent('level_complete', params);
    expect(analytics.logEvent).toHaveBeenCalledWith('level_complete', params);
    expect(analytics.logEvent.mock.calls[0][1]).toBe(params);
  });

  it('sends {} for an event with no parameters', () => {
    const { native, analytics } = fakeNative();
    const { logEvent } = createAnalytics({ getNative: () => native, warn: jest.fn() });
    logEvent('out_of_hearts');
    logEvent('hearts_refill');
    expect(analytics.logEvent).toHaveBeenNthCalledWith(1, 'out_of_hearts', {});
    expect(analytics.logEvent).toHaveBeenNthCalledWith(2, 'hearts_refill', {});
  });

  it('sends the screen to the adapter, which sets screen_name and screen_class', () => {
    const { native, analytics } = fakeNative();
    const { logScreenView } = createAnalytics({ getNative: () => native, warn: jest.fn() });
    logScreenView('leaderboard');
    expect(analytics.logScreenView).toHaveBeenCalledWith('leaderboard');
  });

  it('catches a throwing logEvent and warns A1 once per session, with the event name', () => {
    const { native, analytics } = fakeNative();
    analytics.logEvent.mockImplementation(() => {
      throw new Error('invalid params');
    });
    const warn = jest.fn();
    const { logEvent } = createAnalytics({ getNative: () => native, warn });
    expect(() => logEvent('coin_spend', { item: 'undo', amount: 10 })).not.toThrow();
    expect(() => logEvent('hearts_refill')).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(A1, 'coin_spend');
  });

  it('catches a rejecting screen view and warns A1 with screen_view', async () => {
    const { native, analytics } = fakeNative();
    analytics.logScreenView.mockRejectedValue(new Error('native failure'));
    const warn = jest.fn();
    const { logScreenView } = createAnalytics({ getNative: () => native, warn });
    expect(logScreenView('home')).toBeUndefined();
    logScreenView('shop');
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(A1, 'screen_view');
  });

  it('catches a throwing screen view', () => {
    const { native, analytics } = fakeNative();
    analytics.logScreenView.mockImplementation(() => {
      throw new Error('invalid');
    });
    const warn = jest.fn();
    const { logScreenView } = createAnalytics({ getNative: () => native, warn });
    expect(() => logScreenView('game')).not.toThrow();
    expect(warn).toHaveBeenCalledWith(A1, 'screen_view');
  });

  it('shares one A1 warning between events and screen views', async () => {
    const { native, analytics } = fakeNative();
    analytics.logEvent.mockImplementation(() => {
      throw new Error('invalid');
    });
    analytics.logScreenView.mockRejectedValue(new Error('native failure'));
    const warn = jest.fn();
    const { logEvent, logScreenView } = createAnalytics({ getNative: () => native, warn });
    logEvent('level_fail', { level: 4, reason: 'timeout' });
    logScreenView('home');
    await flush();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(A1, 'level_fail');
  });
});
