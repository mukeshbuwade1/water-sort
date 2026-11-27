/**
 * The adapter over React Native Firebase that analytics and remote settings use. Only the Android
 * loader builds one; everything else sees `null` and a reason.
 */

/** Where a Remote Config value came from: the console (`remote`), in-app defaults or neither. */
export type RemoteValueSource = 'remote' | 'default' | 'static';

export type NativeRemoteValue = { value: string; source: RemoteValueSource };

export type NativeAnalytics = {
  /** Logs one event. It may throw: the SDK validates the name and params synchronously. */
  logEvent(name: string, params: Readonly<Record<string, string | number>>): void;
  logScreenView(screen: string): Promise<void>;
};

export type NativeRemoteConfig = {
  setMinimumFetchIntervalMillis(ms: number): void;
  /** Loads the values activated on an earlier launch. */
  ensureInitialized(): Promise<void>;
  /** Every activated value, by Firebase key. */
  getAll(): Readonly<Record<string, NativeRemoteValue>>;
  /** Fetches and activates new values; the SDK keeps them on the device for later launches. */
  fetchAndActivate(): Promise<boolean>;
};

export type NativeFirebase = { analytics: NativeAnalytics; remoteConfig: NativeRemoteConfig };

/**
 * Why native Firebase is off: Expo Go, no default app (no `google-services.json`), not Android,
 * or loading React Native Firebase failed.
 */
export type NativeFirebaseUnavailableReason =
  'expoGo' | 'notConfigured' | 'unsupportedPlatform' | 'loadFailed';

export type NativeFirebaseLoad =
  | { native: NativeFirebase; reason: null }
  | { native: null; reason: NativeFirebaseUnavailableReason };
