import { getNetworkStateAsync } from 'expo-network';

/**
 * Whether the phone can reach the internet right now (on Android, a network Android has confirmed
 * works). LevelPlay can report "no ad" for an auction that failed because the phone is offline, so
 * Add Bottle checks this before treating "no ad" as the ad network's answer. When the state can't
 * be read, it counts as online: the ad network's answer is believed. Never rejects.
 */
export async function isInternetReachable(): Promise<boolean> {
  try {
    const state = await getNetworkStateAsync();
    return state.isInternetReachable ?? state.isConnected ?? true;
  } catch {
    return true;
  }
}
