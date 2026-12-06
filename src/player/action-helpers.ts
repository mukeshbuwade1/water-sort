import { applyLevelCompletion } from '@/player/progress';
import { updatePlayer } from '@/player/store';
import { type PlayerData } from '@/player/types';

/**
 * Helpers shared by the player actions (`@/player/actions` and `@/player/reward-actions`), so the
 * commit and completion rules live in one place.
 */

/**
 * Like `updatePlayer`, but reports whether `decide` accepted the change (did not return null), even
 * when the accepted change leaves the document as it was.
 */
export function updateIfAccepted(
  decide: (current: PlayerData, now: number) => PlayerData | null,
): boolean {
  let accepted = false;
  updatePlayer((current, now) => {
    const next = decide(current, now);
    if (next === null) {
      return current;
    }
    accepted = true;
    return next;
  });
  return accepted;
}

/**
 * `current` with an unlocked level's completion (1 to 3 stars) applied, `current` itself when that
 * changes nothing (a replay that improves nothing), or null for a locked or invalid level or stars.
 */
export function withLevelCompletion(
  current: PlayerData,
  level: number,
  stars: number,
): PlayerData | null {
  const progress = applyLevelCompletion(current, level, stars);
  if (progress === null) {
    return null;
  }
  const isUnchanged =
    progress.currentLevel === current.currentLevel && progress.bestStars === current.bestStars;
  return isUnchanged
    ? current
    : { ...current, currentLevel: progress.currentLevel, bestStars: progress.bestStars };
}
