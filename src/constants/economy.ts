/**
 * The game economy: every coin price, free-use count, per-attempt limit, ad timing, pop-up timing
 * and reward value (daily reward, win-streak bonuses, level chests and the streak saver) lives here.
 * Constants only. The tunable values (prices, rewards, free undos, ad and pop-up timings, and the
 * reward values) are the in-code defaults for `@/remote-settings`, and the game reads their live
 * values there, through `getRemoteSettings()`. The per-attempt limit, the hearts needed to play,
 * the star thresholds and the win-streak milestones are not remote, and are read from here or from
 * `@/rewards` directly.
 */
import type { Tier } from '@/game';

/**
 * Undos that cost nothing, per player: in total, across every level and attempt, not per level.
 * After them every undo costs `UNDO_COST_COINS`, or a rewarded ad when the player is short.
 */
export const FREE_UNDOS_PER_PLAYER = 3;

/** Price of each undo after the player's free ones. */
export const UNDO_COST_COINS = 50;

/** Price of one hint (the next move to make), when the player can pay it; else an ad pays. Remote: `hint_cost_coins`. */
export const HINT_COST_COINS = 90;

/** Most bottles a player can add to a board, kept through Reset. Each one costs a rewarded ad, never coins. */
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

/**
 * Levels between two interstitial ads: from the first interstitial level, every other level (6, 8,
 * 10, ...). A level whose ad did not load, or in which the player watched a rewarded ad, leaves the
 * count due, so the next level may show one.
 */
export const INTERSTITIAL_EVERY_N_LEVELS = 2;

/** The first level after which an interstitial ad may show (used by the AdMob feature). */
export const FIRST_INTERSTITIAL_LEVEL = 6;

/**
 * Fewest seconds between an interstitial and the last full-screen ad (interstitial or rewarded), so
 * a fast player never sees one more often than about every minute and a half.
 */
export const INTERSTITIAL_MIN_SECONDS = 90;

/** How many times the reward a rewarded ad pays in total; 2 doubles it (used by the AdMob feature). */
export const REWARDED_COIN_MULTIPLIER = 2;

/**
 * Won levels, counted from the first one, before the rate pop-up is due: a new player who continues
 * after every level sees it after level 5, before the first interstitial (level 6).
 */
export const RATE_PROMPT_DELAY_WINS = 5;

/** Won levels after a rate pop-up before it is due again. */
export const RATE_PROMPT_RETRY_WINS = 10;

/** Most times the RATE WATER SORT pop-up shows; 0 turns it off. */
export const RATE_PROMPT_MAX_SHOWS = 2;

/** Coins paid on each day of the daily reward track, Day 1 to Day 7. */
export type DailyRewardCoins = readonly [number, number, number, number, number, number, number];

/** Coins paid on each day of the daily reward track; one entry per day (`DAILY_REWARD_DAYS`). */
export const DAILY_REWARD_COINS: DailyRewardCoins = Object.freeze([
  20, 30, 40, 50, 60, 80, 150,
] as const);

/** Win-streak bonus at a streak of 3; 0 pays no bonus. */
export const STREAK_BONUS_3_WINS_COINS = 20;

/** Win-streak bonus at a streak of 5; 0 pays no bonus. */
export const STREAK_BONUS_5_WINS_COINS = 50;

/** Win-streak bonus at a streak of 10; 0 pays no bonus. */
export const STREAK_BONUS_10_WINS_COINS = 120;

/** Win-streak bonus at every 5 wins after 10 (15, 20, 25 and so on); 0 pays no bonus. */
export const STREAK_BONUS_EVERY_5_WINS_COINS = 50;

/** A level chest pays on the first completion of every level that is a multiple of this. */
export const LEVEL_CHEST_EVERY_LEVELS = 10;

/** Coins in a level chest. */
export const LEVEL_CHEST_COINS = 50;

/** A big chest (coins and full hearts) replaces the level chest on multiples of this. */
export const BIG_CHEST_EVERY_LEVELS = 50;

/** Coins in a big chest. */
export const BIG_CHEST_COINS = 200;

/** Price of the streak saver, which keeps a win streak after a failed level. */
export const STREAK_SAVER_COST_COINS = 60;

/** The smallest win streak for which the streak saver is offered. */
export const STREAK_SAVER_MIN_STREAK = 3;
