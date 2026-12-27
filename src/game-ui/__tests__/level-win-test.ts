import { payLevelWin } from '@/game-ui/level-win';
import { createDefaultPlayerData } from '@/player/defaults';
import { MAX_LIVES } from '@/player/lives';
import { DEFAULT_REWARDS } from '@/player/rewards';
import { type PlayerData, type StarRating } from '@/player/types';
import { DEFAULT_REMOTE_SETTINGS, type RemoteSettings } from '@/remote-settings/definitions';

/** AC-5: paying a won level, its level chest and `level_chest_opened`. */

/** The mocked store: the document, and how often `updatePlayer` was called and committed. */
const mockStore: { data: PlayerData | null; calls: number; commits: number } = {
  data: null,
  calls: 0,
  commits: 0,
};
const mockRemote: { settings: RemoteSettings | null } = { settings: null };

jest.mock('@/remote-settings', () => ({ getRemoteSettings: () => mockRemote.settings }));
jest.mock('@/ads', () => ({ countCompletedLevel: jest.fn() }));
jest.mock('@/analytics', () => ({ logEvent: jest.fn() }));

jest.mock('@/player/store', () => ({
  getPlayerSnapshot: () => mockStore.data,
  updatePlayer: (recipe: (current: PlayerData, now: number) => PlayerData) => {
    mockStore.calls += 1;
    const current = mockStore.data;
    if (current === null) {
      return false;
    }
    const now = Date.now();
    const next = recipe(current, now);
    if (next === current) {
      return false;
    }
    mockStore.data = { ...next, updatedAt: now };
    mockStore.commits += 1;
    return true;
  },
}));

const analytics = jest.requireMock<{ logEvent: jest.Mock }>('@/analytics');

const NOW = new Date(2026, 11, 6, 10, 0, 0).getTime();
const START_COINS = 100;

/** Levels 1 to `last`, each with 2 stars. */
function completed(last: number): Record<string, StarRating> {
  return Object.fromEntries(Array.from({ length: last }, (_, index) => [String(index + 1), 2]));
}

/** A player on `currentLevel`, having completed every level below it. */
function load(currentLevel: number, overrides: Partial<PlayerData> = {}): void {
  mockStore.data = {
    ...createDefaultPlayerData(0, () => 0),
    coins: START_COINS,
    currentLevel,
    bestStars: completed(currentLevel - 1),
    livesUpdatedAt: NOW - 1000,
    ...overrides,
  };
  mockStore.calls = 0;
  mockStore.commits = 0;
}

function saved(): PlayerData {
  if (mockStore.data === null) {
    throw new Error('no player');
  }
  return mockStore.data;
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  mockRemote.settings = DEFAULT_REMOTE_SETTINGS;
  analytics.logEvent.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('payLevelWin', () => {
  it('pays the level 10 chest the first time and logs it once', () => {
    load(10);
    expect(payLevelWin({ level: 10, stars: 3, winCoins: 25 })).toEqual({
      accepted: true,
      chest: { kind: 'level', coins: 50, refillsHearts: false },
    });
    expect(analytics.logEvent).toHaveBeenCalledTimes(1);
    expect(analytics.logEvent).toHaveBeenCalledWith('level_chest_opened', {
      level: 10,
      coins: 50,
      hearts: 0,
    });
  });

  it('adds the level reward and the chest coins to the balance', () => {
    load(10);
    payLevelWin({ level: 10, stars: 3, winCoins: 25 });
    expect(saved().coins).toBe(START_COINS + 25 + 50);
    expect(saved().rewards.chestLevel).toBe(10);
    // The level reward, then the completion and its chest.
    expect(mockStore).toMatchObject({ calls: 2, commits: 2 });
  });

  it('pays the big chest at level 50 and fills the hearts', () => {
    load(50, { lives: 2, rewards: { ...DEFAULT_REWARDS, chestLevel: 40 } });
    expect(payLevelWin({ level: 50, stars: 2, winCoins: 40 }).chest).toEqual({
      kind: 'big',
      coins: 200,
      refillsHearts: true,
    });
    expect(analytics.logEvent).toHaveBeenCalledTimes(1);
    expect(analytics.logEvent).toHaveBeenCalledWith('level_chest_opened', {
      level: 50,
      coins: 200,
      hearts: 5,
    });
    expect(saved().lives).toBe(MAX_LIVES);
    expect(saved().coins).toBe(START_COINS + 40 + 200);
  });

  it('logs nothing for a level that is not a chest level', () => {
    load(9);
    expect(payLevelWin({ level: 9, stars: 3, winCoins: 10 })).toEqual({
      accepted: true,
      chest: null,
    });
    expect(analytics.logEvent).not.toHaveBeenCalled();
  });

  it('pays no chest and logs nothing for a replay of level 10', () => {
    load(12, { rewards: { ...DEFAULT_REWARDS, chestLevel: 10 } });
    expect(payLevelWin({ level: 10, stars: 3, winCoins: 0 })).toEqual({
      accepted: true,
      chest: null,
    });
    expect(saved().coins).toBe(START_COINS);
    expect(analytics.logEvent).not.toHaveBeenCalled();
  });

  it('refuses a locked level and logs nothing', () => {
    load(10);
    expect(payLevelWin({ level: 11, stars: 3, winCoins: 0 })).toEqual({
      accepted: false,
      chest: null,
    });
    expect(analytics.logEvent).not.toHaveBeenCalled();
  });

  it('does not add coins when the win pays no level reward', () => {
    load(12);
    payLevelWin({ level: 10, stars: 3, winCoins: 0 });
    // Only completeLevelWithChest called updatePlayer: addCoins was not called.
    expect(mockStore.calls).toBe(1);
  });
});
