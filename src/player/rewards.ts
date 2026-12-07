/**
 * The reward progress kept in the player document (`rewards`, schema 3): the daily reward track,
 * the win streak and the last level chest paid. Constants and types only: the rules live in
 * `@/rewards`. `firestore.rules` repeats the limits, and the rules tests import them, so drift fails
 * those tests.
 */

/** Days in the daily reward track: Day 1 is index 0 and Day 7 is index 6. */
export const DAILY_REWARD_DAYS = 7;

/** Largest `winStreak` and `bestWinStreak` value. */
export const MAX_WIN_STREAK = 999_999_999;

/** The five keys, in canonical order. */
export type PlayerRewards = {
  /** The index of the next day to claim, 0 to `DAILY_REWARD_DAYS - 1`. */
  dailyNextDay: number;
  /** The device-local date of the last claim as `YYYY-MM-DD`, or null when nothing was claimed. */
  dailyLastClaimDate: string | null;
  /** The current win streak, 0 to `MAX_WIN_STREAK`. */
  winStreak: number;
  /** The best win streak, `winStreak` to `MAX_WIN_STREAK`. */
  bestWinStreak: number;
  /** The highest level whose level chest was paid, 0 to `MAX_LEVEL`; 0 means none. */
  chestLevel: number;
};

/** A new player's reward progress: nothing claimed, no streak, no chest paid. */
export const DEFAULT_REWARDS: Readonly<PlayerRewards> = Object.freeze({
  dailyNextDay: 0,
  dailyLastClaimDate: null,
  winStreak: 0,
  bestWinStreak: 0,
  chestLevel: 0,
});

/** A copy of `rewards` in canonical key order, with nothing else on it. */
export function copyRewards(rewards: Readonly<PlayerRewards>): PlayerRewards {
  return {
    dailyNextDay: rewards.dailyNextDay,
    dailyLastClaimDate: rewards.dailyLastClaimDate,
    winStreak: rewards.winStreak,
    bestWinStreak: rewards.bestWinStreak,
    chestLevel: rewards.chestLevel,
  };
}
