/**
 * Remote settings: the game's prices, rewards, free undos and ad timings, tunable from the Firebase
 * console, with the economy constants as defaults. Start them with `startRemoteSettings()` from
 * `@/remote-settings/start`; this entry imports no native code.
 */
export {
  REMOTE_SETTING_DEFAULTS,
  REMOTE_SETTING_KEYS,
  type RemoteSettingKey,
  type RemoteSettings,
} from '@/remote-settings/definitions';
export { getRemoteSettings } from '@/remote-settings/store';
