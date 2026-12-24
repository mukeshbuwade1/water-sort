import type * as SessionModule from '@/game-ui/daily-reward-session';

type StorageMock = { getItem: jest.Mock; setItem: jest.Mock };

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

function storage(): StorageMock {
  return jest.requireMock<{ default: StorageMock }>('@react-native-async-storage/async-storage')
    .default;
}

/** Each test loads a fresh module, as a new app launch. */
function loadSession(stored: string | null = null): typeof SessionModule {
  jest.resetModules();
  storage().getItem.mockResolvedValue(stored);
  storage().setItem.mockResolvedValue(undefined);
  return jest.requireActual<typeof SessionModule>('@/game-ui/daily-reward-session');
}

describe('the DAILY REWARD "shown on" date', () => {
  it('is null at launch until loaded', () => {
    expect(loadSession('2026-12-06').getDailyRewardShownOn()).toBeNull();
  });

  it('loads the date stored by an earlier launch', async () => {
    const session = loadSession('2026-12-06');
    await session.startDailyRewardSession();
    expect(session.getDailyRewardShownOn()).toBe('2026-12-06');
  });

  it('keeps a date marked before the load finishes', async () => {
    const session = loadSession('2026-12-05');
    const loading = session.startDailyRewardSession();
    session.markDailyRewardShownOn('2026-12-06');
    await loading;
    expect(session.getDailyRewardShownOn()).toBe('2026-12-06');
  });

  it('stores each mark on the device', () => {
    const session = loadSession();
    session.markDailyRewardShownOn('2026-12-06');
    session.markDailyRewardShownOn('2026-12-07');
    expect(session.getDailyRewardShownOn()).toBe('2026-12-07');
    expect(storage().setItem).toHaveBeenLastCalledWith(
      session.DAILY_REWARD_SHOWN_ON_KEY,
      '2026-12-07',
    );
  });

  it('counts a failed read as never shown', async () => {
    const session = loadSession();
    storage().getItem.mockRejectedValue(new Error('disk'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await session.startDailyRewardSession();
    expect(session.getDailyRewardShownOn()).toBeNull();
    warn.mockRestore();
  });
});
