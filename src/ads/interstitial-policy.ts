import { type RemoteSettings } from '@/remote-settings';

/** The remote settings that pace interstitials. */
export type InterstitialSettings = Pick<
  RemoteSettings,
  'interstitialEveryNLevels' | 'firstInterstitialLevel' | 'interstitialMinSeconds'
>;

const MS_PER_SECOND = 1000;

/** The pacing saved on this device, so closing the app neither skips an ad nor restarts it. */
export type SavedPacing = Readonly<{
  /** Levels won since the last interstitial opened. */
  completedSinceLast: number;
  /** An interstitial is earned and has not opened yet. */
  isDue: boolean;
  /** A rewarded ad opened since the last win or break. */
  hadRewarded: boolean;
  /** When the last full-screen ad (interstitial or rewarded) opened, in epoch ms. */
  lastFullScreenAdAt: number | null;
}>;

export const NEW_PACING: SavedPacing = Object.freeze({
  completedSinceLast: 0,
  isDue: false,
  hadRewarded: false,
  lastFullScreenAdAt: null,
});

/** Whether each field of a stored value has its type. */
function isSavedPacing(value: unknown): value is SavedPacing {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const fields: Partial<Record<keyof SavedPacing, unknown>> = value;
  const { completedSinceLast, isDue, hadRewarded, lastFullScreenAdAt } = fields;
  return (
    typeof completedSinceLast === 'number' &&
    typeof isDue === 'boolean' &&
    typeof hadRewarded === 'boolean' &&
    (lastFullScreenAdAt === null || typeof lastFullScreenAdAt === 'number')
  );
}

/** The stored pacing; a missing or invalid value reads as a new one. */
export function parsePacing(json: string | null): SavedPacing {
  if (json === null) {
    return NEW_PACING;
  }
  try {
    const parsed: unknown = JSON.parse(json);
    return isSavedPacing(parsed) ? parsed : NEW_PACING;
  } catch {
    return NEW_PACING;
  }
}

/**
 * The pacing after winning a level (Table I): an interstitial is earned only from the first
 * interstitial level, only every N won levels, and never by a level in which the player watched a
 * rewarded ad (the count stays, so the next level can earn it). Pure.
 */
export function pacingAfterWin(
  pacing: SavedPacing,
  completedLevel: number,
  settings: InterstitialSettings,
): SavedPacing {
  const completedSinceLast = pacing.completedSinceLast + 1;
  return {
    completedSinceLast,
    isDue:
      !pacing.hadRewarded &&
      completedLevel >= settings.firstInterstitialLevel &&
      completedSinceLast >= settings.interstitialEveryNLevels,
    hadRewarded: false,
    lastFullScreenAdAt: pacing.lastFullScreenAdAt,
  };
}

/**
 * Whether an earned interstitial may show now: never sooner than the minimum gap after the last
 * full-screen ad. A clock that went backwards counts as too soon. Pure.
 */
export function isGapOver(
  lastFullScreenAdAt: number | null,
  now: number,
  settings: InterstitialSettings,
): boolean {
  if (lastFullScreenAdAt === null) {
    return true;
  }
  const elapsedMs = now - lastFullScreenAdAt;
  return elapsedMs >= 0 && elapsedMs >= settings.interstitialMinSeconds * MS_PER_SECOND;
}

/**
 * The interstitial pacing. An earned ad stays due until one opens, whichever way the player leaves
 * the result. Any full-screen ad that opens sets the gap; only an interstitial resets the count,
 * and a rewarded one skips the next break.
 */
export class InterstitialPacing {
  private pacing: SavedPacing = NEW_PACING;
  private isChanged = false;

  constructor(private readonly save: (pacing: SavedPacing) => void) {}

  /** The pacing an earlier session saved; ignored once this session has changed it. */
  restore(saved: SavedPacing): void {
    if (!this.isChanged) {
      this.pacing = saved;
    }
  }

  countWin(completedLevel: number, settings: InterstitialSettings): void {
    this.change(pacingAfterWin(this.pacing, completedLevel, settings));
  }

  /** At a break: whether an interstitial should show. A rewarded ad watched just before skips it. */
  takeBreak(now: number, settings: InterstitialSettings): boolean {
    if (this.pacing.hadRewarded) {
      this.change({ ...this.pacing, isDue: false, hadRewarded: false });
      return false;
    }
    return this.pacing.isDue && isGapOver(this.pacing.lastFullScreenAdAt, now, settings);
  }

  /** A full-screen ad opened at `now` (epoch ms). */
  adOpened(format: 'interstitial' | 'rewarded', now: number): void {
    this.change(
      format === 'interstitial'
        ? { ...this.pacing, completedSinceLast: 0, isDue: false, lastFullScreenAdAt: now }
        : { ...this.pacing, hadRewarded: true, lastFullScreenAdAt: now },
    );
  }

  private change(next: SavedPacing): void {
    this.isChanged = true;
    this.pacing = next;
    this.save(next);
  }
}
