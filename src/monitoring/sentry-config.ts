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

/**
 * What Sentry may collect, the same in JavaScript and in the native start-up options that
 * `app.config.ts` writes (a test keeps the two equal): no IP address, cookies or user data (the
 * game has no accounts to tell apart), no performance tracing, no screenshots.
 */
export const SENTRY_COLLECTION_OPTIONS = {
  sendDefaultPii: false,
  tracesSampleRate: 0,
  attachScreenshot: false,
  attachViewHierarchy: false,
  maxBreadcrumbs: 50,
} as const;

export type SentryOptions = Readonly<
  {
    dsn: string;
    /** Development builds report nothing, so local crashes don't fill the project. */
    enabled: boolean;
    /**
     * `development` in a development build; otherwise the build's EAS Update channel (`preview` or
     * `production`, named like its build profile), so preview testing never shows up as a
     * production issue. The channel, not the native start-up options, decides it in JavaScript
     * because an `eas update` bundle has no copy of those options. Left out when the build has no
     * channel, so Sentry falls back to the native options or `production`.
     */
    environment?: string;
  } & typeof SENTRY_COLLECTION_OPTIONS
>;

/** The Sentry environment for the build, or null to leave Sentry's own choice. */
function resolveEnvironment(isDev: boolean, channel: string | null): string | null {
  if (isDev) {
    return 'development';
  }
  const trimmed = channel?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/**
 * The options for `Sentry.init`, or null when the build has no (valid) DSN. `channel` is the
 * build's EAS Update channel, null when it has none.
 */
export function buildSentryOptions(
  raw: string | undefined,
  isDev: boolean,
  channel: string | null = null,
): SentryOptions | null {
  const dsn = parseSentryDsn(raw);
  if (dsn === null) {
    return null;
  }
  const environment = resolveEnvironment(isDev, channel);
  return {
    dsn,
    enabled: !isDev,
    ...(environment === null ? {} : { environment }),
    ...SENTRY_COLLECTION_OPTIONS,
  };
}
