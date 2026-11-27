import { type RemoteSettings } from '@/remote-settings';

/** The remote settings that pace interstitials. */
export type InterstitialSettings = Pick<
  RemoteSettings,
  'interstitialEveryNLevels' | 'firstInterstitialLevel' | 'interstitialMinSeconds'
>;

export type InterstitialPolicyInput = {
  /** The number of the level just completed. */
  completedLevel: number;
  /** COMPLETED! continues since the last interstitial opened, this one included. */
  completedSinceLast: number;
  /** When the last full-screen ad (interstitial or rewarded) opened, in epoch ms; null for none. */
  lastFullScreenAdAt: number | null;
  now: number;
  settings: InterstitialSettings;
};

const MS_PER_SECOND = 1000;

/**
 * Whether an interstitial may show after this COMPLETED! (Table I): only from the first
 * interstitial level, only every N completed levels, and never sooner than the minimum gap after
 * the last full-screen ad. A clock that went backwards counts as too soon. Pure.
 */
export function shouldShowInterstitial({
  completedLevel,
  completedSinceLast,
  lastFullScreenAdAt,
  now,
  settings,
}: InterstitialPolicyInput): boolean {
  if (completedLevel < settings.firstInterstitialLevel) {
    return false;
  }
  if (completedSinceLast < settings.interstitialEveryNLevels) {
    return false;
  }
  if (lastFullScreenAdAt === null) {
    return true;
  }
  const elapsedMs = now - lastFullScreenAdAt;
  return elapsedMs >= 0 && elapsedMs >= settings.interstitialMinSeconds * MS_PER_SECOND;
}
