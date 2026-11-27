/**
 * When guest sign-in tries again, and which errors stop it for the session. Pure, so it is tested
 * on its own.
 */

export const RETRY_BASE_DELAY_MS = 5_000;
export const RETRY_MAX_DELAY_MS = 300_000;

/** Errors a retry cannot fix: a bad API key, or anonymous sign-in not set up for the project. */
const PERMANENT_AUTH_ERROR_CODES: ReadonlySet<string> = new Set([
  'auth/invalid-api-key',
  'auth/operation-not-allowed',
  'auth/admin-restricted-operation',
  'auth/app-not-authorized',
  'auth/configuration-not-found',
  'auth/project-not-found',
]);
const API_KEY_NOT_VALID_PREFIX = 'auth/api-key-not-valid';
const MAX_CODE_LENGTH = 100;

/**
 * The wait before the next attempt after `failureCount` failures in a row: 5 s, doubling each
 * time, up to 5 minutes. No jitter, so the schedule is predictable.
 */
export function retryDelayMs(failureCount: number): number {
  const n = Number.isFinite(failureCount) ? Math.max(1, Math.floor(failureCount)) : 1;
  return Math.min(RETRY_BASE_DELAY_MS * 2 ** (n - 1), RETRY_MAX_DELAY_MS);
}

/** The error's string `code` (as Firebase errors carry), or null. */
function errorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return null;
  }
  return typeof error.code === 'string' ? error.code : null;
}

export function isPermanentAuthError(error: unknown): boolean {
  const code = errorCode(error);
  if (code === null) {
    return false;
  }
  return PERMANENT_AUTH_ERROR_CODES.has(code) || code.startsWith(API_KEY_NOT_VALID_PREFIX);
}

/**
 * A short, log-safe description of an error: its code, else its class name. It never includes the
 * message, which may hold request details.
 */
export function describeAuthError(error: unknown): string {
  const code = errorCode(error);
  if (code !== null) {
    return code.slice(0, MAX_CODE_LENGTH);
  }
  return error instanceof Error ? error.name : 'unknown';
}
