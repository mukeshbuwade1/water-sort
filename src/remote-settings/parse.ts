import type { NativeRemoteValue } from '@/native-firebase/types';
import {
  mapRemoteSettingDefinitions,
  type RemoteSettingDefinition,
  type RemoteSettingKey,
  type RemoteSettings,
  toRemoteSettings,
} from '@/remote-settings/definitions';

/** 1 to 6 ASCII digits: no sign, decimal point, exponent or other characters. */
const WHOLE_NUMBER_PATTERN = /^[0-9]{1,6}$/;

/** The value a remote setting takes, and whether a console value was rejected. */
type ParsedValue = { value: number; isInvalid: boolean };

function parseValue(
  definition: RemoteSettingDefinition,
  remote: NativeRemoteValue | undefined,
): ParsedValue {
  const fallback = { value: definition.defaultValue, isInvalid: false };
  if (remote === undefined || remote.source !== 'remote') {
    return fallback;
  }
  const text = typeof remote.value === 'string' ? remote.value.trim() : '';
  if (!WHOLE_NUMBER_PATTERN.test(text)) {
    return { ...fallback, isInvalid: true };
  }
  const value = Number(text);
  if (value < definition.min || value > definition.max) {
    return { ...fallback, isInvalid: true };
  }
  return { value, isInvalid: false };
}

/**
 * The settings for activated Remote Config values. Only console (`remote`) values count; `default`
 * and `static` ones give the in-code default. A console value must be a whole number of 1 to 6
 * digits (surrounding spaces allowed) within the key's range; anything else gives that key's
 * default and lists the key in `invalidKeys`. Keys outside Table R are ignored. Pure.
 */
export function parseRemoteSettings(values: Readonly<Record<string, NativeRemoteValue>>): {
  settings: RemoteSettings;
  invalidKeys: readonly RemoteSettingKey[];
} {
  const invalidKeys: RemoteSettingKey[] = [];
  const parsed = mapRemoteSettingDefinitions((definition) => {
    const remote = Object.hasOwn(values, definition.key) ? values[definition.key] : undefined;
    const { value, isInvalid } = parseValue(definition, remote);
    if (isInvalid) {
      invalidKeys.push(definition.key);
    }
    return value;
  });
  return { settings: toRemoteSettings(parsed), invalidKeys };
}
