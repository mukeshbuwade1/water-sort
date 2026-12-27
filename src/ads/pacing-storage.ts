import AsyncStorage from '@react-native-async-storage/async-storage';

import { parsePacing, type SavedPacing } from '@/ads/interstitial-policy';

/** Kept on this device only: never in the player document, so it never reaches cloud save. */
export const AD_PACING_STORAGE_KEY = 'watersort:ad-pacing';

export async function readPacing(): Promise<SavedPacing> {
  return parsePacing(await AsyncStorage.getItem(AD_PACING_STORAGE_KEY));
}

/** Never rejects: a failed write only risks one ad's pacing. */
export function writePacing(pacing: SavedPacing): void {
  AsyncStorage.setItem(AD_PACING_STORAGE_KEY, JSON.stringify(pacing)).catch(() => undefined);
}
