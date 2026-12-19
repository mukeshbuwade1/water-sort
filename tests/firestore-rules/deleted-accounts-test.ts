import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

import { type Db, serverTimestamp, setupRulesTestEnvironment } from './rules-env';

/**
 * deletedAccounts/{uid}: written by an account just before it is deleted (in the app,
 * src/account/website-data.ts, or on the delete page, web/assets/js/deletion.js), so the owner can
 * remove the reports that only name that player. Only the time goes in, and nobody reads it back.
 */

const getEnv = setupRulesTestEnvironment();

function signedIn(uid: string, provider: 'anonymous' | 'google.com' = 'google.com'): Db {
  return getEnv()
    .authenticatedContext(uid, { firebase: { sign_in_provider: provider } })
    .firestore();
}

function minutesAgo(minutes: number): firebase.firestore.Timestamp {
  return firebase.firestore.Timestamp.fromMillis(Date.now() - minutes * 60_000);
}

describe('deletedAccounts', () => {
  it('D1: an account records its own deletion with the server time, Google or guest', async () => {
    await assertSucceeds(
      signedIn('anna').doc('deletedAccounts/anna').set({ deletedAt: serverTimestamp() }),
    );
    await assertSucceeds(
      signedIn('bob', 'anonymous').doc('deletedAccounts/bob').set({ deletedAt: serverTimestamp() }),
    );
  });

  it('D2: a retried deletion may write the entry again', async () => {
    const anna = signedIn('anna');
    await assertSucceeds(anna.doc('deletedAccounts/anna').set({ deletedAt: serverTimestamp() }));
    await assertSucceeds(anna.doc('deletedAccounts/anna').set({ deletedAt: serverTimestamp() }));
  });

  it("D3: nobody records someone else's deletion, signed in or not", async () => {
    await assertFails(
      signedIn('anna').doc('deletedAccounts/bob').set({ deletedAt: serverTimestamp() }),
    );
    await assertFails(
      getEnv()
        .unauthenticatedContext()
        .firestore()
        .doc('deletedAccounts/bob')
        .set({ deletedAt: serverTimestamp() }),
    );
  });

  it('D4: only the server time goes in, with no other field', async () => {
    const anna = signedIn('anna');
    await assertFails(anna.doc('deletedAccounts/anna').set({ deletedAt: minutesAgo(5) }));
    await assertFails(
      anna
        .doc('deletedAccounts/anna')
        .set({ deletedAt: serverTimestamp(), email: 'a@example.com' }),
    );
    await assertFails(anna.doc('deletedAccounts/anna').set({}));
  });

  it('D5: nobody reads, lists or deletes entries, not even the account itself', async () => {
    const anna = signedIn('anna');
    await assertSucceeds(anna.doc('deletedAccounts/anna').set({ deletedAt: serverTimestamp() }));
    await assertFails(anna.doc('deletedAccounts/anna').get());
    await assertFails(anna.collection('deletedAccounts').get());
    await assertFails(anna.doc('deletedAccounts/anna').delete());
  });
});
