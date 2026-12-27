import { countCompletedLevel } from '@/ads';
import { logEvent } from '@/analytics';
import { levelChestEventParams } from '@/game-ui/level-chest-model';
import { addCoins } from '@/player/actions';
import { completeLevelWithChest, type LevelCompletionResult } from '@/player/reward-actions';
import { type StarRating } from '@/player/types';

type LevelWinInput = {
  level: number;
  stars: StarRating;
  /** The level reward (0 on a replay). */
  winCoins: number;
};

/**
 * Pays a won level, once per play area (the caller guards it): the level reward, then the
 * completion and its level chest in one commit (`completeLevelWithChest` decides first completion
 * and the chest inside that commit, so a chest never pays twice). Logs `level_chest_opened` once
 * for a chest paid. Returns the action's result as is.
 */
export function payLevelWin({ level, stars, winCoins }: LevelWinInput): LevelCompletionResult {
  // Counted at the win, so leaving the result any way does not skip an earned interstitial.
  countCompletedLevel(level);
  if (winCoins > 0) {
    addCoins(winCoins);
  }
  const result = completeLevelWithChest(level, stars);
  if (result.chest !== null) {
    logEvent('level_chest_opened', levelChestEventParams(level, result.chest));
  }
  return result;
}
