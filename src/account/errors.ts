/**
 * Table E: what an account error means for the player. Pure: no Firebase, React or React Native,
 * so every row is unit-tested. Errors are told apart by their string `code` only, never by their
 * message.
 */

export type AccountErrorReason =
  'cancelled' | 'no_account' | 'network' | 'unavailable' | 'wrong_account' | 'other';

/** The code of the app's own timeouts. */
export const TIMEOUT_CODE = 'timeout';

const NETWORK_CODES: ReadonlySet<string> = new Set([
  'auth/network-request-failed',
  'auth/timeout',
  TIMEOUT_CODE,
  // Firestore (the cloud-copy delete).
  'unavailable',
  'deadline-exceeded',
]);

/** Google sign-in is not set up for the Firebase project, or the API key is wrong. */
const UNAVAILABLE_CODES: ReadonlySet<string> = new Set([
  'auth/operation-not-allowed',
  'auth/admin-restricted-operation',
  'auth/invalid-api-key',
  'auth/app-not-authorized',
  'auth/configuration-not-found',
  'auth/project-not-found',
]);
const API_KEY_NOT_VALID_PREFIX = 'auth/api-key-not-valid';

/** The error's string `code` (native modules and Firebase both set one), or null. */
export function accountErrorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return null;
  }
  return typeof error.code === 'string' ? error.code : null;
}

/**
 * The reason for an error from the sign-in or delete flow. `auth/user-mismatch` (a different
 * Google account at re-authentication) is `wrong_account` when deleting and `other` in sign-in.
 */
export function classifyAccountError(
  error: unknown,
  flow: 'signIn' | 'delete',
): AccountErrorReason {
  const code = accountErrorCode(error);
  if (code === null) {
    return 'other';
  }
  if (code === 'ERR_CANCELLED') {
    return 'cancelled';
  }
  if (code === 'ERR_NO_CREDENTIAL') {
    return 'no_account';
  }
  if (NETWORK_CODES.has(code)) {
    return 'network';
  }
  if (UNAVAILABLE_CODES.has(code) || code.startsWith(API_KEY_NOT_VALID_PREFIX)) {
    return 'unavailable';
  }
  if (code === 'auth/user-mismatch' && flow === 'delete') {
    return 'wrong_account';
  }
  return 'other';
}
