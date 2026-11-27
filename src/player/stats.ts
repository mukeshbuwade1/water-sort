/**
 * The player's progress totals shown on the PROFILE panel. Pure: no React or React Native, so it is
 * unit-tested in Node.
 */
import { isStarRating } from '@/player/progress';

/** Stars on a perfectly completed level. */
const THREE_STARS = 3;

export type PlayerStats = {
  /** The highest unlocked level, the one PLAY opens. */
  currentLevel: number;
  /** Levels with a valid best-stars record. */
  levelsCompleted: number;
  /** The sum of every valid best-stars record. */
  totalStars: number;
  /** Levels whose best is three stars. */
  threeStarLevels: number;
  coins: number;
};

type PlayerStatsInput = {
  currentLevel: number;
  bestStars: Readonly<Record<string, unknown>>;
  coins: number;
};

/**
 * Totals the best-stars records. Only values that are a valid star rating (1, 2 or 3) count, so a
 * malformed record cannot inflate a total. `currentLevel` and `coins` pass through unchanged, and
 * the input is never mutated.
 */
export function getPlayerStats(input: PlayerStatsInput): PlayerStats {
  let levelsCompleted = 0;
  let totalStars = 0;
  let threeStarLevels = 0;
  for (const stars of Object.values(input.bestStars)) {
    if (isStarRating(stars)) {
      levelsCompleted += 1;
      totalStars += stars;
      if (stars === THREE_STARS) {
        threeStarLevels += 1;
      }
    }
  }
  return {
    currentLevel: input.currentLevel,
    levelsCompleted,
    totalStars,
    threeStarLevels,
    coins: input.coins,
  };
}
