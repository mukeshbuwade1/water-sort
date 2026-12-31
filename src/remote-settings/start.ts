import { reportWarning } from '@/monitoring';
import { getNativeFirebase } from '@/native-firebase';
import { createRemoteSettingsLoader } from '@/remote-settings/loader';
import { remoteSettingsStore } from '@/remote-settings/store';

const loader = createRemoteSettingsLoader({
  getNative: getNativeFirebase,
  store: remoteSettingsStore,
  isDev: __DEV__,
  warn: reportWarning,
});

/**
 * Starts loading remote settings in the background, once, at app start. It returns at once, never
 * throws and nothing waits on it. Kept out of `@/remote-settings` so the game models that read
 * settings never import native code.
 */
export function startRemoteSettings(): void {
  loader.start();
}
