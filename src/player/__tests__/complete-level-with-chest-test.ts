import { completeLevel } from '@/player/actions';
import { MAX_COINS } from '@/player/coins';
import { createDefaultPlayerData } from '@/player/defaults';
import { LIFE_REGEN_MS, MAX_LIVES } from '@/player/lives';
import { completeLevelWithChest } from '@/player/reward-actions';
import { DEFAULT_REWARDS } from '@/player/rewards';
import { type PlayerData, type StarRating } from '@/player/types';
import { DEFAULT_REMOTE_SETTINGS, type RemoteSettings } from '@/remote-settings/definitions';

/** AC-16: completing a level and paying its level chest in one commit. */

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

const NOW = new Date(2026, 11, 6, 10, 0, 0).getTime();

/** Levels 1 to `last`, each with 2 stars. */
function completed(last: number): Record<string, StarRating> {
  return Object.fromEntries(Array.from({ length: last }, (_, index) => [String(index + 1), 2]));
}

/** A player on `currentLevel`, having completed every level below it. */
function player(currentLevel: number, overrides: Partial<PlayerData> = {}): PlayerData {
  return {
    ...createDefaultPlayerData(0, () => 0),
    coins: 100,
    currentLevel,
    bestStars: completed(currentLevel - 1),
    livesUpdatedAt: NOW - 1000,
    ...overrides,
  };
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
  jest.useFakeTimers({ now: NOW });
  mockRemote.settings = DEFAULT_REMOTE_SETTINGS;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('completeLevelWithChest: level chests', () => {
  it('completes level 10 and pays its level chest, in one commit', () => {
    load(player(10));
    expect(completeLevelWithChest(10, 3)).toEqual({
      accepted: true,
      chest: { kind: 'level', coins: 50, refillsHearts: false },
    });
    expect(saved()).toMatchObject({ currentLevel: 11, coins: 150 });
    expect(saved().bestStars['10']).toBe(3);
    expect(saved().rewards).toEqual({ ...DEFAULT_REWARDS, chestLevel: 10 });
    expect(saved().lives).toBe(MAX_LIVES);
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('completes a level without a chest, in one commit', () => {
    load(player(9));
    expect(completeLevelWithChest(9, 2)).toEqual({ accepted: true, chest: null });
    expect(saved()).toMatchObject({ currentLevel: 10, coins: 100 });
    expect(saved().rewards.chestLevel).toBe(0);
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('caps the chest coins at the coin limit', () => {
    load(player(10, { coins: MAX_COINS - 10 }));
    expect(completeLevelWithChest(10, 1).chest).not.toBeNull();
    expect(saved().coins).toBe(MAX_COINS);
    expect(saved().rewards.chestLevel).toBe(10);
  });

  it('pays no chest for a replay, even one that improves the stars (a migrated player)', () => {
    load(player(12, { bestStars: { ...completed(11), '10': 1 } }));
    expect(completeLevelWithChest(10, 3)).toEqual({ accepted: true, chest: null });
    expect(saved().bestStars['10']).toBe(3);
    expect(saved()).toMatchObject({ coins: 100, rewards: DEFAULT_REWARDS });
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('accepts a replay that improves nothing without a commit', () => {
    load(player(12));
    expect(completeLevelWithChest(10, 2)).toEqual({ accepted: true, chest: null });
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });

  it('pays no chest at or below a chest level already paid', () => {
    load(player(10, { rewards: { ...DEFAULT_REWARDS, chestLevel: 20 } }));
    expect(completeLevelWithChest(10, 3)).toEqual({ accepted: true, chest: null });
    expect(saved()).toMatchObject({ coins: 100, currentLevel: 11 });
    expect(saved().rewards.chestLevel).toBe(20);
  });

  it.each([
    ['a locked level', 11, 3],
    ['level 0', 0, 3],
    ['a fractional level', 9.5, 3],
    ['invalid stars', 10, 4],
  ])('refuses %s and changes nothing', (_name, level, stars) => {
    const before = player(10);
    load(before);
    expect(completeLevelWithChest(level, stars)).toEqual({ accepted: false, chest: null });
    expect(mockStore.data).toBe(before);
    expect(mockStore).toMatchObject({ calls: 1, commits: 0 });
  });

  it('follows the remote chest settings', () => {
    mockRemote.settings = {
      ...DEFAULT_REMOTE_SETTINGS,
      levelChestEveryLevels: 3,
      levelChestCoins: 7,
    };
    load(player(3));
    expect(completeLevelWithChest(3, 3).chest).toEqual({
      kind: 'level',
      coins: 7,
      refillsHearts: false,
    });
    expect(saved().coins).toBe(107);
  });

  it('changes nothing before hydration', () => {
    load(null);
    expect(completeLevelWithChest(1, 3)).toEqual({ accepted: false, chest: null });
    expect(mockStore).toMatchObject({ data: null, calls: 1, commits: 0 });
  });
});

describe('completeLevelWithChest: the big chest', () => {
  it('pays the big chest and refills hearts from below full', () => {
    load(player(50, { lives: 2, livesUpdatedAt: NOW - 1000 }));
    expect(completeLevelWithChest(50, 3)).toEqual({
      accepted: true,
      chest: { kind: 'big', coins: 200, refillsHearts: true },
    });
    expect(saved()).toMatchObject({ coins: 300, lives: MAX_LIVES, livesUpdatedAt: NOW });
    expect(saved().rewards.chestLevel).toBe(50);
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('leaves full hearts and their timer as they are', () => {
    const livesUpdatedAt = NOW - 5000;
    load(player(50, { lives: MAX_LIVES, livesUpdatedAt }));
    expect(completeLevelWithChest(50, 3).chest?.kind).toBe('big');
    expect(saved()).toMatchObject({ coins: 300, lives: MAX_LIVES, livesUpdatedAt });
  });

  it('leaves hearts that have regenerated to full as they are', () => {
    const livesUpdatedAt = NOW - 5 * LIFE_REGEN_MS;
    load(player(50, { lives: 1, livesUpdatedAt }));
    expect(completeLevelWithChest(50, 3).chest?.kind).toBe('big');
    expect(saved()).toMatchObject({ lives: 1, livesUpdatedAt });
  });

  it('a level chest never touches hearts', () => {
    load(player(10, { lives: 2 }));
    completeLevelWithChest(10, 3);
    expect(saved()).toMatchObject({ lives: 2, livesUpdatedAt: NOW - 1000 });
  });
});

describe('completeLevel keeps its behaviour', () => {
  it('records the completion and pays no chest', () => {
    load(player(10));
    expect(completeLevel(10, 3)).toBe(true);
    expect(saved()).toMatchObject({ currentLevel: 11, coins: 100, rewards: DEFAULT_REWARDS });
    expect(mockStore).toMatchObject({ calls: 1, commits: 1 });
  });

  it('accepts a replay that improves nothing without a commit, and refuses a locked level', () => {
    load(player(12));
    expect(completeLevel(10, 2)).toBe(true);
    expect(completeLevel(13, 2)).toBe(false);
    expect(mockStore).toMatchObject({ calls: 2, commits: 0 });
  });
});
