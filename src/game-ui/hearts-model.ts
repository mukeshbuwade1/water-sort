/**
 * The hearts rules the game screens use: whether the player may start a level, what REFILL can do,
 * and the screen-reader text of the OUT OF HEARTS panel. Pure: no React or React Native, so every
 * rule and string is unit-tested. Every number comes from the economy module.
 */
import { LIVES_NEEDED_TO_PLAY, REFILL_LIVES_COST_COINS } from '@/constants/economy';
import { getLivesStatus, type LivesState, type LivesStatus } from '@/player/lives';
import { formatDurationWords, groupThousands } from '@/utils/format';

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
  return coins >= REFILL_LIVES_COST_COINS ? 'affordable' : 'short';
}

/** "No hearts left. Next heart in 12 minutes 34 seconds" */
export function nextHeartAccessibilityLabel(seconds: number): string {
  return `No hearts left. Next heart in ${formatDurationWords(seconds)}`;
}

/** "Refill all hearts for 150 coins", plus why it cannot be bought when it cannot. */
export function refillAccessibilityLabel(state: RefillState): string {
  const label = `Refill all hearts for ${groupThousands(REFILL_LIVES_COST_COINS)} coins`;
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

/** Announced once when a heart regenerates while OUT OF HEARTS is open. */
export const HEARTS_READY_ANNOUNCEMENT = 'You have a heart. You can play again.';

/** Announced after a successful REFILL. */
export const REFILL_DONE_ANNOUNCEMENT = 'Hearts refilled.';
