import { LIMITS } from './config.js';
import { ensureVisitor, errorCode, getServices, isGoogleUser } from './firebase.js';
import { cleanDetail } from './metadata.js';

/** Browser details saved with every send. Each value fits the matching Firestore rule. */
export function browserDetails(nav = navigator, scr = screen) {
  let timeZone = '';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    timeZone = '';
  }
  return {
    userAgent: cleanDetail(nav.userAgent ?? '', LIMITS.userAgentMax),
    language: cleanDetail(nav.language ?? ''),
    screen: cleanDetail(`${scr.width}x${scr.height}`),
    timeZone: cleanDetail(timeZone),
  };
}

/**
 * The report document, without `createdAt`. With Google sign-in, playerId is the verified account
 * ID; otherwise it is whatever the app put in the link (unverified), or null.
 */
export function buildReport({ type, values, user, launch, browser, hasScreenshot }) {
  const verified = isGoogleUser(user);
  return {
    type,
    category: values.category,
    message: values.message,
    email: values.email,
    rating: type === 'feedback' ? values.rating : null,
    uid: user.uid,
    signInProvider: verified ? 'google.com' : 'anonymous',
    playerId: verified ? user.uid : (launch.pid ?? null),
    playerIdVerified: verified,
    app: { ...launch },
    browser,
    hasScreenshot,
  };
}

/** The guest deletion request document, without `createdAt`. */
export function buildDeletionRequest({ values, user, launch, browser }) {
  return {
    playerId: values.playerId,
    email: values.email,
    reason: values.reason,
    uid: user.uid,
    app: { ...launch },
    browser,
  };
}

/**
 * Sends a feedback or bug report, plus its screenshot, in one batch. The batch also stamps
 * rateLimits/{uid}; the rules reject a second send within LIMITS.sendIntervalSeconds.
 */
export async function sendReport({ type, values, launch, screenshot }) {
  const { db, dbSdk } = await getServices();
  const user = await ensureVisitor();
  const now = dbSdk.serverTimestamp();
  const reportRef = dbSdk.doc(dbSdk.collection(db, 'reports'));
  const report = buildReport({
    type,
    values,
    user,
    launch,
    browser: browserDetails(),
    hasScreenshot: screenshot != null,
  });

  const batch = dbSdk.writeBatch(db);
  batch.set(dbSdk.doc(db, 'rateLimits', user.uid), { lastSubmitAt: now });
  batch.set(reportRef, { ...report, createdAt: now });
  if (screenshot != null) {
    batch.set(dbSdk.doc(db, 'reportScreenshots', reportRef.id), {
      uid: user.uid,
      playerId: report.playerId,
      mimeType: screenshot.mimeType,
      data: screenshot.data,
      width: screenshot.width,
      height: screenshot.height,
      createdAt: now,
    });
  }
  await batch.commit();
  return reportRef.id;
}

/** Sends a guest's request to delete the save with the given player ID. */
export async function sendDeletionRequest({ values, launch }) {
  const { db, dbSdk } = await getServices();
  const user = await ensureVisitor();
  const now = dbSdk.serverTimestamp();
  const request = buildDeletionRequest({ values, user, launch, browser: browserDetails() });

  const batch = dbSdk.writeBatch(db);
  batch.set(dbSdk.doc(db, 'rateLimits', user.uid), { lastSubmitAt: now });
  batch.set(dbSdk.doc(dbSdk.collection(db, 'deletionRequests')), { ...request, createdAt: now });
  await batch.commit();
}

/** A message for the visitor when a send fails. */
export function describeSendError(error) {
  const code = errorCode(error);
  if (code === 'permission-denied') {
    return `Couldn't send that. If you sent something in the last minute, wait ${LIMITS.sendIntervalSeconds} seconds and try again.`;
  }
  if (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'auth/network-request-failed'
  ) {
    return 'You seem to be offline. Check your connection and try again.';
  }
  return 'Something went wrong while sending. Please try again in a moment.';
}
