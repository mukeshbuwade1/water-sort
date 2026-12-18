import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';

import { accountErrorCode } from '@/account/errors';

/**
 * What the website (web/) stores for an account: feedback and bug reports, their screenshots, and
 * the rate-limit stamp. Each report and screenshot carries the sender's `uid`; see
 * `firestore.rules` and `web/assets/js/deletion.js`, which deletes the same documents.
 */
export const WEBSITE_REPORT_COLLECTIONS = ['reports', 'reportScreenshots'] as const;
export const RATE_LIMITS_COLLECTION = 'rateLimits';

/** Firestore's limit is 500 writes per batch; stay well under it. */
export const DELETE_BATCH_LIMIT = 400;

/** The account's own documents in `name`: the rules let it list only those (`uid` is its own). */
async function ownedRefs(db: Firestore, name: string, uid: string): Promise<DocumentReference[]> {
  const snapshot = await getDocs(query(collection(db, name), where('uid', '==', uid)));
  return snapshot.docs.map((docSnapshot) => docSnapshot.ref);
}

async function deleteAll(db: Firestore, refs: readonly DocumentReference[]): Promise<void> {
  for (let start = 0; start < refs.length; start += DELETE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(start, start + DELETE_BATCH_LIMIT)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

/**
 * Deletes the rate-limit stamp. The rules keep a stamp for 60 s after a send (so deleting it cannot
 * skip the wait); one that is still inside that window stays, holding only that time.
 */
async function deleteRateLimitStamp(db: Firestore, uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, RATE_LIMITS_COLLECTION, uid));
  } catch (error: unknown) {
    if (accountErrorCode(error) !== 'permission-denied') {
      throw error;
    }
  }
}

/**
 * Deletes everything the website stored for `uid` (account deletion, before the saved game and the
 * Auth user): its reports and screenshots, then its rate-limit stamp. Reports sent from the website
 * by another (anonymous) account that only name this player are not visible to it; the manual
 * deletion procedure in docs/web-pages.md removes those. Rejects when Firestore does.
 */
export async function deleteWebsiteData(db: Firestore, uid: string): Promise<void> {
  for (const name of WEBSITE_REPORT_COLLECTIONS) {
    await deleteAll(db, await ownedRefs(db, name, uid));
  }
  await deleteRateLimitStamp(db, uid);
}
