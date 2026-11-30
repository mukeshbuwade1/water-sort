import {
  type AccountKind,
  type AccountState,
  type AccountUnavailableReason,
  type GoogleSignInLoad,
  type NativeGoogleSignIn,
  type SignInAvailability,
} from '@/account/types';
import { type AuthUserState } from '@/firebase/auth-types';
import { type CurrentUserInfo } from '@/firebase/google-account';

/**
 * Table A and the account kind, worked out from plain values. Pure: no Firebase, React or React
 * Native, so every row is unit-tested.
 */

/** Before `startAccount()`: nothing known yet. */
export const INITIAL_ACCOUNT_STATE: AccountState = Object.freeze({
  signIn: 'connecting',
  unavailableReason: null,
  kind: 'unknown',
  email: null,
  busy: null,
  notice: null,
});

const STATE_KEYS = Object.keys(INITIAL_ACCOUNT_STATE) as readonly (keyof AccountState)[];

/** Longest email shown (RFC 5321 allows 320 characters in all). */
export const MAX_EMAIL_LENGTH = 320;

/** What rows 1 to 4 need; worked out once per app session. */
export type StaticAvailabilityInput = {
  platformOS: string;
  load: () => GoogleSignInLoad;
  webClientId: string | null;
  hasNativeFirebase: () => boolean;
};

export type StaticAvailability = Readonly<{
  native: NativeGoogleSignIn | null;
  /** Rows 1 to 4: the reason sign-in is off for the whole session, or null. */
  reason: AccountUnavailableReason | null;
}>;

function loadSafely(load: () => GoogleSignInLoad): GoogleSignInLoad {
  try {
    return load();
  } catch {
    return { native: null, reason: 'notInBuild' };
  }
}

/**
 * Rows 1 to 4 of Table A, top to bottom: not Android, no native module, no web client ID, no
 * native Firebase (no `google-services.json`). The native module is kept even when a later row
 * fails, so sign-out can still clear Credential Manager.
 */
export function resolveStaticAvailability(input: StaticAvailabilityInput): StaticAvailability {
  if (input.platformOS !== 'android') {
    return { native: null, reason: 'unsupportedPlatform' };
  }
  const load = loadSafely(input.load);
  if (load.native === null) {
    return { native: null, reason: load.reason };
  }
  if (input.webClientId === null) {
    return { native: load.native, reason: 'noClientId' };
  }
  let hasNativeFirebase = false;
  try {
    hasNativeFirebase = input.hasNativeFirebase();
  } catch {
    hasNativeFirebase = false;
  }
  return { native: load.native, reason: hasNativeFirebase ? null : 'notConfigured' };
}

/** What rows 5 to 8 and the kind need; re-read on every auth, ID-token and player change. */
export type LiveAccountInput = {
  staticReason: AccountUnavailableReason | null;
  hasFirebase: boolean;
  auth: AuthUserState;
  canSavePlayer: boolean;
  user: CurrentUserInfo | null;
};

type Availability = Pick<AccountState, 'signIn' | 'unavailableReason'>;

function unavailable(reason: AccountUnavailableReason): Availability {
  return { signIn: 'unavailable', unavailableReason: reason };
}

function availability(signIn: Exclude<SignInAvailability, 'unavailable'>): Availability {
  return { signIn, unavailableReason: null };
}

/** True when the Firebase user is the one the guest auth controller reports as signed in. */
function isKnownUser(
  input: LiveAccountInput,
): input is LiveAccountInput & { user: CurrentUserInfo } {
  return (
    input.auth.status === 'signedIn' && input.user !== null && input.user.uid === input.auth.uid
  );
}

/** Table A, top to bottom; the first row that matches wins. */
export function signInAvailability(input: LiveAccountInput): Availability {
  if (input.staticReason !== null) {
    return unavailable(input.staticReason);
  }
  if (!input.hasFirebase || input.auth.status === 'unavailable') {
    return unavailable('firebaseOff');
  }
  if (!input.canSavePlayer) {
    return unavailable('localSaveOff');
  }
  return availability(isKnownUser(input) ? 'available' : 'connecting');
}

export function accountKind(input: LiveAccountInput): AccountKind {
  if (!input.hasFirebase || !isKnownUser(input)) {
    return 'unknown';
  }
  return input.user.hasGoogle ? 'google' : 'guest';
}

/** The email to show: only for a Google account, and only a string of 1 to 320 characters. */
export function accountEmail(kind: AccountKind, user: CurrentUserInfo | null): string | null {
  if (kind !== 'google' || user === null) {
    return null;
  }
  const { email } = user;
  return typeof email === 'string' && email.length > 0 && email.length <= MAX_EMAIL_LENGTH
    ? email
    : null;
}

/** The live part of the state: availability, kind and email. */
export function liveAccountFields(
  input: LiveAccountInput,
): Pick<AccountState, 'signIn' | 'unavailableReason' | 'kind' | 'email'> {
  const kind = accountKind(input);
  return { ...signInAvailability(input), kind, email: accountEmail(kind, input.user) };
}

/** `current` itself when nothing changed, else a new frozen state with `patch` applied. */
export function patchAccountState(
  current: AccountState,
  patch: Partial<AccountState>,
): AccountState {
  const next = { ...current, ...patch };
  return STATE_KEYS.every((key) => next[key] === current[key]) ? current : Object.freeze(next);
}
