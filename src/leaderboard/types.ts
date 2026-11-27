/**
 * The leaderboard's data shapes. The screen and its components depend only on these, so the data
 * source behind `useLeaderboard` can change without touching them.
 */

/** One entry of the board. `rank` starts at 1; `isPlayer` marks the local player's own entry. */
export type LeaderboardRow = {
  readonly rank: number;
  readonly name: string;
  readonly level: number;
  readonly isPlayer: boolean;
};

/**
 * What the screen renders: every row in rank order, the player's row (or `null` when the player is
 * not on the board) and a key that changes whenever a new board is drawn.
 */
export type LeaderboardData = {
  readonly rows: readonly LeaderboardRow[];
  readonly playerRow: LeaderboardRow | null;
  readonly boardKey: string;
};
