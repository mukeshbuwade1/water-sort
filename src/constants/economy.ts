/**
 * The game economy: every coin price, free-use count, per-attempt limit, ad timing and pop-up timing
 * lives here. Constants only. The tunable values (prices, rewards, free undos, ad and pop-up
 * timings) are the in-code
 * defaults for `@/remote-settings`, and the game reads their live values there, through
 * `getRemoteSettings()`. The per-attempt limit, the hearts needed to play and the star thresholds
 * are not remote, and are read from here directly.
 */
import type { Tier } from '@/game';

/** Undos in each attempt that cost nothing. */
export const FREE_UNDOS_PER_ATTEMPT = 3;

/** Price of each undo after the free ones. */
export const UNDO_COST_COINS = 10;

/** Price of one extra empty bottle. */
export const ADD_BOTTLE_COST_COINS = 100;

/** Most bottles a player can add in one attempt. */
export const MAX_ADDED_BOTTLES_PER_ATTEMPT = 1;

/** Coins paid for solving a level, by the tier its badge shows. */
export const LEVEL_REWARD_COINS: Readonly<Record<Tier, number>> = {
  easy: 10,
  medium: 15,
  hard: 25,
  pro: 40,
};

/** Extra coins on top of the tier reward for solving a bonus level. */
export const BONUS_LEVEL_EXTRA_COINS = 10;

/** Price of filling every heart at once. */
export const REFILL_LIVES_COST_COINS = 150;

/** Hearts needed to start or retry a level. Starting never spends one; only a failure does. */
export const LIVES_NEEDED_TO_PLAY = 1;

/** Most helper uses (undos plus added bottles) in an attempt that still earn 3 stars. */
export const THREE_STAR_MAX_HELPER_USES = 0;

/** Most helper uses in an attempt that still earn 2 stars; more earn 1. */
export const TWO_STAR_MAX_HELPER_USES = 2;

/** Levels between two interstitial ads (used by the AdMob feature). */
export const INTERSTITIAL_EVERY_N_LEVELS = 3;

/** The first level after which an interstitial ad may show (used by the AdMob feature). */
export const FIRST_INTERSTITIAL_LEVEL = 6;

/** Fewest seconds between two interstitial ads (used by the AdMob feature). */
export const INTERSTITIAL_MIN_SECONDS = 180;

/** How many times the reward a rewarded ad pays in total; 2 doubles it (used by the AdMob feature). */
export const REWARDED_COIN_MULTIPLIER = 2;

/** The first completed level after which the SAVE YOUR PROGRESS pop-up may show. */
export const SIGN_IN_PROMPT_FIRST_LEVEL = 5;

/** Levels after the last SAVE YOUR PROGRESS pop-up before it may show again. */
export const SIGN_IN_PROMPT_EVERY_LEVELS = 10;

/** Most times the SAVE YOUR PROGRESS pop-up shows; 0 turns it off. */
export const SIGN_IN_PROMPT_MAX_SHOWS = 3;

/** Won levels after the sign-in pop-up is answered (or a sign-in) before the rate pop-up is due. */
export const RATE_PROMPT_DELAY_WINS = 3;

/** Won levels after a rate pop-up before it is due again. */
export const RATE_PROMPT_RETRY_WINS = 10;

/** Most times the RATE WATER SORT pop-up shows; 0 turns it off. */
export const RATE_PROMPT_MAX_SHOWS = 2;
