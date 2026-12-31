import type * as SentryNative from '@sentry/react-native';
import { channel } from 'expo-updates';

import { buildSentryOptions } from '@/monitoring/sentry-config';

/**
 * Sentry, loaded on first use so a build or test without its native module never touches it. Every
 * call is best effort: monitoring must never be the reason the game fails.
 */
let sentry: typeof SentryNative | null = null;

/** A handled problem waiting for Sentry to start: its message and what came with it. */
type Warning = Readonly<{ message: string; details: readonly unknown[] }>;

/**
 * Warnings raised before `startSentry` has run (native Firebase loads first), sent once Sentry
 * starts. Null once `startSentry` has run, whether or not the build has Sentry.
 */
let pending: Warning[] | null = [];

/**
 * Starts Sentry when this build has a DSN. `EXPO_PUBLIC_SENTRY_DSN` is read here with a static
 * dot-notation access, which is how Expo inlines it at bundle time. Call once, at app start.
 */
export function startSentry(): void {
  const queued = pending ?? [];
  pending = null;
  const options = buildSentryOptions(process.env.EXPO_PUBLIC_SENTRY_DSN, __DEV__, channel);
  if (options === null) {
    return;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily, only in a build with a DSN, and a load failure is caught
    const loaded = require('@sentry/react-native') as typeof SentryNative;
    loaded.init({ ...options });
    sentry = loaded;
  } catch (error) {
    console.warn('Could not start Sentry', error);
    return;
  }
  for (const warning of queued) {
    sendWarning(warning);
  }
}

/** Sends an error the app caught, such as the one behind the fallback screen. Never throws. */
export function captureSentryError(error: Error): void {
  try {
    sentry?.captureException(error);
  } catch {
    // Reporting is best effort.
  }
}

/**
 * Sends a problem the game handled and kept running through, as a warning. When something thrown
 * came with it, Sentry gets that error and its stack, with the message alongside; otherwise the
 * message itself. Never throws.
 */
export function captureSentryWarning(message: string, details: readonly unknown[]): void {
  if (pending !== null) {
    pending.push({ message, details });
    return;
  }
  sendWarning({ message, details });
}

function sendWarning({ message, details }: Warning): void {
  if (sentry === null) {
    return;
  }
  try {
    const error = details.find((detail) => detail instanceof Error);
    const context = { level: 'warning' as const, extra: { message, details } };
    if (error === undefined) {
      sentry.captureMessage(message, context);
    } else {
      sentry.captureException(error, context);
    }
  } catch {
    // Reporting is best effort.
  }
}
