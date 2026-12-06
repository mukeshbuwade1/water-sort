import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

import { DAILY_REWARD_DAYS, MAX_WIN_STREAK } from '../../src/player/rewards';
import { MAX_LEVEL } from '../../src/utils/level';
import { LOCAL_DATE_PATTERN } from '../../src/utils/local-date';

import {
  dbFor,
  setupRulesTestEnvironment,
  validDoc,
  validDocWithout,
  validRewards,
  type PlayerDoc,
} from './rules-env';

/**
 * Table R, rewards (schema 3): required from schemaVersion 3, optional before, always exactly five
 * valid keys. The boundaries and the date regex come from the app's constants, so drift fails here.
 */

const getEnv = setupRulesTestEnvironment();

const REWARD_KEYS = [
  'dailyNextDay',
  'dailyLastClaimDate',
  'winStreak',
  'bestWinStreak',
  'chestLevel',
];

function create(doc: PlayerDoc): Promise<void> {
  return dbFor(getEnv(), 'alice').doc('users/alice').set(doc);
}

function withRewards(overrides: PlayerDoc): PlayerDoc {
  return validDoc({ rewards: validRewards(overrides) });
}

describe('users/{uid}: rewards by schema version', () => {
  it('denies a schema 3 document without rewards', async () => {
    await assertFails(create(validDocWithout('rewards')));
  });

  it('allows a schema 2 document without rewards', async () => {
    const doc = validDocWithout('rewards');
    doc.schemaVersion = 2;
    await assertSucceeds(create(doc));
  });

  it('allows a schema 1 document without prompts or rewards', async () => {
    const doc = validDocWithout('rewards');
    delete doc.prompts;
    doc.schemaVersion = 1;
    await assertSucceeds(create(doc));
  });

  it('denies a schema 2 document with invalid rewards', async () => {
    await assertFails(
      create(validDoc({ schemaVersion: 2, rewards: validRewards({ winStreak: -1 }) })),
    );
  });
});

describe('users/{uid}: the rewards keys', () => {
  it('denies an extra key inside rewards', async () => {
    await assertFails(create(withRewards({ extra: 1 })));
  });

  it.each(REWARD_KEYS)('denies rewards without %s', async (key) => {
    const rewards = validRewards();
    delete rewards[key];
    await assertFails(create(validDoc({ rewards })));
  });

  it.each(['x', 5, true, null])('denies a non-map rewards %p', async (rewards) => {
    await assertFails(create(validDoc({ rewards })));
  });
});

/** Each numeric key with its largest value, and a partner value that keeps the streak pair valid. */
const NUMBER_FIELDS: [string, number, PlayerDoc][] = [
  ['dailyNextDay', DAILY_REWARD_DAYS - 1, {}],
  ['winStreak', MAX_WIN_STREAK, { bestWinStreak: MAX_WIN_STREAK }],
  ['bestWinStreak', MAX_WIN_STREAK, { winStreak: 0 }],
  ['chestLevel', MAX_LEVEL, {}],
];

describe('users/{uid}: the rewards numbers', () => {
  it.each(
    NUMBER_FIELDS.flatMap(([key, max, partner]) =>
      [-1, max + 1, 1.5, '1'].map((value): [string, unknown, PlayerDoc] => [key, value, partner]),
    ),
  )('denies %s %p', async (key, value, partner) => {
    await assertFails(create(withRewards({ ...partner, [key]: value })));
  });

  it.each(
    NUMBER_FIELDS.flatMap(([key, max, partner]) =>
      [0, max].map((value): [string, number, PlayerDoc] => [key, value, partner]),
    ),
  )('allows %s %p', async (key, value, partner) => {
    await assertSucceeds(create(withRewards({ ...partner, [key]: value })));
  });

  it('denies bestWinStreak below winStreak', async () => {
    await assertFails(create(withRewards({ winStreak: 5, bestWinStreak: 4 })));
  });

  it('allows bestWinStreak equal to winStreak', async () => {
    await assertSucceeds(create(withRewards({ winStreak: 5, bestWinStreak: 5 })));
  });
});

describe('users/{uid}: dailyLastClaimDate', () => {
  it.each([null, '2026-12-06'])('allows %p', async (dailyLastClaimDate) => {
    await assertSucceeds(create(withRewards({ dailyLastClaimDate })));
  });

  it.each([
    '2026-13-01',
    '2026-12-32',
    '26-12-06',
    '2026-12-6',
    '1999-12-31',
    ' 2026-12-06',
    20261206,
    true,
  ])('denies %p', async (dailyLastClaimDate) => {
    await assertFails(create(withRewards({ dailyLastClaimDate })));
  });

  it('uses the same regex as the app (LOCAL_DATE_PATTERN)', () => {
    const rules: unknown = Reflect.get(globalThis, 'FIRESTORE_RULES');
    expect(typeof rules).toBe('string');
    expect(String(rules)).toContain(LOCAL_DATE_PATTERN.source);
  });
});
