import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The whole player document is one JSON string under this key. The schema version lives inside the
 * document, so later migrations read the same key.
 */
export const PLAYER_STORAGE_KEY = 'watersort:player-data';

/** The stored player JSON, or null when nothing is stored. */
export function readPlayerJson(): Promise<string | null> {
  return AsyncStorage.getItem(PLAYER_STORAGE_KEY);
}

export function writePlayerJson(json: string): Promise<void> {
  return AsyncStorage.setItem(PLAYER_STORAGE_KEY, json);
}
