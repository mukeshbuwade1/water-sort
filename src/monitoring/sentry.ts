import type * as SentryNative from '@sentry/react-native';

import { buildSentryOptions } from '@/monitoring/sentry-config';

/**
 * Sentry, loaded on first use so a build or test without its native module never touches it. Every
 * call is best effort: monitoring must never be the reason the game fails.
 */
let sentry: typeof SentryNative | null = null;

/**
 * Starts Sentry when this build has a DSN. `EXPO_PUBLIC_SENTRY_DSN` is read here with a static
 * dot-notation access, which is how Expo inlines it at bundle time. Call once, at app start.
 */
export function startSentry(): void {
  const options = buildSentryOptions(process.env.EXPO_PUBLIC_SENTRY_DSN, __DEV__);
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
