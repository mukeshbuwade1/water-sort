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

/** Servers LevelPlay and its networks need; ad blockers and filtering DNS resolvers block them. */
const AD_SERVER_PROBES = [
  'https://init.supersonicads.com/',
  'https://auction.unityads.unity3d.com/',
  'https://o-sdk.mediation.unity3d.com/',
] as const;

const AD_SERVER_PROBE_TIMEOUT_MS = 4000;

/** True when the server answers at all, whatever the status. */
async function answers(url: string): Promise<boolean> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), AD_SERVER_PROBE_TIMEOUT_MS);
  try {
    await fetch(url, { method: 'HEAD', signal: abort.signal });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Whether any ad server can be reached. A private DNS or an ad blocker makes LevelPlay report
 * "no ad" while the internet works, so Add Bottle checks this before giving a free bottle. Never
 * rejects.
 */
export async function isAdServerReachable(): Promise<boolean> {
  const results = await Promise.all(AD_SERVER_PROBES.map(answers));
  return results.includes(true);
}
