import { errorCode, getServices } from './firebase.js';

const OWNED_COLLECTIONS = Object.freeze(['reports', 'reportScreenshots']);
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

/** References to every document in `name` sent by this account or naming it as the player. */
async function ownedRefs(services, name, uid) {
  const { db, dbSdk } = services;
  const source = dbSdk.collection(db, name);
  const snapshots = await Promise.all([
    dbSdk.getDocs(dbSdk.query(source, dbSdk.where('uid', '==', uid))),
    dbSdk.getDocs(dbSdk.query(source, dbSdk.where('playerId', '==', uid))),
  ]);
  const byPath = new Map();
  for (const snapshot of snapshots) {
    for (const docSnapshot of snapshot.docs) {
      byPath.set(docSnapshot.ref.path, docSnapshot.ref);
    }
  }
  return [...byPath.values()];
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
 * Deletes everything linked to the signed-in account: reports and screenshots, the rate-limit
 * stamp, the saved game, and finally the sign-in account itself.
 */
export async function deleteAccount(user) {
  const services = await getServices();
  const { db, dbSdk, authSdk } = services;
  for (const name of OWNED_COLLECTIONS) {
    await deleteAll(services, await ownedRefs(services, name, user.uid));
  }
  await dbSdk.deleteDoc(dbSdk.doc(db, 'rateLimits', user.uid));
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
