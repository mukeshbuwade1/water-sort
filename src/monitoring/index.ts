/** Crash and error monitoring with Sentry (off unless the build has a DSN). */
export { captureSentryError, startSentry } from '@/monitoring/sentry';
export { buildSentryOptions, isSentryBuild, parseSentryDsn } from '@/monitoring/sentry-config';
