import { STARTING_COINS } from '@/player/coins';
import { DEFAULT_SETTINGS } from '@/player/defaults';
import { MAX_LIVES } from '@/player/lives';
import { DEFAULT_PROMPTS } from '@/player/prompts';
import { DEFAULT_REWARDS } from '@/player/rewards';
import type * as StoreModule from '@/player/store';

jest.mock('@/player/storage', () => ({
  readPlayerJson: jest.fn(),
  writePlayerJson: jest.fn(),
}));

type StorageMocks = Record<'readPlayerJson' | 'writePlayerJson', jest.Mock>;

async function flush(): Promise<void> {
  for (let index = 0; index < 10; index += 1) {
    await Promise.resolve();
  }
}

function setup(storedJson: string | null) {
  jest.resetModules();
  const storage = jest.requireMock<StorageMocks>('@/player/storage');
  storage.readPlayerJson.mockReset().mockResolvedValue(storedJson);
  storage.writePlayerJson.mockReset().mockResolvedValue(undefined);
  const store = jest.requireActual<typeof StoreModule>('@/player/store');
  return { storage, store };
}

beforeEach(() => {
  jest.useFakeTimers({ now: 70_000 });
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('resetPlayerData (AC-31)', () => {
  it('replaces the document with a fresh player, notifies and writes at once', async () => {
    const { storage, store } = setup(null);
    store.startPlayerHydration();
    await flush();
    store.updatePlayer((current) => ({
      ...current,
      coins: 9000,
      currentLevel: 30,
      bestStars: { '1': 3 },
      noAds: true,
      piggyCoins: 40,
      prompts: { ...current.prompts, wins: 20, rateDone: true },
      rewards: {
        ...current.rewards,
        dailyNextDay: 4,
        winStreak: 7,
        bestWinStreak: 9,
        chestLevel: 30,
      },
    }));
    await flush();
    storage.writePlayerJson.mockClear();
    const listener = jest.fn();
    store.subscribePlayer(listener);
    const before = store.getPlayerSnapshot();

    expect(store.resetPlayerData()).toBe(true);
    const data = store.getPlayerSnapshot();
    expect(data).not.toBe(before);
    expect(data).toMatchObject({
      schemaVersion: 4,
      coins: STARTING_COINS,
      currentLevel: 1,
      bestStars: {},
      lives: MAX_LIVES,
      settings: DEFAULT_SETTINGS,
      noAds: false,
      piggyCoins: 0,
      prompts: DEFAULT_PROMPTS,
      rewards: DEFAULT_REWARDS,
      freeUndosUsed: 0,
      createdAt: 70_000,
      updatedAt: 70_000,
    });
    expect(data.displayName).toMatch(/^Player \d{4}$/);
    expect(listener).toHaveBeenCalledTimes(1);

    await flush();
    expect(storage.writePlayerJson).toHaveBeenCalledTimes(1);
    expect(JSON.parse(storage.writePlayerJson.mock.calls[0][0] as string)).toEqual(data);
    jest.runAllTimers();
    await flush();
    expect(storage.writePlayerJson).toHaveBeenCalledTimes(1);
  });

  it('returns false and changes nothing before hydration', () => {
    const { storage, store } = setup(null);
    const before = store.getPlayerSnapshot();
    expect(store.resetPlayerData()).toBe(false);
    expect(store.getPlayerSnapshot()).toBe(before);
    expect(storage.writePlayerJson).not.toHaveBeenCalled();
  });

  it('returns false and changes nothing when saving is off for the session', async () => {
    const { storage, store } = setup(JSON.stringify({ schemaVersion: 5, coins: 5 }));
    store.startPlayerHydration();
    await flush();
    expect(store.getCanSavePlayer()).toBe(false);
    const before = store.getPlayerSnapshot();
    expect(store.resetPlayerData()).toBe(false);
    expect(store.getPlayerSnapshot()).toBe(before);
    await flush();
    expect(storage.writePlayerJson).not.toHaveBeenCalled();
  });
});
