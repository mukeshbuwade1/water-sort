import { reportWarning } from '@/monitoring';
import { loadNativeFirebase } from '@/native-firebase/load-native-firebase';
import {
  type NativeFirebase,
  type NativeFirebaseLoad,
  type NativeFirebaseUnavailableReason,
} from '@/native-firebase/types';

/** Warning N1, logged once per app session when native Firebase is off; detail: the reason. */
export const NATIVE_FIREBASE_OFF_WARNING =
  'Firebase Analytics, Remote Config and Crashlytics are off in this build (Expo Go, no google-services.json, or not Android), so no analytics or crash reports are sent and the game uses its built-in settings.';

type Warn = (message: string, detail: NativeFirebaseUnavailableReason) => void;

function loadSafely(load: () => NativeFirebaseLoad): NativeFirebaseLoad {
  try {
    return load();
  } catch {
    return { native: null, reason: 'loadFailed' };
  }
}

/**
 * Makes a `getNativeFirebase`: the first call loads (a throwing loader counts as `loadFailed`) and
 * warns N1 once when native Firebase is off; every call returns that first result. It never throws
 * and starts no async work.
 */
export function createNativeFirebaseGetter(
  load: () => NativeFirebaseLoad,
  warn: Warn,
): () => NativeFirebase | null {
  let result: NativeFirebaseLoad | null = null;

  return function getNativeFirebase() {
    if (result === null) {
      result = loadSafely(load);
      if (result.native === null) {
        warn(NATIVE_FIREBASE_OFF_WARNING, result.reason);
      }
    }
    return result.native;
  };
}

/**
 * The app's React Native Firebase adapter, or null when native Firebase is off for this session
 * (Expo Go, no `google-services.json`, iOS or web, or loading failed). Analytics and remote settings
 * share it, and so share the one N1 warning.
 */
export const getNativeFirebase = createNativeFirebaseGetter(loadNativeFirebase, reportWarning);

/**
 * Loads native Firebase now, at app start, so Crashlytics watches for errors before the first
 * screen draws. It returns at once and never throws; later calls do nothing.
 */
export function startNativeFirebase(): void {
  getNativeFirebase();
}
