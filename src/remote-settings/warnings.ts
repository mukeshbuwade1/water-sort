/**
 * Remote settings' developer warnings. Each is logged at most once per app session, with a detail
 * that is only an error code or key names: never a remote value, an error object or a raw message.
 */
export const REMOTE_SETTINGS_WARNINGS = {
  /** R1: reading the activated values failed; detail: the error code. */
  readFailed: 'Remote settings could not be read; this session uses the built-in settings.',
  /** R2: the background fetch failed; detail: the error code. */
  fetchFailed: 'Remote settings could not be fetched; the next launch tries again.',
  /** R3: some console values were rejected; detail: the keys, comma-separated. */
  invalidValues: 'Remote settings had invalid values, which were ignored.',
} as const;

export type RemoteSettingsWarning = keyof typeof REMOTE_SETTINGS_WARNINGS;

const MAX_CODE_LENGTH = 64;

/** The error's string `code` (as Firebase errors carry), cut to 64 characters, else `unknown`. */
export function describeErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const { code } = error;
    if (typeof code === 'string') {
      return code.slice(0, MAX_CODE_LENGTH);
    }
  }
  return 'unknown';
}
