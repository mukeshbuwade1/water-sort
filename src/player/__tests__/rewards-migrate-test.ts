import { createDefaultPlayerData } from '@/player/defaults';
import { parseStoredPlayerData } from '@/player/migrate';
import { DEFAULT_PROMPTS } from '@/player/prompts';
import {
  copyRewards,
  DAILY_REWARD_DAYS,
  DEFAULT_REWARDS,
  MAX_WIN_STREAK,
  type PlayerRewards,
} from '@/player/rewards';
import { CURRENT_SCHEMA_VERSION } from '@/player/types';

const NOW = 50_000;
const random = () => 0.5;

const REWARD_KEYS = [
  'dailyNextDay',
  'dailyLastClaimDate',
  'winStreak',
  'bestWinStreak',
  'chestLevel',
];

/** A clean stored schema 2 document, as a schema 2 build wrote it. */
const SCHEMA_2 = {
  schemaVersion: 2,
  displayName: 'Old Player',
  coins: 340,
  currentLevel: 40,
  bestStars: { '1': 3, '39': 2 },
  lives: 4,
  livesUpdatedAt: 1000,
  settings: { sound: true, music: false, vibration: true },
  noAds: true,
  piggyCoins: 25,
  prompts: { ...DEFAULT_PROMPTS, wins: 7, signInShown: 1 },
  createdAt: 100,
  updatedAt: 2000,
};

/** The same player in schema 1: no prompts and no rewards. */
const { prompts: _prompts, ...SCHEMA_1 } = { ...SCHEMA_2, schemaVersion: 1 };

const VALID_REWARDS: PlayerRewards = {
  dailyNextDay: 4,
  dailyLastClaimDate: '2026-12-05',
  winStreak: 6,
  bestWinStreak: 11,
  chestLevel: 30,
};

function parse(value: unknown) {
  return parseStoredPlayerData(JSON.stringify(value), NOW, random);
}

/** A schema 3 document holding `rewards`. */
function withRewards(rewards: unknown): Record<string, unknown> {
  return { ...SCHEMA_2, schemaVersion: 3, rewards };
}

function readRewards(rewards: unknown): PlayerRewards {
  return parse(withRewards(rewards)).data.rewards;
}

describe('schema 3 defaults (AC-1)', () => {
  it('is schema 4, with rewards after prompts and before freeUndosUsed', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(4);
    const data = createDefaultPlayerData(NOW, random);
    const keys = Object.keys(data);
    expect(keys.indexOf('rewards')).toBe(keys.indexOf('prompts') + 1);
    expect(keys.indexOf('freeUndosUsed')).toBe(keys.indexOf('rewards') + 1);
  });

  it('starts with a copy of the frozen default rewards', () => {
    const data = createDefaultPlayerData(NOW, random);
    expect(data.rewards).toEqual({
      dailyNextDay: 0,
      dailyLastClaimDate: null,
      winStreak: 0,
      bestWinStreak: 0,
      chestLevel: 0,
    });
    expect(data.rewards).not.toBe(DEFAULT_REWARDS);
    expect(Object.isFrozen(DEFAULT_REWARDS)).toBe(true);
    expect(Object.isFrozen(data.rewards)).toBe(false);
    expect(Object.keys(DEFAULT_REWARDS)).toEqual(REWARD_KEYS);
  });

  it('has the limits', () => {
    expect(DAILY_REWARD_DAYS).toBe(7);
    expect(MAX_WIN_STREAK).toBe(999_999_999);
  });

  it('copies exactly the five keys, in canonical order', () => {
    // `chestLevel` first and an extra key: the copy must reorder and drop.
    const source = Object.assign({ chestLevel: 0, extra: 'x' }, VALID_REWARDS);
    const copy = copyRewards(source);
    expect(copy).toEqual(VALID_REWARDS);
    expect(copy).not.toBe(source);
    expect(Object.keys(copy)).toEqual(REWARD_KEYS);
  });
});

