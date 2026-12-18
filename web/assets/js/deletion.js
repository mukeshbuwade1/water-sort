import { errorCode, getServices } from './firebase.js';

const OWNED_COLLECTIONS = Object.freeze(['reports', 'reportScreenshots']);
const DELETED_ACCOUNTS = 'deletedAccounts';
const BATCH_LIMIT = 400;

/** The player's saved game, or null when this account has none. */
export async function findSavedGame(user) {
  const { db, dbSdk } = await getServices();
  const snapshot = await dbSdk.getDoc(dbSdk.doc(db, 'users', user.uid));
  if (!snapshot.exists()) {
    return null;
  }
  const data = snapshot.data();
  return {
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    currentLevel: Number.isInteger(data.currentLevel) ? data.currentLevel : null,
  };
}

/**
 * References to every document in `name` this account sent. The rules let an account see only
 * those: a report that merely names it as the player (an unverified `#pid=` link) stays hidden, and
 * the manual deletion procedure (docs/web-pages.md) removes those.
 */
async function ownedRefs(services, name, uid) {
  const { db, dbSdk } = services;
  const snapshot = await dbSdk.getDocs(
    dbSdk.query(dbSdk.collection(db, name), dbSdk.where('uid', '==', uid)),
  );
  return snapshot.docs.map((docSnapshot) => docSnapshot.ref);
}

async function deleteAll(services, refs) {
  const { db, dbSdk } = services;
  for (let start = 0; start < refs.length; start += BATCH_LIMIT) {
    const batch = dbSdk.writeBatch(db);
    for (const ref of refs.slice(start, start + BATCH_LIMIT)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

/**
 * Deletes the rate-limit stamp. The rules keep it for 60 s after a send (so deleting it can't skip
 * the wait), so right after a send it stays: it holds only that time, under an id that is deleted.
 */
async function deleteRateLimitStamp(services, uid) {
  const { db, dbSdk } = services;
  try {
    await dbSdk.deleteDoc(dbSdk.doc(db, 'rateLimits', uid));
  } catch (error) {
    if (errorCode(error) !== 'permission-denied') {
      throw error;
    }
  }
}

/**
 * Deletes everything linked to the signed-in account: reports and screenshots, the rate-limit
 * stamp, the saved game, and finally the sign-in account itself. Before the saved game it records
 * the deletion in `deletedAccounts/{uid}`, so the owner also removes the reports that only name this
 * player, which the account can't see (the app's DELETE ACCOUNT does the same).
 */
export async function deleteAccount(user) {
  const services = await getServices();
  const { db, dbSdk, authSdk } = services;
  for (const name of OWNED_COLLECTIONS) {
    await deleteAll(services, await ownedRefs(services, name, user.uid));
  }
  await deleteRateLimitStamp(services, user.uid);
  await dbSdk.setDoc(dbSdk.doc(db, DELETED_ACCOUNTS, user.uid), {
    deletedAt: dbSdk.serverTimestamp(),
  });
  await dbSdk.deleteDoc(dbSdk.doc(db, 'users', user.uid));
  await authSdk.deleteUser(user);
}

/**
 * Removes an account that Google sign-in on this page created by mistake (the Google account was
 * never used in the game), so no empty account is left behind.
 */
export async function discardNewAccount(user) {
  const { authSdk } = await getServices();
  await authSdk.deleteUser(user);
}

/** A message for the visitor when deletion fails. */
export function describeDeleteError(error) {
  const code = errorCode(error);
  if (code === 'auth/requires-recent-login') {
    return 'For your safety, please sign in again and then delete.';
  }
  if (code === 'unavailable' || code === 'auth/network-request-failed') {
    return 'You seem to be offline. Nothing was deleted yet; check your connection and try again.';
  }
  return `Couldn't finish deleting. Please try again, or email us and we'll do it for you.`;
}
