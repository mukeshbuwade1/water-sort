/**
 * Checks the Google web client ID (the Firebase Google provider's "Web client ID"). Pure: it reads
 * nothing itself (see `@/account/env`), so it is tested on its own.
 */

/** A Google OAuth web client ID: the project number, a dash, an id, then the Google domain. */
const WEB_CLIENT_ID_PATTERN = /^[0-9]{1,20}-[a-z0-9]{1,64}\.apps\.googleusercontent\.com$/;

/** The trimmed client ID when it is well formed; null when it is missing, blank or malformed. */
export function parseWebClientId(raw: string | undefined): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  return WEB_CLIENT_ID_PATTERN.test(trimmed) ? trimmed : null;
}
