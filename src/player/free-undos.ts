/**
 * The free undo allowance: each player gets a few free undos in total, across every level and
 * attempt (the count comes from remote settings), and pays for every undo after them. The count
 * used is kept in the player document (`freeUndosUsed`), so neither a reset nor a new level gives
 * them back.
 */

/** The most free undos remote settings can grant, and so the largest stored count. */
export const MAX_FREE_UNDOS = 10;

/** Free undos left: the player's allowance less those already used, never below 0. */
export function freeUndosLeft(freeUndosUsed: number, allowance: number): number {
  return Math.max(0, allowance - freeUndosUsed);
}
