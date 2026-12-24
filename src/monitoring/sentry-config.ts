/**
 * Pure rules for Sentry, the crash and error monitor. No React, React Native or Sentry import, so
 * every rule is unit-tested. Sentry is off unless the build has a DSN (`EXPO_PUBLIC_SENTRY_DSN`).
 */

/** A Sentry DSN: `https://<public key>@<host>/<project id>`. */
const DSN_PATTERN = /^https:\/\/[^@\s/]+@[^\s/]+\/\d+$/;

/** The DSN, trimmed, when it is well formed; null for undefined, empty or malformed values. */
export function parseSentryDsn(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  return DSN_PATTERN.test(trimmed) ? trimmed : null;
}

/** Whether the build has Sentry: a well-formed DSN is set. */
export function isSentryBuild(raw: string | undefined): boolean {
  return parseSentryDsn(raw) !== null;
}

export type SentryOptions = Readonly<{
  dsn: string;
  /** Development builds report nothing, so local crashes don't fill the project. */
  enabled: boolean;
  environment: 'development' | 'production';
  /** No IP address, cookies or user data: the game has no accounts to tell apart. */
  sendDefaultPii: false;
  /** No performance tracing: only errors and crashes. */
  tracesSampleRate: 0;
  attachScreenshot: false;
  attachViewHierarchy: false;
  maxBreadcrumbs: number;
}>;

/** The options for `Sentry.init`, or null when the build has no (valid) DSN. */
export function buildSentryOptions(raw: string | undefined, isDev: boolean): SentryOptions | null {
  const dsn = parseSentryDsn(raw);
  if (dsn === null) {
    return null;
  }
  return {
    dsn,
    enabled: !isDev,
    environment: isDev ? 'development' : 'production',
    sendDefaultPii: false,
    tracesSampleRate: 0,
    attachScreenshot: false,
    attachViewHierarchy: false,
    maxBreadcrumbs: 50,
  };
}
