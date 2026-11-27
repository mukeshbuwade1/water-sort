import { type NativeFirebaseLoad } from '@/native-firebase/types';

/**
 * iOS and web (and Jest by default): native Firebase is not set up for these platforms, so this
 * build has no React Native Firebase code at all. Android uses `load-native-firebase.android.ts`.
 */
export function loadNativeFirebase(): NativeFirebaseLoad {
  return { native: null, reason: 'unsupportedPlatform' };
}
