/**
 * Every player-facing string of the account options and the between-level pop-ups (Table T and
 * Table M). Pure: no React or React Native, so every string is unit-tested.
 */
import {
  type AccountNotice,
  type AccountPlacement,
  type SignInAvailability,
} from '@/account/types';

export const SIGN_IN_LABEL = 'SIGN IN WITH GOOGLE';
export const SIGNING_IN_LABEL = 'SIGNING IN…';
export const SIGN_IN_ACCESSIBILITY_LABEL = 'Sign in with Google';

/** U1: sign-in is off in this build. */
export const SIGN_IN_UNAVAILABLE_TEXT = "Google sign-in isn't available in this version.";
/** U2: the guest is not signed in to Firebase yet. */
export const SIGN_IN_CONNECTING_TEXT = 'Not connected yet. Try again in a moment.';

export const SIGN_IN_PROMPT_TITLE = 'SAVE YOUR PROGRESS';
/** The pop-up's body, and Profile's line above the button. */
export const SIGN_IN_PITCH_TEXT =
  'Sign in with Google to keep your progress safe and play on another phone.';
export const SIGN_IN_PROMPT_SUCCESS_TEXT =
  "You're signed in. Your progress is saved to your Google account.";
export const NOT_NOW_LABEL = 'NOT NOW';
export const NOT_NOW_ACCESSIBILITY_LABEL = 'Not now';

export const RATE_PROMPT_TITLE = 'RATE WATER SORT';
export const RATE_PROMPT_BODY_TEXT = 'Take a moment to rate Water Sort on Google Play.';
export const RATE_LABEL = 'RATE';
export const RATE_ACCESSIBILITY_LABEL = 'Rate on Google Play';
export const LATER_LABEL = 'LATER';
export const LATER_ACCESSIBILITY_LABEL = 'Later';

export const RATE_US_LABEL = 'RATE US';
export const RATE_US_ACCESSIBILITY_LABEL = 'Rate us on Google Play';
export const PLAY_STORE_FAILED_TEXT = "Couldn't open Google Play.";

export const ACCOUNT_HEADING = 'ACCOUNT';
export const SIGNED_IN_TEXT = 'Signed in with Google';
export const MANAGE_IN_PROFILE_TEXT = 'Manage your account in Profile.';
export const SIGN_OUT_LABEL = 'SIGN OUT';
export const SIGN_OUT_ACCESSIBILITY_LABEL = 'Sign out';
export const DELETE_ACCOUNT_LABEL = 'DELETE ACCOUNT';
export const DELETE_ACCOUNT_ACCESSIBILITY_LABEL = 'Delete account';

export const CONTINUE_LABEL = 'CONTINUE';
export const CANCEL_LABEL = 'CANCEL';
export const CANCEL_ACCESSIBILITY_LABEL = 'Cancel';
export const OK_LABEL = 'OK';

const SIGNED_OUT_TEXT = "You're signed out. Sign in again any time to get your progress back.";
const DELETED_TEXT = 'Your account and progress were deleted.';

/** "Signed in as player@example.com" */
export function emailAccessibilityLabel(email: string): string {
  return `Signed in as ${email}`;
}

/** The note under a disabled SIGN IN WITH GOOGLE button: U1, U2, or none. */
export function signInNoteText(signIn: SignInAvailability): string | null {
  switch (signIn) {
    case 'unavailable':
      return SIGN_IN_UNAVAILABLE_TEXT;
    case 'connecting':
      return SIGN_IN_CONNECTING_TEXT;
    case 'available':
      return null;
  }
}

/** Table M: the text a notice shows and announces; null for one with no text (`signedIn`). */
export function accountNoticeText(notice: AccountNotice): string | null {
  switch (notice.kind) {
    case 'signInFailed':
      if (notice.reason === 'network') {
        return 'No connection. Check your internet and try again.';
      }
      return notice.reason === 'no_account'
        ? "No Google account found. Add one in your phone's settings."
        : "Sign-in didn't work. Try again later.";
    case 'signedIn':
      return null;
    case 'signOutFailed':
      return "Couldn't save your progress to your account first. Check your connection and try again.";
    case 'signedOut':
      return SIGNED_OUT_TEXT;
    case 'deleteFailed':
      if (notice.reason === 'network') {
        return 'No connection. Your account was not deleted.';
      }
      return notice.reason === 'wrong_account'
        ? "That's a different Google account. Your account was not deleted."
        : "Couldn't delete your account. Try again later.";
    case 'deleted':
      return DELETED_TEXT;
  }
}

/** A sign-in failure's text, only on the surface where that sign-in started. */
export function signInFailureText(
  notice: AccountNotice | null,
  placement: AccountPlacement,
): string | null {
  if (notice === null || notice.kind !== 'signInFailed' || notice.placement !== placement) {
    return null;
  }
  return accountNoticeText(notice);
}

export type AccountConfirmMode = 'signOut' | 'delete';

export type AccountConfirmContent = Readonly<{
  title: string;
  body: string;
  /** A second, smaller line under the body, or null. */
  note: string | null;
  confirmLabel: string;
  confirmBusyLabel: string;
  confirmAccessibilityLabel: string;
  successText: string;
}>;

const CONFIRM_CONTENT: Readonly<Record<AccountConfirmMode, AccountConfirmContent>> = {
  signOut: {
    title: 'SIGN OUT',
    body: 'Your progress stays in your Google account and comes back when you sign in again. This phone will start over as a new guest.',
    note: null,
    confirmLabel: 'SIGN OUT',
    confirmBusyLabel: 'SIGNING OUT…',
    confirmAccessibilityLabel: SIGN_OUT_ACCESSIBILITY_LABEL,
    successText: SIGNED_OUT_TEXT,
  },
  delete: {
    title: 'DELETE ACCOUNT',
    body: "This permanently deletes your account and all your saved progress: levels, stars and coins. This can't be undone.",
    note: 'No Ads bought on Google Play can be restored from the Shop.',
    confirmLabel: 'DELETE',
    confirmBusyLabel: 'DELETING…',
    confirmAccessibilityLabel: DELETE_ACCOUNT_ACCESSIBILITY_LABEL,
    successText: DELETED_TEXT,
  },
};

/** Table T: the SIGN OUT and DELETE ACCOUNT confirm panels. */
export function accountConfirmContent(mode: AccountConfirmMode): AccountConfirmContent {
  return CONFIRM_CONTENT[mode];
}
