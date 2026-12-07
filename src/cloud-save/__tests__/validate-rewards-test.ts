import { C, L, RAW } from '@/cloud-save/__fixtures__/player-data';
import { readCloudPlayerData, type CloudReadResult } from '@/cloud-save/validate';
import { MAX_WIN_STREAK } from '@/player/rewards';
import { MAX_LEVEL } from '@/utils/level';

/** AC-4: reading `rewards` (schema 3) from the untrusted cloud copy. */

const NOW = 10_000_000;

type OkResult = Extract<CloudReadResult, { status: 'ok' }>;

function readOk(raw: unknown): OkResult {
  const result = readCloudPlayerData(raw, L, NOW);
  if (result.status !== 'ok') {
    throw new Error(`expected ok, got ${result.status}`);
  }
  return result;
}

/** RAW with `rewards` replaced, or removed when `rewards` is `undefined`. */
function withRewards(rewards: unknown, schemaVersion: unknown = RAW.schemaVersion) {
  const raw: Record<string, unknown> = { ...RAW, schemaVersion };
  if (rewards === undefined) {
    delete raw.rewards;
  } else {
    raw.rewards = rewards;
  }
  return raw;
}

/** C's rewards with some keys replaced. */
function cloudRewards(overrides: Record<string, unknown>): Record<string, unknown> {
  return { ...C.rewards, ...overrides };
}

describe('readCloudPlayerData: valid rewards', () => {
  it('reads valid rewards as a new object in canonical order', () => {
    const result = readOk(RAW);
    expect(result.data.rewards).toEqual(C.rewards);
    expect(result.data.rewards).not.toBe(RAW.rewards);
    expect(Object.keys(result.data.rewards)).toEqual([
      'dailyNextDay',
      'dailyLastClaimDate',
      'winStreak',
      'bestWinStreak',
      'chestLevel',
    ]);
    expect(result.ignoredFields).toEqual([]);
  });

  it('floors fractional numbers, at the boundaries', () => {
    const rewards = cloudRewards({
      dailyNextDay: 6.9,
      winStreak: MAX_WIN_STREAK + 0.5,
      bestWinStreak: MAX_WIN_STREAK,
      chestLevel: MAX_LEVEL + 0.2,
    });
    const result = readOk(withRewards(rewards));
    expect(result.data.rewards).toEqual({
      ...C.rewards,
      dailyNextDay: 6,
      winStreak: MAX_WIN_STREAK,
      bestWinStreak: MAX_WIN_STREAK,
      chestLevel: MAX_LEVEL,
    });
    expect(result.ignoredFields).toEqual([]);
  });

  it('accepts a null dailyLastClaimDate and zeroes', () => {
    const rewards = {
      dailyNextDay: 0,
      dailyLastClaimDate: null,
      winStreak: 0,
      bestWinStreak: 0,
      chestLevel: 0,
    };
    const result = readOk(withRewards(rewards));
    expect(result.data.rewards).toEqual(rewards);
    expect(result.ignoredFields).toEqual([]);
  });

  it('a null cloud date is kept as null, never replaced by local’s date', () => {
    const result = readOk(withRewards(cloudRewards({ dailyLastClaimDate: null })));
    expect(result.data.rewards.dailyLastClaimDate).toBeNull();
    expect(L.rewards.dailyLastClaimDate).not.toBeNull();
  });

  it('drops unknown keys inside rewards, __proto__ included, without listing them', () => {
    const rewards: unknown = JSON.parse(
      `{"extra":1,"__proto__":{"polluted":true},${JSON.stringify(C.rewards).slice(1)}`,
    );
    const result = readOk(withRewards(rewards));
    expect(result.data.rewards).toEqual(C.rewards);
    expect(result.data.rewards).not.toHaveProperty('extra');
    expect(result.data.rewards).not.toHaveProperty('polluted');
    expect(Object.getPrototypeOf(result.data.rewards)).toBe(Object.prototype);
    expect(result.ignoredFields).toEqual([]);
  });
});

describe('readCloudPlayerData: the daily pair', () => {
  it.each([
    ['dailyNextDay', -1],
    ['dailyNextDay', 7],
    ['dailyNextDay', '3'],
    ['dailyNextDay', NaN],
    ['dailyNextDay', undefined],
    ['dailyLastClaimDate', '2027-02-29'],
    ['dailyLastClaimDate', '1999-12-31'],
    ['dailyLastClaimDate', '2026-12-6'],
    ['dailyLastClaimDate', 20261206],
    ['dailyLastClaimDate', undefined],
  ])('takes both daily keys from local when %s is %p', (key, value) => {
    const rewards = cloudRewards({ [key]: value });
    if (value === undefined) {
      delete rewards[key];
    }
    const result = readOk(withRewards(rewards));
    expect(result.data.rewards).toEqual({
      ...C.rewards,
      dailyNextDay: L.rewards.dailyNextDay,
      dailyLastClaimDate: L.rewards.dailyLastClaimDate,
    });
    expect(result.ignoredFields).toEqual(['rewards']);
  });
});

