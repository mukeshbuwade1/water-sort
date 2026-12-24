/**
 * Native Firebase: whether this build has React Native Firebase set up, the adapter over it, and
 * starting it (with Crashlytics) at app start.
 */
export { getNativeFirebase, startNativeFirebase } from '@/native-firebase/native-firebase';
export {
  type NativeAnalytics,
  type NativeFirebase,
  type NativeFirebaseLoad,
  type NativeFirebaseUnavailableReason,
  type NativeRemoteConfig,
  type NativeRemoteValue,
  type RemoteValueSource,
} from '@/native-firebase/types';
export { reportError } from '@/native-firebase/report-error';
