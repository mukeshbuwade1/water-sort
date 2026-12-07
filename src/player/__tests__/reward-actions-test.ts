import { MAX_COINS } from '@/player/coins';
import { createDefaultPlayerData } from '@/player/defaults';
import {
  breakWinStreak,
  buyStreakSaver,
  claimDailyReward,
  recordStreakWin,
} from '@/player/reward-actions';
import { DEFAULT_REWARDS, MAX_WIN_STREAK, type PlayerRewards } from '@/player/rewards';
import { type PlayerData } from '@/player/types';
import { DEFAULT_REMOTE_SETTINGS, type RemoteSettings } from '@/remote-settings/definitions';

/** AC-16: the daily reward and win-streak actions, one commit each. */

/** The mocked store: the document, and how often `updatePlayer` was called and committed. */
const mockStore: { data: PlayerData | null; calls: number; commits: number } = {
  data: null,
  calls: 0,
  commits: 0,
};
const mockRemote: { settings: RemoteSettings | null } = { settings: null };

jest.mock('@/remote-settings', () => ({ getRemoteSettings: () => mockRemote.settings }));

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

/** 10:00 local time on 6 December 2026. */
const DEC_6 = new Date(2026, 11, 6, 10, 0, 0);

function player(coins: number, rewards: Partial<PlayerRewards> = {}): PlayerData {
  const data = createDefaultPlayerData(0, () => 0);
  return { ...data, coins, rewards: { ...DEFAULT_REWARDS, ...rewards } };
}

