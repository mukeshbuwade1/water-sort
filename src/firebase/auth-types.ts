/**
 * - `signedOut`: nobody is signed in and no attempt is running (before start, or waiting to retry).
 * - `signingIn`: restoring the saved user, or an anonymous sign-in request is in flight.
 * - `signedIn`: a user is signed in.
 * - `unavailable`: Firebase is off for this app session (config disabled, startup failed, or a
 *   permanent auth error).
 */
export type AuthStatus = 'signedOut' | 'signingIn' | 'signedIn' | 'unavailable';

/** `uid` is a non-empty string exactly when `status` is `signedIn`, and null otherwise. */
export type AuthUserState = { readonly status: AuthStatus; readonly uid: string | null };
