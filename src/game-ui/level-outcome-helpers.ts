import { type FailReason, stuckAddBottleOption, stuckUndoOption } from '@/game-ui/level-outcome';
import { type SessionStatus } from '@/game-ui/session';
import { type GameHelpers } from '@/game-ui/use-game-helpers';
import { type GameSession } from '@/game-ui/use-game-session';
import { type StreakBonus } from '@/game-ui/win-streak-model';
import { getPlayerSnapshot } from '@/player/store';
import { type StarRating } from '@/player/types';
import { type LevelChest } from '@/rewards/level-chest';

/** What the outcome layer shows, in priority order. */
export type OutcomeContent = 'outOfHearts' | 'failed' | 'completed' | 'stuck';

/**
 * A win: its stars, the level reward it paid (0 on a replay), the win streak bonus it paid on top
 * (null for none), and the level chest it paid (null unless this win paid one).
 */
export type WinResult = {
  stars: StarRating;
  coins: number;
  streakBonus: StreakBonus | null;
  chest: LevelChest | null;
};

/** The decided failure: why the attempt failed. */
export type Failure = { reason: FailReason };

type ContentInput = {
  showOutOfHearts: boolean;
  isFailed: boolean;
  status: SessionStatus;
  isStuckDismissed: boolean;
};

export function pickContent({
  showOutOfHearts,
  isFailed,
  status,
  isStuckDismissed,
}: ContentInput): OutcomeContent | null {
  if (showOutOfHearts) {
    return 'outOfHearts';
  }
  if (isFailed) {
    return 'failed';
  }
  if (status === 'won') {
    return 'completed';
  }
  return status === 'stuck' && !isStuckDismissed ? 'stuck' : null;
}

/** Stuck waits for the last pour to land, a win also for the sparkles; the rest show at once. */
export function isContentRevealed(
  content: OutcomeContent | null,
  isPourDone: boolean,
  isWinRevealed: boolean,
): boolean {
  switch (content) {
    case null:
      return false;
    case 'stuck':
      return isPourDone;
    case 'completed':
      return isWinRevealed;
    case 'failed':
    case 'outOfHearts':
      return true;
  }
}

/**
 * The NO MOVES LEFT option handlers. Each re-checks its option against the latest balance before
 * asking the helper, so the NEED COINS panel can never open from the outcome layer.
 */
export function stuckOptionHandlers(
  session: GameSession,
  helpers: GameHelpers,
): { stuckUndo: () => void; stuckAddBottle: () => void } {
  return {
    stuckUndo() {
      const option = stuckUndoOption({
        canUndo: session.canUndo,
        undosUsed: session.undosUsed,
        coins: getPlayerSnapshot().coins,
        viaAd: helpers.isUndoViaAd,
      });
      if (!option.disabled) {
        helpers.requestUndo();
      }
    },
    stuckAddBottle() {
      const option = stuckAddBottleOption({
        canAddBottle: session.canAddBottle,
        bottlesAdded: session.bottlesAdded,
        coins: getPlayerSnapshot().coins,
        viaAd: helpers.isAddBottleViaAd,
      });
      if (!option.disabled) {
        helpers.requestAddBottle();
      }
    },
  };
}
