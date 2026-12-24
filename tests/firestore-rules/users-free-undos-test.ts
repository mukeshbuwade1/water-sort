import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

import { MAX_FREE_UNDOS } from '../../src/player/free-undos';

import {
  dbFor,
  setupRulesTestEnvironment,
  validDoc,
  validDocWithout,
  type PlayerDoc,
} from './rules-env';

/**
 * Table R, freeUndosUsed (schema 4): required from schemaVersion 4, optional before, always a whole
 * number from 0 to MAX_FREE_UNDOS. The boundary comes from the app's constant, so drift fails here.
 */

const getEnv = setupRulesTestEnvironment();

function create(doc: PlayerDoc): Promise<void> {
  return dbFor(getEnv(), 'alice').doc('users/alice').set(doc);
}

describe('users/{uid}: freeUndosUsed by schema version', () => {
  it('denies a schema 4 document without freeUndosUsed', async () => {
    await assertFails(create(validDocWithout('freeUndosUsed')));
  });

  it.each([1, 2, 3])('allows a schema %p document without freeUndosUsed', async (schemaVersion) => {
    const doc = validDocWithout('freeUndosUsed');
    doc.schemaVersion = schemaVersion;
    await assertSucceeds(create(doc));
  });

  it('denies a schema 3 document with an invalid freeUndosUsed', async () => {
    await assertFails(create(validDoc({ schemaVersion: 3, freeUndosUsed: -1 })));
  });
});

describe('users/{uid}: the freeUndosUsed count', () => {
  it.each([-1, MAX_FREE_UNDOS + 1, 1.5, '1', null])('denies %p', async (freeUndosUsed) => {
    await assertFails(create(validDoc({ freeUndosUsed })));
  });

  it.each([0, MAX_FREE_UNDOS])('allows %p', async (freeUndosUsed) => {
    await assertSucceeds(create(validDoc({ freeUndosUsed })));
  });
});
