import type * as RnfbAnalytics from '@react-native-firebase/analytics';
import type * as RnfbApp from '@react-native-firebase/app';
import type * as RnfbCrashlytics from '@react-native-firebase/crashlytics';
import type * as RnfbRemoteConfig from '@react-native-firebase/remote-config';
import { isRunningInExpoGo } from 'expo';

import {
  type NativeAnalytics,
  type NativeFirebaseLoad,
  type NativeRemoteConfig,
  type NativeRemoteValue,
} from '@/native-firebase/types';

/** Wraps the modular Analytics API. Never sets a user ID or user properties. */
function createAnalyticsAdapter(lib: typeof RnfbAnalytics): NativeAnalytics {
  const analytics = lib.getAnalytics();
  return {
    logEvent(name, params) {
      lib.logEvent(analytics, name, params);
    },
    logScreenView(screen) {
      return lib.logScreenView(analytics, { screen_name: screen, screen_class: screen });
    },
  };
}

/** Wraps the modular Remote Config API. */
function createRemoteConfigAdapter(lib: typeof RnfbRemoteConfig): NativeRemoteConfig {
  const remoteConfig = lib.getRemoteConfig();
  return {
    setMinimumFetchIntervalMillis(ms) {
      // The v9-compatible setter; the modular API has no other. The fetch timeout stays as it is.
      remoteConfig.settings = {
        minimumFetchIntervalMillis: ms,
        fetchTimeoutMillis: remoteConfig.settings.fetchTimeoutMillis,
      };
    },
    ensureInitialized: () => lib.ensureInitialized(remoteConfig),
    getAll() {
      const values: Record<string, NativeRemoteValue> = {};
      for (const [key, value] of Object.entries(lib.getAll(remoteConfig))) {
        values[key] = { value: value.asString(), source: value.getSource() };
      }
      return values;
    },
    fetchAndActivate: () => lib.fetchAndActivate(remoteConfig),
  };
}

/**
 * Starts Crashlytics. Creating its instance installs its handlers: uncaught JS errors are reported
 * as crashes, and in release builds unhandled promise rejections as non-fatal errors (native
 * crashes are caught by the SDK on its own). Collection is off in debug builds. A failure here only
 * leaves crash reporting off; Analytics and Remote Config still load.
 */
function startCrashlytics(): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily, only once a default app exists, and a load failure is caught
    const crashlytics = require('@react-native-firebase/crashlytics') as typeof RnfbCrashlytics;
    crashlytics.getCrashlytics();
  } catch {
    // Crash reporting stays off for this session.
  }
}

/**
 * Android: React Native Firebase, when this build has it and a default Firebase app. In Expo Go no
 * React Native Firebase module is evaluated at all, since Expo Go has none of their native code.
 * The packages load lazily, inside `try`, so a missing native module turns into `loadFailed`
 * instead of a crash. The default app comes from `google-services.json`; with none, `getApps()` is
 * empty and native Firebase is `notConfigured`.
 */
export function loadNativeFirebase(): NativeFirebaseLoad {
  if (isRunningInExpoGo()) {
    return { native: null, reason: 'expoGo' };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily so Expo Go never evaluates it, and a load failure is caught
    const app = require('@react-native-firebase/app') as typeof RnfbApp;
    if (app.getApps().length === 0) {
      return { native: null, reason: 'notConfigured' };
    }
    startCrashlytics();
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily, only once a default app exists
    const analytics = require('@react-native-firebase/analytics') as typeof RnfbAnalytics;
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily, only once a default app exists
    const remoteConfig = require('@react-native-firebase/remote-config') as typeof RnfbRemoteConfig;
    return {
      native: {
        analytics: createAnalyticsAdapter(analytics),
        remoteConfig: createRemoteConfigAdapter(remoteConfig),
      },
      reason: null,
    };
  } catch {
    return { native: null, reason: 'loadFailed' };
  }
}
