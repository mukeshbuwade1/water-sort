/** Crash and error monitoring with Sentry (off unless the build has a DSN). */
export { reportWarning } from '@/monitoring/report-warning';
export { captureSentryError, captureSentryWarning, startSentry } from '@/monitoring/sentry';
export {
  buildSentryOptions,
  isSentryBuild,
  parseSentryDsn,
  SENTRY_COLLECTION_OPTIONS,
} from '@/monitoring/sentry-config';