describe('local migration of rewards (AC-2)', () => {
  it('repairs a schema 2 document into schema 4, keeping every other field', () => {
    const { data, status } = parse(SCHEMA_2);
    expect(status).toBe('repaired');
    expect(data).toEqual({
      ...SCHEMA_2,
      schemaVersion: 4,
      rewards: DEFAULT_REWARDS,
      freeUndosUsed: 0,
    });
    expect(data.rewards).not.toBe(DEFAULT_REWARDS);
  });

  it('repairs a schema 1 document into schema 4, with default prompts and rewards', () => {
    const { data, status } = parse(SCHEMA_1);
    expect(status).toBe('repaired');
    expect(data).toEqual({
      ...SCHEMA_1,
      schemaVersion: 4,
      prompts: DEFAULT_PROMPTS,
      rewards: DEFAULT_REWARDS,
      freeUndosUsed: 0,
    });
  });

  it('reads a clean schema 4 document as current', () => {
    const stored = { ...createDefaultPlayerData(NOW, random), rewards: VALID_REWARDS };
    const json = JSON.stringify(stored);
    expect(parseStoredPlayerData(json, NOW, random)).toEqual({ data: stored, status: 'current' });
  });

  it('reads a document from a newer schema as newer', () => {
    expect(parse({ ...withRewards(VALID_REWARDS), schemaVersion: 5 }).status).toBe('newer');
  });

  it('floors and clamps each number like the other counts', () => {
    expect(
      readRewards({
        dailyNextDay: 9.7,
        dailyLastClaimDate: '2026-12-05',
        winStreak: 2.9,
        bestWinStreak: 2_000_000_000,
        chestLevel: 20_000,
      }),
    ).toEqual({
      dailyNextDay: 6,
      dailyLastClaimDate: '2026-12-05',
      winStreak: 2,
      bestWinStreak: MAX_WIN_STREAK,
      chestLevel: 9999,
    });
    expect(
      readRewards({ ...VALID_REWARDS, dailyNextDay: -3, winStreak: -1, chestLevel: -5 }),
    ).toEqual({ ...VALID_REWARDS, dailyNextDay: 0, winStreak: 0, chestLevel: 0 });
  });

  it('uses the default for each non-number', () => {
    expect(
      readRewards({
        dailyNextDay: '3',
        dailyLastClaimDate: null,
        winStreak: null,
        bestWinStreak: Infinity,
        chestLevel: true,
      }),
    ).toEqual(DEFAULT_REWARDS);
  });

  it('raises bestWinStreak to winStreak when it is lower', () => {
    expect(readRewards({ ...VALID_REWARDS, winStreak: 12, bestWinStreak: 5 })).toMatchObject({
      winStreak: 12,
      bestWinStreak: 12,
    });
    expect(readRewards({ ...VALID_REWARDS, winStreak: 12, bestWinStreak: 'x' })).toMatchObject({
      winStreak: 12,
      bestWinStreak: 12,
    });
  });

  it.each([
    '2026-13-01',
    '2027-02-29',
    '1999-12-31',
    '2026-12-6',
    ' 2026-12-06',
    20261206,
    true,
    undefined,
  ])('turns the invalid date %p into null', (dailyLastClaimDate) => {
    expect(readRewards({ ...VALID_REWARDS, dailyLastClaimDate }).dailyLastClaimDate).toBeNull();
  });

  it('keeps a valid leap day', () => {
    expect(
      readRewards({ ...VALID_REWARDS, dailyLastClaimDate: '2028-02-29' }).dailyLastClaimDate,
    ).toBe('2028-02-29');
  });

  it.each(['x', 5, null, []])('gives the defaults for a non-object rewards %p', (rewards) => {
    const result = readRewards(rewards);
    expect(result).toEqual(DEFAULT_REWARDS);
    expect(result).not.toBe(DEFAULT_REWARDS);
  });

  it('drops unknown keys inside rewards and keeps canonical order', () => {
    const { data, status } = parse(
      withRewards({ chestLevel: 10, extra: 'x', winStreak: 3, bestWinStreak: 3 }),
    );
    expect(status).toBe('repaired');
    expect(Object.keys(data.rewards)).toEqual(REWARD_KEYS);
    expect(data.rewards).toEqual({
      ...DEFAULT_REWARDS,
      chestLevel: 10,
      winStreak: 3,
      bestWinStreak: 3,
    });
  });
});
