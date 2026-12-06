import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';

import { dbFor, seedUser, setupRulesTestEnvironment, validDoc } from './rules-env';

/** Table R, R1 to R8 and R19: who may read, write and delete which document. */

const getEnv = setupRulesTestEnvironment();

function alice() {
  return dbFor(getEnv(), 'alice');
}

describe('users/{uid}: the owner', () => {
  it('R1: creates a valid document', async () => {
    await assertSucceeds(alice().doc('users/alice').set(validDoc()));
  });

  it('R2: updates the existing document with a valid one', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertSucceeds(
      alice()
        .doc('users/alice')
        .set(validDoc({ coins: 300 })),
    );
  });

  it('R3: gets their document', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertSucceeds(alice().doc('users/alice').get());
  });

  it('R6: deletes their document (account deletion)', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertSucceeds(alice().doc('users/alice').delete());
  });

  it('R7: cannot list the users collection', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertFails(alice().collection('users').get());
  });

  it.each(['users/alice/saves/x', 'other/x'])('R8: cannot write %s', async (path) => {
    await assertFails(alice().doc(path).set(validDoc()));
  });
});

describe('users/{uid}: anyone else', () => {
  it('R4: another user cannot get the document', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertFails(dbFor(getEnv(), 'bob').doc('users/alice').get());
  });

  it('R4: another user cannot create the document', async () => {
    await assertFails(dbFor(getEnv(), 'bob').doc('users/alice').set(validDoc()));
  });

  it('R4: another user cannot update the document', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertFails(
      dbFor(getEnv(), 'bob')
        .doc('users/alice')
        .set(validDoc({ coins: 300 })),
    );
  });

  it('R5: an unauthenticated user cannot get the document', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertFails(dbFor(getEnv(), null).doc('users/alice').get());
  });

  it('R5: an unauthenticated user cannot create the document', async () => {
    await assertFails(dbFor(getEnv(), null).doc('users/alice').set(validDoc()));
  });

  it('R6: another user cannot delete the document', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertFails(dbFor(getEnv(), 'bob').doc('users/alice').delete());
  });

  it('R6: an unauthenticated user cannot delete the document', async () => {
    await seedUser(getEnv(), 'alice', validDoc());
    await assertFails(dbFor(getEnv(), null).doc('users/alice').delete());
  });
});

describe('users/{uid}: schemaVersion never goes down', () => {
  it.each([
    [1, false],
    [2, true],
    [3, true],
  ])('R19: over a version 2 document, version %p is allowed: %p', async (version, allowed) => {
    await seedUser(getEnv(), 'alice', validDoc({ schemaVersion: 2 }));
    const write = alice()
      .doc('users/alice')
      .set(validDoc({ schemaVersion: version }));
    await (allowed ? assertSucceeds(write) : assertFails(write));
  });

  it.each([
    [2, false],
    [3, true],
  ])('R19: over a version 3 document, version %p is allowed: %p', async (version, allowed) => {
    await seedUser(getEnv(), 'alice', validDoc({ schemaVersion: 3 }));
    const write = alice()
      .doc('users/alice')
      .set(validDoc({ schemaVersion: version }));
    await (allowed ? assertSucceeds(write) : assertFails(write));
  });
});
