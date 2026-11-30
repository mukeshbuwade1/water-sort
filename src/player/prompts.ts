/**
 * The between-level pop-up counters kept in the player document (`prompts`), and their limits.
 * Constants only: the scheduling rules live in `@/prompts/prompt-policy`. `firestore.rules` repeats
 * the two limits, and the rules tests import them, so drift fails those tests.
 */

/** Largest `wins` and `rateDueWin` value. */
export const MAX_PROMPT_WINS = 999_999_999;

/** Largest `signInShown` and `rateShown` value. */
export const MAX_PROMPT_SHOWS = 10;

/** The six counters, in canonical order. */
export type PlayerPrompts = {
  /** COMPLETED! continues counted for scheduling, 0 to `MAX_PROMPT_WINS`. */
  wins: number;
  /** How many times the sign-in pop-up was chosen, 0 to `MAX_PROMPT_SHOWS`. */
  signInShown: number;
  /** The level after which the sign-in pop-up last showed; 0 means never. */
  signInLastLevel: number;
  /** How many times the rate pop-up was chosen, 0 to `MAX_PROMPT_SHOWS`. */
  rateShown: number;
  /** The `wins` count at which the rate pop-up is due; 0 means not scheduled. */
  rateDueWin: number;
  /** The player chose RATE, so the rate pop-up never shows again. */
  rateDone: boolean;
};

/** A new player's counters: nothing shown, nothing scheduled. */
export const DEFAULT_PROMPTS: Readonly<PlayerPrompts> = Object.freeze({
  wins: 0,
  signInShown: 0,
  signInLastLevel: 0,
  rateShown: 0,
  rateDueWin: 0,
  rateDone: false,
});

/** A copy of `prompts` in canonical key order, with nothing else on it. */
export function copyPrompts(prompts: Readonly<PlayerPrompts>): PlayerPrompts {
  return {
    wins: prompts.wins,
    signInShown: prompts.signInShown,
    signInLastLevel: prompts.signInLastLevel,
    rateShown: prompts.rateShown,
    rateDueWin: prompts.rateDueWin,
    rateDone: prompts.rateDone,
  };
}
