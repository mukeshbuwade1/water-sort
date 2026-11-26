import { type StarRating } from '@/player/types';
import { MAX_LEVEL } from '@/utils/level';

type LevelProgress = {
  currentLevel: number;
  bestStars: Readonly<Record<string, StarRating>>;
};

export function isStarRating(value: unknown): value is StarRating {
  return value === 1 || value === 2 || value === 3;
}

/** True once `level` has been completed at least once: it has a best-stars record. */
export function hasCompletedLevel(
  progress: Pick<LevelProgress, 'bestStars'>,
  level: number,
): boolean {
  return Object.hasOwn(progress.bestStars, String(level));
}

/** Levels 1 to `currentLevel` are playable. */
export function isLevelUnlocked(level: number, currentLevel: number): boolean {
  return Number.isInteger(level) && level >= 1 && level <= currentLevel;
}

/**
 * Records a completed level: keeps the higher of the old and new stars, and unlocks the next level
 * when the current one is completed. Returns null for a locked or invalid level or invalid stars.
 * The input is never mutated, and `bestStars` is returned as is when the stars do not improve.
 */
export function applyLevelCompletion(
  progress: LevelProgress,
  level: number,
  stars: number,
): LevelProgress | null {
  if (!isLevelUnlocked(level, progress.currentLevel) || level > MAX_LEVEL || !isStarRating(stars)) {
    return null;
  }
  const key = String(level);
  const previous: StarRating | undefined = progress.bestStars[key];
  const bestStars =
    previous !== undefined && previous >= stars
      ? progress.bestStars
      : { ...progress.bestStars, [key]: stars };
  const currentLevel =
    level === progress.currentLevel
      ? Math.min(progress.currentLevel + 1, MAX_LEVEL)
      : progress.currentLevel;
  return { currentLevel, bestStars };
}