function load(data: PlayerData | null): void {
  mockStore.data = data;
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
  jest.useFakeTimers({ now: DEC_6 });
  mockRemote.settings = DEFAULT_REMOTE_SETTINGS;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('claimDailyReward', () => {
  it("pays Day 1 and records today's local date, in one commit", () => {
    load(player(100));
    expect(claimDailyReward()).toEqual({ dayIndex: 0, coins: 20 });
    expect(saved().coins).toBe(120);
    expect(saved().rewards).toEqual({
      ...DEFAULT_REWARDS,
      dailyNextDay: 1,
      dailyLastClaimDate: '2026-12-06',
    });
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('refuses a second claim on the same date, without a commit', () => {
    load(player(100, { dailyNextDay: 1, dailyLastClaimDate: '2026-12-06' }));
    expect(claimDailyReward()).toBeNull();
    expect(saved().coins).toBe(100);
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });

  it('pays the next day just after local midnight', () => {
    jest.setSystemTime(new Date(2026, 11, 7, 0, 0, 1));
    load(player(100, { dailyNextDay: 1, dailyLastClaimDate: '2026-12-06' }));
    expect(claimDailyReward()).toEqual({ dayIndex: 1, coins: 30 });
    expect(saved().rewards.dailyLastClaimDate).toBe('2026-12-07');
  });

  it('refuses a claim after the clock moved back', () => {
    load(player(100, { dailyNextDay: 3, dailyLastClaimDate: '2026-12-07' }));
    expect(claimDailyReward()).toBeNull();
    expect(mockStore.commits).toBe(0);
  });

  it('refuses a claim on a clock reset to 1970', () => {
    jest.setSystemTime(new Date(1970, 0, 2, 12, 0, 0));
    load(player(100));
    expect(claimDailyReward()).toBeNull();
    expect(mockStore.commits).toBe(0);
  });

  it('records the claim at the coin cap, capping the coins', () => {
    load(player(MAX_COINS - 5));
    expect(claimDailyReward()).toEqual({ dayIndex: 0, coins: 20 });
    expect(saved().coins).toBe(MAX_COINS);
    load(player(MAX_COINS));
    expect(claimDailyReward()).toEqual({ dayIndex: 0, coins: 20 });
    expect(saved().coins).toBe(MAX_COINS);
    expect(saved().rewards.dailyLastClaimDate).toBe('2026-12-06');
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('reads the remote settings when called', () => {
    load(player(100));
    mockRemote.settings = { ...DEFAULT_REMOTE_SETTINGS, dailyRewardCoins: [5, 6, 7, 8, 9, 10, 11] };
    expect(claimDailyReward()).toEqual({ dayIndex: 0, coins: 5 });
    expect(saved().coins).toBe(105);
  });

  it('changes nothing before hydration', () => {
    load(null);
    expect(claimDailyReward()).toBeNull();
    expect(mockStore).toMatchObject({ data: null, calls: 1, commits: 0 });
  });
});

describe('recordStreakWin', () => {
  it('adds a win and pays the bonus it reaches, in one commit', () => {
    load(player(100, { winStreak: 2, bestWinStreak: 2 }));
    expect(recordStreakWin()).toEqual({ winStreak: 3, bonusCoins: 20 });
    expect(saved().coins).toBe(120);
    expect(saved().rewards).toMatchObject({ winStreak: 3, bestWinStreak: 3 });
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('adds a win with no bonus, keeping a higher best streak', () => {
    load(player(100, { winStreak: 0, bestWinStreak: 8 }));
    expect(recordStreakWin()).toEqual({ winStreak: 1, bonusCoins: 0 });
    expect(saved().coins).toBe(100);
    expect(saved().rewards).toMatchObject({ winStreak: 1, bestWinStreak: 8 });
    expect(mockStore.commits).toBe(1);
  });

  it('caps the bonus at the coin limit', () => {
    load(player(MAX_COINS - 1, { winStreak: 9, bestWinStreak: 9 }));
    expect(recordStreakWin()).toEqual({ winStreak: 10, bonusCoins: 120 });
    expect(saved().coins).toBe(MAX_COINS);
  });

  it('changes nothing at MAX_WIN_STREAK', () => {
    const atCap = { winStreak: MAX_WIN_STREAK, bestWinStreak: MAX_WIN_STREAK };
    load(player(100, atCap));
    expect(recordStreakWin()).toEqual({ winStreak: MAX_WIN_STREAK, bonusCoins: 0 });
    expect(saved().rewards).toMatchObject(atCap);
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });

  it('follows the remote bonus amounts', () => {
    load(player(100, { winStreak: 4, bestWinStreak: 4 }));
    mockRemote.settings = { ...DEFAULT_REMOTE_SETTINGS, streakBonus5WinsCoins: 0 };
    expect(recordStreakWin()).toEqual({ winStreak: 5, bonusCoins: 0 });
    expect(saved().coins).toBe(100);
  });

  it('changes nothing before hydration', () => {
    load(null);
    expect(recordStreakWin()).toBeNull();
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });
});

describe('breakWinStreak', () => {
  it('resets the streak and keeps the best one, in one commit', () => {
    load(player(100, { winStreak: 5, bestWinStreak: 9 }));
    expect(breakWinStreak()).toBe(true);
    expect(saved().rewards).toMatchObject({ winStreak: 0, bestWinStreak: 9 });
    expect(saved().coins).toBe(100);
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('returns false without a commit when the streak is already 0', () => {
    load(player(100, { winStreak: 0, bestWinStreak: 9 }));
    expect(breakWinStreak()).toBe(false);
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });

  it('changes nothing before hydration', () => {
    load(null);
    expect(breakWinStreak()).toBe(false);
    expect(mockStore.commits).toBe(0);
  });
});

describe('buyStreakSaver', () => {
  // The failure already reset the stored streak when the saver was offered.
  it('spends the price and gives the broken streak back, in one commit', () => {
    load(player(100, { winStreak: 0, bestWinStreak: 7 }));
    expect(buyStreakSaver(3)).toBe(true);
    expect(saved().coins).toBe(40);
    expect(saved().rewards).toMatchObject({ winStreak: 3, bestWinStreak: 7 });
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('spends exactly the balance when it equals the price', () => {
    load(player(60, { winStreak: 0, bestWinStreak: 3 }));
    expect(buyStreakSaver(3)).toBe(true);
    expect(saved().coins).toBe(0);
    expect(saved().rewards.winStreak).toBe(3);
  });

  it('never lowers a stored streak that is already higher, and raises the best one', () => {
    load(player(100, { winStreak: 9, bestWinStreak: 9 }));
    expect(buyStreakSaver(4)).toBe(true);
    expect(saved().rewards).toMatchObject({ winStreak: 9, bestWinStreak: 9 });
    load(player(100, { winStreak: 0, bestWinStreak: 2 }));
    expect(buyStreakSaver(5)).toBe(true);
    expect(saved().rewards).toMatchObject({ winStreak: 5, bestWinStreak: 5 });
  });

  it.each([
    ['the streak is too short', 2, 1000],
    ['the player cannot afford it', 3, 59],
  ])('returns false and changes nothing when %s', (_reason, streak, coins) => {
    load(player(coins, { winStreak: 0, bestWinStreak: streak }));
    expect(buyStreakSaver(streak)).toBe(false);
    expect(saved().coins).toBe(coins);
    expect(saved().rewards.winStreak).toBe(0);
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });

  it('follows the remote price and minimum streak', () => {
    mockRemote.settings = {
      ...DEFAULT_REMOTE_SETTINGS,
      streakSaverCostCoins: 100,
      streakSaverMinStreak: 5,
    };
    load(player(500, { winStreak: 0, bestWinStreak: 5 }));
    expect(buyStreakSaver(4)).toBe(false);
    expect(buyStreakSaver(5)).toBe(true);
    expect(saved().coins).toBe(400);
  });

  it('changes nothing before hydration', () => {
    load(null);
    expect(buyStreakSaver(3)).toBe(false);
    expect(mockStore.commits).toBe(0);
  });
});
