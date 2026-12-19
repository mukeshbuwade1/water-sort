import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore';

import { accountErrorCode } from '@/account/errors';

/**
 * What the website (web/) stores for an account: feedback and bug reports, their screenshots (same
 * ID as the report), and the rate-limit stamp. Each report and screenshot carries the sender's
 * `uid`; see `firestore.rules` and `web/assets/js/deletion.js`, which deletes the same documents.
 */
export const REPORTS_COLLECTION = 'reports';
export const SCREENSHOTS_COLLECTION = 'reportScreenshots';
export const RATE_LIMITS_COLLECTION = 'rateLimits';

/**
 * One document per deleted account (`deletedAt` only). Reports another, anonymous website session
 * sent that only name the player (an unverified `#pid=` link) are hidden from the account, so the
 * owner removes those by hand from this list (docs/web-pages.md).
 */
export const DELETED_ACCOUNTS_COLLECTION = 'deletedAccounts';

/** Firestore's limit is 500 writes per batch; stay well under it. */
export const DELETE_BATCH_LIMIT = 400;

/** A report and, when it has one, its screenshot: deleted in the same batch. */
type ReportRefs = readonly DocumentReference[];

/**
 * The reports this account sent (the rules let it list only those), each with its screenshot's
 * reference. Screenshots are up to 700,000 characters each, so they are found by the report's ID
 * and `hasScreenshot`, never downloaded.
 */
async function ownReports(db: Firestore, uid: string): Promise<ReportRefs[]> {
  const snapshot = await getDocs(
    query(collection(db, REPORTS_COLLECTION), where('uid', '==', uid)),
  );
  return snapshot.docs.map((report) =>
    report.get('hasScreenshot') === true
      ? [report.ref, doc(db, SCREENSHOTS_COLLECTION, report.id)]
      : [report.ref],
  );
}

/**
 * Deletes the groups in batches under the limit. A group is never split, so a report never
 * outlives its screenshot: deleting a screenshot that no longer exists would fail the whole batch.
 */
async function deleteGroups(db: Firestore, groups: readonly ReportRefs[]): Promise<void> {
  let batch = writeBatch(db);
  let size = 0;
  for (const group of groups) {
    if (size + group.length > DELETE_BATCH_LIMIT) {
      await batch.commit();
      batch = writeBatch(db);
      size = 0;
    }
    for (const ref of group) {
      batch.delete(ref);
    }
    size += group.length;
  }
  if (size > 0) {
    await batch.commit();
  }
}

/**
 * Screenshots whose report is already gone (the website deletes reports first, then screenshots,
 * so a delete it never finished can leave some). A count costs no download; only when it finds any
 * are they listed and deleted.
 */
async function deleteLeftoverScreenshots(db: Firestore, uid: string): Promise<void> {
  const leftovers = query(collection(db, SCREENSHOTS_COLLECTION), where('uid', '==', uid));
  const counted = await getCountFromServer(leftovers);
  if (counted.data().count === 0) {
    return;
  }
  const snapshot = await getDocs(leftovers);
  await deleteGroups(
    db,
    snapshot.docs.map((screenshot) => [screenshot.ref]),
  );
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
 * Auth user): its reports with their screenshots, any leftover screenshots, and its rate-limit
 * stamp. Then records the deletion in `deletedAccounts`, so the owner also removes the reports that
 * only name this player, which the account cannot see. Rejects when Firestore does, so the account
 * is never deleted without that record.
 */
export async function deleteWebsiteData(db: Firestore, uid: string): Promise<void> {
  await deleteGroups(db, await ownReports(db, uid));
  await deleteLeftoverScreenshots(db, uid);
  await deleteRateLimitStamp(db, uid);
  await setDoc(doc(db, DELETED_ACCOUNTS_COLLECTION, uid), { deletedAt: serverTimestamp() });
}
