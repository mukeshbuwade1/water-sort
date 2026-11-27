import {
  DEFAULT_REMOTE_SETTINGS,
  freezeRemoteSettings,
  type RemoteSettings,
} from '@/remote-settings/definitions';

export type RemoteSettingsStore = {
  /** The session's settings. The first call fixes them for the rest of the session. */
  get(): RemoteSettings;
  /** Offers the activated remote values; ignored once the session's settings are fixed. */
  setActivated(settings: RemoteSettings): void;
};

/**
 * The session snapshot. The first `get()` fixes the settings: the activated remote values if they
 * were offered before it, otherwise the in-code defaults. After that they never change, so a price
 * can never change during a session. Imports nothing native.
 */
export function createRemoteSettingsStore(): RemoteSettingsStore {
  let activated: RemoteSettings | null = null;
  let snapshot: RemoteSettings | null = null;

  return {
    get() {
      snapshot ??= activated ?? DEFAULT_REMOTE_SETTINGS;
      return snapshot;
    },
    setActivated(settings) {
      if (snapshot === null) {
        activated = freezeRemoteSettings(settings);
      }
    },
  };
}

/** The app's one remote settings store. */
export const remoteSettingsStore = createRemoteSettingsStore();

/**
 * The game and ad settings for this app session: synchronous, never throws, and the same deeply
 * frozen object for the whole session. Read it at the time of use, never at module scope.
 */
export function getRemoteSettings(): RemoteSettings {
  return remoteSettingsStore.get();
}
