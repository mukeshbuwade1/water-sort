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
  /** A rewarded ad opened since the last COMPLETED! break (during this level, or on COMPLETED!). */
  hadRewardedSinceLastBreak: boolean;
  now: number;
  settings: InterstitialSettings;
};

const MS_PER_SECOND = 1000;

/**
 * Whether an interstitial may show after this COMPLETED! (Table I): only from the first
 * interstitial level, only every N completed levels, never after a level in which the player
 * already watched a rewarded ad (the count stays due, so it can show after the next level), and
 * never sooner than the minimum gap after the last full-screen ad. A clock that went backwards
 * counts as too soon. Pure.
 */
export function shouldShowInterstitial({
  completedLevel,
  completedSinceLast,
  lastFullScreenAdAt,
  hadRewardedSinceLastBreak,
  now,
  settings,
}: InterstitialPolicyInput): boolean {
  if (completedLevel < settings.firstInterstitialLevel || hadRewardedSinceLastBreak) {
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

/** The pacing of one break: what `shouldShowInterstitial` needs from the app session so far. */
export type BreakPacing = Pick<
  InterstitialPolicyInput,
  'completedSinceLast' | 'lastFullScreenAdAt' | 'hadRewardedSinceLastBreak'
>;

/**
 * The interstitial pacing of one app session (AC-20, AC-22). Any full-screen ad that opens sets
 * the gap; only an interstitial resets the count, and a rewarded one skips the next break.
 */
export class InterstitialPacing {
  private completedSinceLast = 0;
  private lastFullScreenAdAt: number | null = null;
  private hadRewardedSinceLastBreak = false;

  /** Counts a COMPLETED! break and returns its pacing. A rewarded ad skips this break only. */
  takeBreak(): BreakPacing {
    this.completedSinceLast += 1;
    const pacing = {
      completedSinceLast: this.completedSinceLast,
      lastFullScreenAdAt: this.lastFullScreenAdAt,
      hadRewardedSinceLastBreak: this.hadRewardedSinceLastBreak,
    };
    this.hadRewardedSinceLastBreak = false;
    return pacing;
  }

  /** A full-screen ad opened at `now` (epoch ms). */
  adOpened(format: 'interstitial' | 'rewarded', now: number): void {
    this.lastFullScreenAdAt = now;
    if (format === 'interstitial') {
      this.completedSinceLast = 0;
    } else {
      this.hadRewardedSinceLastBreak = true;
    }
  }
}
