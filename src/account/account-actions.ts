import {
  type AccountCore,
  type AccountFirebase,
  codedError,
  GOOGLE_TOKEN_TIMEOUT_MS,
  isValidIdToken,
} from '@/account/account-core';
import { accountErrorCode, classifyAccountError } from '@/account/errors';
import { type DeleteFailureReason } from '@/account/types';
import { warningDetail } from '@/account/warnings';
import { CLOUD_FLUSH_TIMEOUT_MS } from '@/cloud-save/sync-policy';
import { isUserGoneError, type UserPresence } from '@/firebase/google-account';

/** Announced once sign-out finishes (Table M). */
export const SIGNED_OUT_ANNOUNCEMENT = 'Signed out.';
/** Announced once the account is deleted (Table M). */
export const DELETED_ANNOUNCEMENT = 'Account deleted.';

const REQUIRES_RECENT_LOGIN = 'auth/requires-recent-login';

export type AccountJob = Readonly<{ generation: number; firebase: AccountFirebase }>;

/** Resolves false instead of rejecting. */
async function flushSafely(core: AccountCore): Promise<boolean> {
  try {
    return (await core.deps.flushCloudSave()) === true;
  } catch {
    return false;
  }
}

/**
 * AC-20: sign out only once the latest progress reached the account (a server-acknowledged
 * flush), holding cloud save from then on so the account's document is never written again. This
 * phone then starts over as a fresh guest. Never rejects.
 */
export async function runSignOut(core: AccountCore, job: AccountJob): Promise<void> {
  const { deps } = core;
  if (!(await flushSafely(core))) {
    if (core.isCurrent(job.generation)) {
      core.finish({ kind: 'signOutFailed' });
      core.warnOnce('G3', 'flush');
    }
    return;
  }
  const oldUid = deps.getAuthUser().uid;
  deps.holdCloudSave();
  try {
    await job.firebase.signOut();
  } catch (error: unknown) {
    deps.releaseCloudSave();
    core.finish({ kind: 'signOutFailed' });
    core.warnOnce('G3', warningDetail(error));
    return;
  }
  deps.resetPlayerData();
  core.releaseAfterUidChange(oldUid);
  await core.clearCredentials();
  core.finish({ kind: 'signedOut' });
  deps.logEvent('sign_out');
  deps.announce(SIGNED_OUT_ANNOUNCEMENT);
}

/**
 * AC-21 step 3: deletes the Auth user; when Firebase asks for a recent sign-in, re-authenticates
 * with Google (the same account) and tries once more.
 */
async function deleteUserWithReauth(core: AccountCore, firebase: AccountFirebase): Promise<void> {
  try {
    await firebase.deleteCurrentUser();
    return;
  } catch (error: unknown) {
    if (accountErrorCode(error) !== REQUIRES_RECENT_LOGIN) {
      throw error;
    }
  }
  const { native } = core;
  const { webClientId } = core.deps;
  if (native === null || webClientId === null) {
    throw codedError('no-google-sign-in');
  }
  const idToken = await core.withTimeout(
    () => native.getGoogleIdToken(webClientId),
    GOOGLE_TOKEN_TIMEOUT_MS,
  );
  if (!isValidIdToken(idToken)) {
    throw codedError('invalid-id-token');
  }
  await firebase.reauthenticateGoogle(idToken);
  await firebase.deleteCurrentUser();
}

function deleteFailureReason(error: unknown): DeleteFailureReason | 'cancelled' {
  const reason = classifyAccountError(error, 'delete');
  if (reason === 'cancelled' || reason === 'network' || reason === 'wrong_account') {
    return reason;
  }
  return 'other';
}

/**
 * After the user delete failed: whether the account is gone anyway. Firebase may say so directly;
 * a network failure or timeout may have lost the answer to a delete that went through, so the
 * server is asked (within 15 s). Any other failure means the account still exists.
 */
async function presenceAfterFailure(
  core: AccountCore,
  firebase: AccountFirebase,
  error: unknown,
): Promise<UserPresence> {
  if (isUserGoneError(error)) {
    return 'gone';
  }
  if (deleteFailureReason(error) !== 'network') {
    return 'exists';
  }
  try {
    return await core.withTimeout(() => firebase.checkCurrentUser(), CLOUD_FLUSH_TIMEOUT_MS);
  } catch {
    return 'unknown';
  }
}

/**
 * AC-21 step 5: the phone's document goes back to the cloud, so a failed delete loses nothing.
 * When it is unknown whether the account still exists, cloud save stays held for the rest of the
 * session instead: a re-upload could re-create the document of a deleted account, whose ID token
 * stays valid for up to an hour. The next launch reads the cloud copy again, and a retried delete
 * still works.
 */
function abortDelete(core: AccountCore, error: unknown, presence: 'exists' | 'unknown'): void {
  if (presence === 'exists') {
    core.deps.releaseCloudSave({ rewrite: true });
  }
  const reason = deleteFailureReason(error);
  if (reason === 'cancelled') {
    core.finish(null);
    return;
  }
  core.warnOnce('G3', warningDetail(error));
  core.finish({ kind: 'deleteFailed', reason });
}

/** AC-21 step 4: the account is gone, so this phone starts over as a fresh guest. */
async function completeDelete(core: AccountCore, uid: string): Promise<void> {
  const { deps } = core;
  deps.resetPlayerData();
  core.releaseAfterUidChange(uid);
  await core.clearCredentials();
  core.finish({ kind: 'deleted' });
  deps.logEvent('account_deleted');
  deps.announce(DELETED_ANNOUNCEMENT);
}

/**
 * AC-21: deletes the account's cloud data first (website reports, then the cloud copy; only the
 * signed-in owner may), then the Auth user, and only then resets this phone. When the user delete
 * fails, the account may still be gone (a lost answer); then the delete completes as if it had
 * answered. Never rejects.
 */
export async function runDeleteAccount(core: AccountCore, job: AccountJob): Promise<void> {
  const { deps } = core;
  deps.holdCloudSave();
  const uid = job.firebase.describeCurrentUser()?.uid ?? null;
  if (uid === null) {
    abortDelete(core, codedError('auth/no-current-user'), 'exists');
    return;
  }
  try {
    await core.withTimeout(() => deps.deleteCloudData(uid), CLOUD_FLUSH_TIMEOUT_MS);
  } catch (error: unknown) {
    // The user delete never started, so the account still exists.
    abortDelete(core, error, 'exists');
    return;
  }
  try {
    await deleteUserWithReauth(core, job.firebase);
  } catch (error: unknown) {
    const presence = await presenceAfterFailure(core, job.firebase, error);
    if (presence !== 'gone') {
      abortDelete(core, error, presence);
      return;
    }
    // Firebase signs out by itself once it learns the user is gone; make sure of it.
    try {
      await job.firebase.signOut();
    } catch {
      // The guest auth controller still notices the deleted user at its next token refresh.
    }
  }
  await completeDelete(core, uid);
}
