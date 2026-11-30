/**
 * When cloud save writes and tries again, and which Firestore errors stop it for the session.
 * Pure, so it is tested on its own.
 */

/** Quiet time after the last local change before the document is written to the cloud. */
export const CLOUD_WRITE_DEBOUNCE_MS = 3_000;
/** A cloud read with no answer by then counts as a transient failure. */
export const CLOUD_READ_TIMEOUT_MS = 15_000;
/**
 * A flush (sign-out) or a cloud-copy delete (account deletion) with no server answer by then
 * counts as failed.
 */
export const CLOUD_FLUSH_TIMEOUT_MS = 15_000;
export const CLOUD_RETRY_BASE_DELAY_MS = 5_000;
export const CLOUD_RETRY_MAX_DELAY_MS = 60_000;

/**
 * Firestore error codes a retry cannot fix: rules not deployed or denying the write, a missing
 * database, or a request the server cannot accept.
 */
const PERMANENT_CLOUD_ERROR_CODES: ReadonlySet<string> = new Set([
  'permission-denied',
  'not-found',
  'failed-precondition',
  'invalid-argument',
  'unimplemented',
]);

/**
 * The wait before the next attempt after `failureCount` failures in a row: 5 s, doubling each
 * time, up to 60 s. No jitter, so the schedule is predictable.
 */
export function cloudRetryDelayMs(failureCount: number): number {
  const n = Number.isFinite(failureCount) ? Math.max(1, Math.floor(failureCount)) : 1;
  return Math.min(CLOUD_RETRY_BASE_DELAY_MS * 2 ** (n - 1), CLOUD_RETRY_MAX_DELAY_MS);
}

export function isPermanentCloudError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return false;
  }
  return typeof error.code === 'string' && PERMANENT_CLOUD_ERROR_CODES.has(error.code);
}
