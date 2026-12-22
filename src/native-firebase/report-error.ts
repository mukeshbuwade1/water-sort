import type * as RnfbCrashlytics from '@react-native-firebase/crashlytics';

import { captureSentryError } from '@/monitoring';
import { getNativeFirebase } from '@/native-firebase/native-firebase';

/** The error as an `Error`, since the reporters read a stack from it and a thrown value may not be one. */
function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

function recordInCrashlytics(error: Error): void {
  if (getNativeFirebase() === null) {
    return;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily, only once native Firebase is on, and a load failure is caught
    const crashlytics = require('@react-native-firebase/crashlytics') as typeof RnfbCrashlytics;
    crashlytics.recordError(crashlytics.getCrashlytics(), error);
  } catch {
    // Reporting is best effort: the fallback screen must still draw.
  }
}

/**
 * Sends an error the app caught, such as the one behind the fallback screen, to Crashlytics (as a
 * non-fatal report) and to Sentry. Uncaught errors and native crashes reach both on their own; this
 * is for errors a boundary has already handled. Each reporter does nothing when its build doesn't
 * have it (Expo Go, iOS, web, no `google-services.json`, no Sentry DSN), and this never throws.
 */
export function reportError(error: unknown): void {
  const reported = toError(error);
  recordInCrashlytics(reported);
  captureSentryError(reported);
}