describe('readCloudPlayerData: the streak pair', () => {
  it.each([
    ['winStreak', -1],
    ['winStreak', MAX_WIN_STREAK + 1],
    ['winStreak', '2'],
    ['bestWinStreak', -1],
    ['bestWinStreak', MAX_WIN_STREAK + 1],
    ['bestWinStreak', null],
    ['bestWinStreak', undefined],
  ])('takes both streaks from local when %s is %p', (key, value) => {
    const rewards = cloudRewards({ [key]: value });
    if (value === undefined) {
      delete rewards[key];
    }
    const result = readOk(withRewards(rewards));
    expect(result.data.rewards).toEqual({
      ...C.rewards,
      winStreak: L.rewards.winStreak,
      bestWinStreak: L.rewards.bestWinStreak,
    });
    expect(result.ignoredFields).toEqual(['rewards']);
  });

  it('takes both streaks from local when bestWinStreak is below winStreak', () => {
    const result = readOk(withRewards(cloudRewards({ winStreak: 10, bestWinStreak: 9 })));
    expect(result.data.rewards.winStreak).toBe(L.rewards.winStreak);
    expect(result.data.rewards.bestWinStreak).toBe(L.rewards.bestWinStreak);
    expect(result.ignoredFields).toEqual(['rewards']);
  });

  it('compares the streaks after flooring them', () => {
    const result = readOk(withRewards(cloudRewards({ winStreak: 9.8, bestWinStreak: 9.2 })));
    expect(result.data.rewards).toMatchObject({ winStreak: 9, bestWinStreak: 9 });
    expect(result.ignoredFields).toEqual([]);
  });
});

describe('readCloudPlayerData: chestLevel', () => {
  it.each([-1, MAX_LEVEL + 1, '10', null, Infinity])(
    "ignores chestLevel %p and takes local's value",
    (chestLevel) => {
      const rewards = { ...C.rewards, chestLevel: 40 };
      const local = { ...L, rewards: { ...L.rewards, chestLevel: 20 } };
      const result = readCloudPlayerData(withRewards({ ...rewards, chestLevel }), local, NOW);
      if (result.status !== 'ok') {
        throw new Error('expected ok');
      }
      expect(result.data.rewards).toEqual({ ...C.rewards, chestLevel: 20 });
      expect(result.ignoredFields).toEqual(['rewards']);
    },
  );

  it('accepts chestLevel at both ends of its range', () => {
    expect(readOk(withRewards(cloudRewards({ chestLevel: 0 }))).data.rewards.chestLevel).toBe(0);
    expect(
      readOk(withRewards(cloudRewards({ chestLevel: MAX_LEVEL }))).data.rewards.chestLevel,
    ).toBe(MAX_LEVEL);
  });
});

describe('readCloudPlayerData: missing or non-object rewards', () => {
  it.each(['x', 5, true, null, []])(
    "takes local's whole rewards for %p and lists it",
    (rewards) => {
      const result = readOk(withRewards(rewards));
      expect(result.data.rewards).toBe(L.rewards);
      expect(result.ignoredFields).toEqual(['rewards']);
    },
  );

  it.each([1, 2, 2.5])(
    "a schema %p copy without rewards takes local's value without listing it",
    (schemaVersion) => {
      const result = readOk(withRewards(undefined, schemaVersion));
      expect(result.data.rewards).toBe(L.rewards);
      expect(result.data.schemaVersion).toBe(3);
      expect(result.ignoredFields).toEqual([]);
    },
  );

  it.each([3, undefined, '2'])(
    "a copy with schemaVersion %p and no rewards takes local's value and lists it",
    (schemaVersion) => {
      const result = readOk(withRewards(undefined, schemaVersion));
      expect(result.data.rewards).toBe(L.rewards);
      expect(result.ignoredFields).toEqual(['rewards']);
    },
  );

  it('a schema 2 copy with invalid rewards still lists them', () => {
    const result = readOk(withRewards('x', 2));
    expect(result.data.rewards).toBe(L.rewards);
    expect(result.ignoredFields).toEqual(['rewards']);
  });

  it('a schema 2 copy with valid rewards reads them', () => {
    const result = readOk(withRewards(C.rewards, 2));
    expect(result.data.rewards).toEqual(C.rewards);
    expect(result.ignoredFields).toEqual([]);
  });

  it('lists rewards once, after prompts, when several reward keys are bad', () => {
    const raw = {
      ...withRewards({ dailyNextDay: 'x', winStreak: -1, chestLevel: -1 }),
      prompts: 'x',
    };
    const result = readOk(raw);
    expect(result.ignoredFields).toEqual(['prompts', 'rewards']);
    expect(result.data.rewards).toEqual(L.rewards);
    expect(result.data.rewards).not.toBe(L.rewards);
  });
});
