import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

import { MAX_COINS } from '../../src/player/coins';
import { DISPLAY_NAME_MAX_LENGTH } from '../../src/player/display-name';
import { MAX_LIVES } from '../../src/player/lives';
import { MAX_LEVEL } from '../../src/utils/level';

import {
  dbFor,
  setupRulesTestEnvironment,
  validDoc,
  validDocWithout,
  type PlayerDoc,
} from './rules-env';

/**
 * Table R, R9 to R18: every write must be the whole document with the right types and ranges. The
 * boundaries come from the app's constants, so drift between the rules and the code fails here.
 */

const getEnv = setupRulesTestEnvironment();

const ALL_KEYS = [
  'schemaVersion',
  'displayName',
  'coins',
  'currentLevel',
  'bestStars',
  'lives',
  'livesUpdatedAt',
  'settings',
  'noAds',
  'piggyCoins',
  'createdAt',
  'updatedAt',
  'serverUpdatedAt',
];

function create(doc: PlayerDoc): Promise<void> {
  return dbFor(getEnv(), 'alice').doc('users/alice').set(doc);
}

async function expectDenied(overrides: PlayerDoc): Promise<void> {
  await assertFails(create(validDoc(overrides)));
}

async function expectAllowed(overrides: PlayerDoc): Promise<void> {
  await assertSucceeds(create(validDoc(overrides)));
}

describe('users/{uid}: exact keys', () => {
  it.each(ALL_KEYS)('R9: denies a document without %s', async (key) => {
    await assertFails(create(validDocWithout(key)));
  });

  it('R9: denies an extra key', async () => {
    await expectDenied({ extra: true });
  });

  it.each([5, new Date(5000)])(
    'R10: denies serverUpdatedAt set by the client (%p)',
    async (time) => {
      await expectDenied({ serverUpdatedAt: time });
    },
  );
});

describe('users/{uid}: counts', () => {
  it.each([-1, MAX_COINS + 1, 1.5, '5'])('R11: denies coins %p', async (coins) => {
    await expectDenied({ coins });
  });

  it.each([0, MAX_COINS])('R11: allows coins %p', async (coins) => {
    await expectAllowed({ coins });
  });

  it.each([0, MAX_LEVEL + 1, 2.5])('R12: denies currentLevel %p', async (currentLevel) => {
    await expectDenied({ currentLevel });
  });

  it.each([1, MAX_LEVEL])('R12: allows currentLevel %p', async (currentLevel) => {
    await expectAllowed({ currentLevel });
  });

  it.each([-1, MAX_LIVES + 1])('R15: denies lives %p', async (lives) => {
    await expectDenied({ lives });
  });

  it.each([0, MAX_LIVES])('R15: allows lives %p', async (lives) => {
    await expectAllowed({ lives });
  });
});

describe('users/{uid}: names, stars and versions', () => {
  it.each([
    '',
    'a'.repeat(DISPLAY_NAME_MAX_LENGTH + 1),
    '😀'.repeat(DISPLAY_NAME_MAX_LENGTH + 1),
    42,
  ])('R13: denies displayName %p', async (displayName) => {
    await expectDenied({ displayName });
  });

  it.each(['A', 'a'.repeat(DISPLAY_NAME_MAX_LENGTH), '😀'.repeat(DISPLAY_NAME_MAX_LENGTH)])(
    'R13: allows displayName %p',
    async (displayName) => {
      await expectAllowed({ displayName });
    },
  );

  it.each([{ '1': 0 }, { '1': 4 }, { '1': '3' }, { '1': 2.5 }, 'x'])(
    'R14: denies bestStars %p',
    async (bestStars) => {
      await expectDenied({ bestStars });
    },
  );

  it.each([{}, { '1': 1, '2': 2, '3': 3 }])('R14: allows bestStars %p', async (bestStars) => {
    await expectAllowed({ bestStars });
  });

  it('R16: denies a string schemaVersion', async () => {
    await expectDenied({ schemaVersion: '1' });
  });

  it.each([1, 2, 3, 4])('R16: allows schemaVersion %p', async (schemaVersion) => {
    await expectAllowed({ schemaVersion });
  });
});

describe('users/{uid}: settings, flags and times', () => {
  it.each([
    { sound: true, vibration: false },
    { sound: true, music: true, vibration: false, extra: true },
    { sound: 'on', music: true, vibration: false },
    true,
  ])('R17: denies settings %p', async (settings) => {
    await expectDenied({ settings });
  });

  it.each([
    ['noAds', 'true'],
    ['piggyCoins', -1],
    ['createdAt', -1],
    ['updatedAt', '1'],
    ['livesUpdatedAt', 1.5],
  ])('R18: denies %s %p', async (key, value) => {
    await expectDenied({ [key]: value });
  });
});
