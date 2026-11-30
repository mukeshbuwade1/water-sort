import {
  type AccountCore,
  type AccountFirebase,
  codedError,
  GOOGLE_TOKEN_TIMEOUT_MS,
  isValidIdToken,
} from '@/account/account-core';
import { classifyAccountError } from '@/account/errors';
import { type AccountPlacement, type NativeGoogleSignIn } from '@/account/types';
import { warningDetail } from '@/account/warnings';
import { type GoogleLinkResult } from '@/firebase/google-account';

/** Announced once a sign-in succeeds (Table M). */
export const SIGNED_IN_ANNOUNCEMENT = 'Signed in with Google.';

export type SignInJob = Readonly<{
  generation: number;
  placement: AccountPlacement;
  native: NativeGoogleSignIn;
  webClientId: string;
  firebase: AccountFirebase;
}>;

/**
 * Links with cloud save held, so nothing is read for or written to the new uid until it is known
 * whether this was a switch. A switch then releases once the guest auth state has the new uid,
 * and its first read merges this phone's guest copy into the account by the account-switch rule
 * (M9); a link or a failure releases at once. Every path releases.
 */
async function linkHeld(
  core: AccountCore,
  firebase: AccountFirebase,
  idToken: string,
  guestUid: string,
): Promise<GoogleLinkResult> {
  const { deps } = core;
  deps.holdCloudSave();
  let result: GoogleLinkResult;
  try {
    result = await firebase.linkGoogle(idToken);
  } catch (error: unknown) {
    deps.releaseCloudSave();
    throw error;
  }
  if (result === 'switched') {
    core.releaseAfterUidChange(guestUid, { accountSwitch: true });
  } else {
    deps.releaseCloudSave();
  }
  return result;
}

/**
 * AC-14 steps 1 to 4: a Google ID token from Credential Manager (within 120 s), a check that the
 * current user is still the anonymous guest, then a link, or a switch to the user who already owns
 * the Google account. Nothing here writes the player document.
 */
async function linkWithGoogle(core: AccountCore, job: SignInJob): Promise<GoogleLinkResult> {
  const idToken = await core.withTimeout(
    () => job.native.getGoogleIdToken(job.webClientId),
    GOOGLE_TOKEN_TIMEOUT_MS,
  );
  if (!isValidIdToken(idToken)) {
    throw codedError('invalid-id-token');
  }
  const user = job.firebase.describeCurrentUser();
  if (user === null || !user.isAnonymous) {
    throw codedError('not-a-guest');
  }
  return linkHeld(core, job.firebase, idToken, user.uid);
}

/** AC-16 and AC-17: a cancel shows nothing; any other failure leaves a notice and warns G2. */
function failSignIn(core: AccountCore, placement: AccountPlacement, error: unknown): void {
  const reason = classifyAccountError(error, 'signIn');
  if (reason === 'cancelled') {
    core.finish(null);
    core.deps.logEvent('sign_in_failed', { method: 'google', reason, placement });
    return;
  }
  // `wrong_account` only comes from the delete flow; sign-in reads it as `other`.
  const noticeReason = reason === 'wrong_account' ? 'other' : reason;
  core.finish({ kind: 'signInFailed', reason: noticeReason, placement });
  core.deps.logEvent('sign_in_failed', { method: 'google', reason: noticeReason, placement });
  core.warnOnce('G2', warningDetail(error));
}

/** AC-18: the panels switch to the signed-in view; the rate pop-up arms at the next break. */
function succeedSignIn(core: AccountCore, placement: AccountPlacement, result: GoogleLinkResult) {
  core.finish({ kind: 'signedIn', result, placement });
  core.deps.logEvent('sign_in_success', { method: 'google', result, placement });
  core.deps.announce(SIGNED_IN_ANNOUNCEMENT);
}

/** Runs one sign-in to its end. Never rejects; a late result of an earlier flow does nothing. */
export async function runSignIn(core: AccountCore, job: SignInJob): Promise<void> {
  let result: GoogleLinkResult;
  try {
    result = await linkWithGoogle(core, job);
  } catch (error: unknown) {
    if (core.isCurrent(job.generation)) {
      failSignIn(core, job.placement, error);
    }
    return;
  }
  if (core.isCurrent(job.generation)) {
    succeedSignIn(core, job.placement, result);
  }
}
