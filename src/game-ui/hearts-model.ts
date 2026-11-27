/**
 * The hearts rules the game screens use: whether the player may start a level, what REFILL can do,
 * how long until every heart is back, and the text of the hearts pill, the HEARTS panel and the
 * OUT OF HEARTS panel. Pure: no React or React Native, so every rule and string is unit-tested.
 * The refill price comes from remote settings, read at the time of use; the other numbers come from
 * the economy and lives modules.
 */
import { LIVES_NEEDED_TO_PLAY } from '@/constants/economy';
import {
  getLivesStatus,
  LIFE_REGEN_MS,
  type LivesState,
  type LivesStatus,
  MAX_LIVES,
} from '@/player/lives';
import { getRemoteSettings } from '@/remote-settings';
import {
  formatDurationWords,
  formatWholeMinutesWords,
  groupThousands,
  toWholeCount,
} from '@/utils/format';

const MS_PER_SECOND = 1000;
const SECONDS_PER_LIFE = LIFE_REGEN_MS / MS_PER_SECOND;

/** The title of Home's hearts panel when it opens with at least one heart. */
export const HEARTS_PANEL_TITLE = 'HEARTS';

/** Shown, and read, when every heart is full. */
export const ALL_HEARTS_FULL_TEXT = 'All hearts are full';

/** What REFILL can do: nothing (hearts are full), buy the refill, or not afford it. */
export type RefillState = 'full' | 'affordable' | 'short';

/** True when the player has a heart to start or retry a level at `now` (Table L). */
export function hasLifeToPlay(state: LivesState, now: number): boolean {
  return getLivesStatus(state, now).lives >= LIVES_NEEDED_TO_PLAY;
}

/** Whether REFILL applies to these hearts and these coins (Table L). */
export function getRefillState(status: LivesStatus, coins: number): RefillState {
  if (status.nextLifeInMs === null) {
    return 'full';
  }
  return coins >= getRemoteSettings().refillLivesCostCoins ? 'affordable' : 'short';
}

/** "No hearts left. Next heart in 12 minutes 34 seconds" */
export function nextHeartAccessibilityLabel(seconds: number): string {
  return `No hearts left. Next heart in ${formatDurationWords(seconds)}`;
}

/** "Refill all hearts for 150 coins", plus why it cannot be bought when it cannot. */
export function refillAccessibilityLabel(state: RefillState): string {
  const label = `Refill all hearts for ${groupThousands(getRemoteSettings().refillLivesCostCoins)} coins`;
  switch (state) {
    case 'affordable':
      return label;
    case 'short':
      return `${label}, not enough coins`;
    case 'full':
      return `${label}, hearts are full`;
  }
}

/** "Hearts: 1. You can play again" */
export function heartsReadyAccessibilityLabel(lives: number): string {
  return `Hearts: ${lives}. You can play again`;
}

/**
 * Seconds until every heart is back (Table H): the wait for the next heart plus a full regeneration
 * for each heart after it. Null when hearts are already full.
 */
export function secondsUntilFull(lives: number, nextLifeInSeconds: number | null): number | null {
  if (nextLifeInSeconds === null) {
    return null;
  }
  const heartsAfterNext = Math.max(0, MAX_LIVES - toWholeCount(lives) - 1);
  return nextLifeInSeconds + heartsAfterNext * SECONDS_PER_LIFE;
}

/** "3 OF 5 HEARTS" */
export function heartsCountText(lives: number): string {
  return `${toWholeCount(lives)} OF ${MAX_LIVES} HEARTS`;
}

/** "Hearts: 3 of 5" */
function heartsOutOfMax(lives: number): string {
  return `Hearts: ${toWholeCount(lives)} of ${MAX_LIVES}`;
}

/**
 * The HEARTS panel's status for screen readers (Table H): "Hearts: 5 of 5. All hearts are full", or
 * "Hearts: 3 of 5. Next heart in 12 minutes 34 seconds. All hearts full in 32 minutes 34 seconds".
 */
export function heartsStatusAccessibilityLabel(
  lives: number,
  nextLifeInSeconds: number | null,
): string {
  const untilFull = secondsUntilFull(lives, nextLifeInSeconds);
  if (nextLifeInSeconds === null || untilFull === null) {
    return `${heartsOutOfMax(lives)}. ${ALL_HEARTS_FULL_TEXT}`;
  }
  return (
    `${heartsOutOfMax(lives)}. Next heart in ${formatDurationWords(nextLifeInSeconds)}. ` +
    `All hearts full in ${formatDurationWords(untilFull)}`
  );
}

/**
 * The Home hearts pill for screen readers (Table P): "Hearts: 5 of 5, full" or
 * "Hearts: 3 of 5, next heart in 12 minutes". Whole minutes, so it changes at most once a minute.
 */
export function heartsPillAccessibilityLabel(
  lives: number,
  nextLifeInSeconds: number | null,
): string {
  if (nextLifeInSeconds === null) {
    return `${heartsOutOfMax(lives)}, full`;
  }
  return `${heartsOutOfMax(lives)}, next heart in ${formatWholeMinutesWords(nextLifeInSeconds)}`;
}

/** Announced once when a heart regenerates while OUT OF HEARTS is open. */
export const HEARTS_READY_ANNOUNCEMENT = 'You have a heart. You can play again.';

/** Announced after a successful REFILL. */
export const REFILL_DONE_ANNOUNCEMENT = 'Hearts refilled.';
