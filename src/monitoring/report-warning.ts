import { captureSentryWarning } from '@/monitoring/sentry';

/** The messages already sent to Sentry this app session. */
const reported = new Set<string>();

/**
 * Reports a problem the game handled and kept running through, such as a failed save, an ad SDK
 * that would not start or a level that could not be generated. It logs the same console warning as
 * before and sends the problem to Sentry (when the build has it) as a warning. Each message goes to
 * Sentry once per app session, so a failure that repeats, like a save retried on every change, is
 * one report rather than hundreds. Never throws.
 */
export function reportWarning(message: string, ...details: unknown[]): void {
  console.warn(message, ...details);
  if (reported.has(message)) {
    return;
  }
  reported.add(message);
  captureSentryWarning(message, details);
}
