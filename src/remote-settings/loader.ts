import { type NativeFirebase, type NativeRemoteConfig } from '@/native-firebase/types';
import { parseRemoteSettings } from '@/remote-settings/parse';
import { type RemoteSettingsStore } from '@/remote-settings/store';
import {
  describeErrorCode,
  REMOTE_SETTINGS_WARNINGS,
  type RemoteSettingsWarning,
} from '@/remote-settings/warnings';

/** Release builds fetch at most every 12 hours. */
export const RELEASE_FETCH_INTERVAL_MS = 43_200_000;

/** Development builds fetch at most every minute, so console changes can be tried quickly. */
export const DEV_FETCH_INTERVAL_MS = 60_000;

export type RemoteSettingsLoaderDeps = {
  getNative: () => NativeFirebase | null;
  store: Pick<RemoteSettingsStore, 'setActivated'>;
  isDev: boolean;
  warn: (message: string, detail: string) => void;
};

/**
 * Loads remote settings in the background. `start()` returns at once, never throws and runs once.
 * With native Firebase it sets the minimum fetch interval, reads the values activated on an earlier
 * launch and offers them to the store, then fetches and activates new values. The SDK keeps those
 * on the device for the next launch; they never apply to this session.
 */
export function createRemoteSettingsLoader(deps: RemoteSettingsLoaderDeps): { start(): void } {
  const { getNative, store, isDev } = deps;
  let hasStarted = false;
  const warned = new Set<RemoteSettingsWarning>();

  function warnOnce(warning: RemoteSettingsWarning, detail: string) {
    if (warned.has(warning)) {
      return;
    }
    warned.add(warning);
    try {
      deps.warn(REMOTE_SETTINGS_WARNINGS[warning], detail);
    } catch {
      // A failing logger must not break startup.
    }
  }

  /** Steps 1 to 3: the fetch interval, then the activated values. R1 on any failure. */
  async function readActivated(remoteConfig: NativeRemoteConfig): Promise<void> {
    try {
      remoteConfig.setMinimumFetchIntervalMillis(
        isDev ? DEV_FETCH_INTERVAL_MS : RELEASE_FETCH_INTERVAL_MS,
      );
      await remoteConfig.ensureInitialized();
      const { settings, invalidKeys } = parseRemoteSettings(remoteConfig.getAll());
      if (invalidKeys.length > 0) {
        warnOnce('invalidValues', invalidKeys.join(','));
      }
      store.setActivated(settings);
    } catch (error: unknown) {
      warnOnce('readFailed', describeErrorCode(error));
    }
  }

  /** Step 4: fetch and activate for the next launch. R2 on failure. */
  async function fetchForNextLaunch(remoteConfig: NativeRemoteConfig): Promise<void> {
    try {
      await remoteConfig.fetchAndActivate();
    } catch (error: unknown) {
      warnOnce('fetchFailed', describeErrorCode(error));
    }
  }

  async function run(): Promise<void> {
    const native = getNative();
    if (native === null) {
      return;
    }
    await readActivated(native.remoteConfig);
    await fetchForNextLaunch(native.remoteConfig);
  }

  return {
    start() {
      if (hasStarted) {
        return;
      }
      hasStarted = true;
      run().catch(() => undefined);
    },
  };
}
