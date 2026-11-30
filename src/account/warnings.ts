import { accountErrorCode } from '@/account/errors';

/**
 * The account's developer warnings (Table W). Each is logged at most once per app session, with a
 * detail that is only an unavailable reason, an error code, `flush` or `timeout`: never an email,
 * a name, a uid, a token, an error object or a raw error message.
 */
export const ACCOUNT_WARNINGS = {
  /** G1: rows 1 to 4 of Table A; detail: the unavailable reason. */
  G1: 'Google sign-in is off in this build, so the account options show as unavailable.',
  /** G2: a sign-in failed (not a cancel); detail: the error code or `timeout`. */
  G2: 'Google sign-in failed.',
  /** G3: sign-out or delete failed; detail: the code, `flush` or `timeout`. */
  G3: 'An account action failed, so nothing was changed.',
  /** G4: clearing Credential Manager failed; detail: the code or `timeout`. */
  G4: 'Could not clear the Google sign-in state; this is ignored.',
} as const;

export type AccountWarning = keyof typeof ACCOUNT_WARNINGS;

const MAX_CODE_LENGTH = 64;

/** The error's string code, cut to 64 characters, else `unknown`. */
export function warningDetail(error: unknown): string {
  const code = accountErrorCode(error);
  return code !== null && code.length > 0 ? code.slice(0, MAX_CODE_LENGTH) : 'unknown';
}
