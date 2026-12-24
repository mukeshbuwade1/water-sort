/**
 * The hearts rules the game screens use: whether the player may start a level, what REFILL can do,
 * and the text of the hearts pill and the OUT OF HEARTS panel. Pure: no React or React Native, so every rule and string is unit-tested.
 * The refill price comes from remote settings, read at the time of use; the other numbers come from
 * the economy and lives modules.
 */
import { LIVES_NEEDED_TO_PLAY } from '@/constants/economy';
import { getLivesStatus, type LivesState, type LivesStatus, MAX_LIVES } from '@/player/lives';
import { getRemoteSettings } from '@/remote-settings';
import {
  formatDurationWords,
  formatWholeMinutesWords,
  groupThousands,
  toWholeCount,
} from '@/utils/format';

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

/** The Refill button, which reads its text aloud: "Refill for 150 coins". */
export function refillButtonLabel(): string {
  return `Refill for ${groupThousands(getRemoteSettings().refillLivesCostCoins)} coins`;
}

/** "Hearts: 1. You can play again" */
export function heartsReadyAccessibilityLabel(lives: number): string {
  return `Hearts: ${lives}. You can play again`;
}

/** "Hearts: 3 of 5" */
function heartsOutOfMax(lives: number): string {
  return `Hearts: ${toWholeCount(lives)} of ${MAX_LIVES}`;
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
