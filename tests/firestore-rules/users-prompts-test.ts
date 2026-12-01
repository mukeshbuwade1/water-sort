import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

import { MAX_PROMPT_SHOWS, MAX_PROMPT_WINS } from '../../src/player/prompts';
import { MAX_LEVEL } from '../../src/utils/level';

import {
  dbFor,
  setupRulesTestEnvironment,
  validDoc,
  validDocWithout,
  validPrompts,
  type PlayerDoc,
} from './rules-env';

/**
 * Table R, prompts (schema 2): required from schemaVersion 2, optional before, always exactly six
 * valid keys. The boundaries come from the app's constants, so drift fails here.
 */

const getEnv = setupRulesTestEnvironment();

function create(doc: PlayerDoc): Promise<void> {
  return dbFor(getEnv(), 'alice').doc('users/alice').set(doc);
}

function withPrompts(overrides: PlayerDoc): PlayerDoc {
  return validDoc({ prompts: validPrompts(overrides) });
}

describe('users/{uid}: prompts by schema version', () => {
  it('R20: denies a schema 2 document without prompts', async () => {
    await assertFails(create(validDocWithout('prompts')));
  });

  it('R20: allows a schema 1 document without prompts', async () => {
    const doc = validDocWithout('prompts');
    doc.schemaVersion = 1;
    await assertSucceeds(create(doc));
  });

  it('R20: denies a schema 1 document with invalid prompts', async () => {
    await assertFails(create(validDoc({ schemaVersion: 1, prompts: validPrompts({ wins: -1 }) })));
  });
});

describe('users/{uid}: valid prompts', () => {
  it('R21: denies an extra key inside prompts', async () => {
    await assertFails(create(withPrompts({ extra: 1 })));
  });

  it.each(['wins', 'signInShown', 'signInLastLevel', 'rateShown', 'rateDueWin', 'rateDone'])(
    'R21: denies prompts without %s',
    async (key) => {
      const prompts = validPrompts();
      delete prompts[key];
      await assertFails(create(validDoc({ prompts })));
    },
  );

  it.each(['x', 5, true])('R21: denies a non-map prompts %p', async (prompts) => {
    await assertFails(create(validDoc({ prompts })));
  });

  it.each([
    ['wins', -1],
    ['wins', MAX_PROMPT_WINS + 1],
    ['wins', 1.5],
    ['rateDueWin', -1],
    ['rateDueWin', MAX_PROMPT_WINS + 1],
    ['signInShown', -1],
    ['signInShown', MAX_PROMPT_SHOWS + 1],
    ['rateShown', -1],
    ['rateShown', MAX_PROMPT_SHOWS + 1],
    ['signInLastLevel', -1],
    ['signInLastLevel', MAX_LEVEL + 1],
    ['signInLastLevel', '5'],
  ])('R22: denies %s %p', async (key, value) => {
    await assertFails(create(withPrompts({ [key]: value })));
  });

  it.each([
    ['wins', 0],
    ['wins', MAX_PROMPT_WINS],
    ['rateDueWin', 0],
    ['rateDueWin', MAX_PROMPT_WINS],
    ['signInShown', 0],
    ['signInShown', MAX_PROMPT_SHOWS],
    ['rateShown', 0],
    ['rateShown', MAX_PROMPT_SHOWS],
    ['signInLastLevel', 0],
    ['signInLastLevel', MAX_LEVEL],
  ])('R22: allows %s %p', async (key, value) => {
    await assertSucceeds(create(withPrompts({ [key]: value })));
  });

  it.each(['true', 1, null])('R23: denies a non-bool rateDone %p', async (rateDone) => {
    await assertFails(create(withPrompts({ rateDone })));
  });

  it('R23: allows rateDone true', async () => {
    await assertSucceeds(create(withPrompts({ rateDone: true })));
  });
});
