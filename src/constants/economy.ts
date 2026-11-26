/**
 * The game economy: every coin price, free-use count and per-attempt limit lives here, so the
 * session rules, labels and spending all read the same numbers. Constants only.
 */

/** Undos in each attempt that cost nothing. */
export const FREE_UNDOS_PER_ATTEMPT = 3;

/** Price of each undo after the free ones. */
export const UNDO_COST_COINS = 10;

/** Price of one extra empty bottle. */
export const ADD_BOTTLE_COST_COINS = 100;

/** Most bottles a player can add in one attempt. */
export const MAX_ADDED_BOTTLES_PER_ATTEMPT = 1;
