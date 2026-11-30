import {
  type Auth,
  type AuthError,
  deleteUser,
  GoogleAuthProvider,
  linkWithCredential,
  onIdTokenChanged,
  reauthenticateWithCredential,
  reload,
  signInWithCredential,
  signOut,
  type User,
} from 'firebase/auth';

/**
 * The Firebase Auth calls behind Google sign-in, sign-out and account deletion. It imports only
 * `firebase/auth`, so the account emulator tests run it in Node. The ID token is passed straight
 * to Firebase Auth; nothing here logs or stores it.
 */

/** `linked`: the guest kept its uid; `switched`: the Google account belonged to another user. */
export type GoogleLinkResult = 'linked' | 'switched';

/** Whether the server still has the current user; `unknown` when it could not be asked. */
export type UserPresence = 'exists' | 'gone' | 'unknown';

/** What the account state reads about the current user: never a token, name or photo. */
export type CurrentUserInfo = Readonly<{
  uid: string;
  isAnonymous: boolean;
  /** The user has the `google.com` provider. */
  hasGoogle: boolean;
  /** The Google provider's email, else the user's; unchecked. */
  email: string | null;
}>;

export const GOOGLE_PROVIDER_ID = 'google.com';
const CREDENTIAL_ALREADY_IN_USE = 'auth/credential-already-in-use';
const NO_CURRENT_USER = 'auth/no-current-user';
/** What a reload of a deleted user rejects with (its ID token may be revoked first). */
const USER_GONE_CODES: ReadonlySet<string> = new Set([
  'auth/user-not-found',
  'auth/user-token-expired',
]);

function isAuthError(error: unknown): error is AuthError {
  return (
    typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
  );
}

function noCurrentUserError(): Error {
  return Object.assign(new Error('No user is signed in'), { code: NO_CURRENT_USER });
}

function requireUser(auth: Auth): User {
  const user = auth.currentUser;
  if (user === null) {
    throw noCurrentUserError();
  }
  return user;
}

/** The current user's uid, anonymity, Google provider and email, or null when nobody is signed in. */
export function describeCurrentUser(auth: Auth): CurrentUserInfo | null {
  const user = auth.currentUser;
  if (user === null) {
    return null;
  }
  const google = user.providerData.find((info) => info.providerId === GOOGLE_PROVIDER_ID);
  return {
    uid: user.uid,
    isAnonymous: user.isAnonymous,
    hasGoogle: google !== undefined,
    email: google?.email ?? user.email ?? null,
  };
}

/** Calls `listener` (with nothing) after every ID-token change, such as a link. */
export function subscribeIdToken(auth: Auth, listener: () => void): () => void {
  return onIdTokenChanged(auth, () => listener());
}

/**
 * Links the Google ID token to the current (anonymous) user, keeping its uid. When the Google
 * account already belongs to another user, signs in as that user instead (`switched`); any other
 * error rejects, and the current user stays signed in.
 */
export async function linkGoogle(auth: Auth, idToken: string): Promise<GoogleLinkResult> {
  const user = requireUser(auth);
  const credential = GoogleAuthProvider.credential(idToken);
  try {
    await linkWithCredential(user, credential);
    return 'linked';
  } catch (error: unknown) {
    if (!isAuthError(error) || error.code !== CREDENTIAL_ALREADY_IN_USE) {
      throw error;
    }
    await signInWithCredential(auth, GoogleAuthProvider.credentialFromError(error) ?? credential);
    return 'switched';
  }
}

/** Proves a recent Google sign-in for the current user, so it may be deleted. */
export async function reauthenticateGoogle(auth: Auth, idToken: string): Promise<void> {
  await reauthenticateWithCredential(requireUser(auth), GoogleAuthProvider.credential(idToken));
}

/** Deletes the current user's Auth account. Rejects with `auth/requires-recent-login` when due. */
export async function deleteCurrentUser(auth: Auth): Promise<void> {
  await deleteUser(requireUser(auth));
}

/** The error says the user no longer exists on the server (deleted, or its token revoked). */
export function isUserGoneError(error: unknown): boolean {
  return isAuthError(error) && USER_GONE_CODES.has(error.code);
}

/**
 * Reloads the current user from the server: `exists` when that works, `gone` when Firebase says the
 * user was deleted (or nobody is signed in any more), `unknown` on any other failure, such as no
 * network. Never rejects.
 */
export async function checkCurrentUser(auth: Auth): Promise<UserPresence> {
  const user = auth.currentUser;
  if (user === null) {
    return 'gone';
  }
  try {
    await reload(user);
    return 'exists';
  } catch (error: unknown) {
    return isUserGoneError(error) ? 'gone' : 'unknown';
  }
}

export function signOutCurrentUser(auth: Auth): Promise<void> {
  return signOut(auth);
}
