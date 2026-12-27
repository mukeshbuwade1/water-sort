/**
 * The text of the level complete popup: its title, the line explaining the stars, the figure chips,
 * the coin total under the reward and the main button.
 */
import { type StarRating } from '@/player/types';
import { groupThousands } from '@/utils/format';
import { MAX_LEVEL } from '@/utils/level';

function countWords(count: number, unit: string): string {
  return `${groupThousands(count)} ${count === 1 ? unit : `${unit}s`}`;
}

/** "Level 7 complete!" */
export function levelCompleteTitle(level: number): string {
  return `Level ${groupThousands(level)} complete!`;
}

/** The line under the title: what the stars mean, and how to earn more. */
export function winPraiseText(stars: StarRating): string {
  switch (stars) {
    case 3:
      return 'Perfect sort! No helpers needed.';
    case 2:
      return 'Nicely sorted! Solve it without helpers for 3 stars.';
    case 1:
      return 'Sorted! Use fewer helpers for more stars.';
  }
}

/** The moves chip: "12 moves", "1 move". */
export function movesText(moves: number): string {
  return countWords(moves, 'move');
}

/** The helpers chip: "No helpers", "1 helper", "3 helpers". Undos and added bottles count. */
export function helpersText(uses: number): string {
  return uses === 0 ? 'No helpers' : countWords(uses, 'helper');
}

/** The player's coins after the win, under the reward: "Coins added · 230 total". */
export function coinsTotalText(total: number): string {
  return `Coins added · ${groupThousands(total)} total`;
}

/** True on the last level, after which there is no next one. */
export function isLastLevel(level: number): boolean {
  return level >= MAX_LEVEL;
}

/** The title of the last level's win: the player has finished the game. */
export const ALL_LEVELS_TITLE = 'You finished every level!';

/** The line under it, in place of what the stars mean. */
export const ALL_LEVELS_TEXT = 'Thank you for playing. Want more? Tell us.';

/** The button that asks for more levels, on the feedback page. */
export const REQUEST_LEVELS_LABEL = 'Request more levels';

/** Next level's label between its press and the interstitial after the level opening. */
export const OPENING_AD_LABEL = 'Loading ad';

/** The main button: "Next level", or "Done" on the last level, which goes Home. */
export function nextLevelLabel(level: number): string {
  return isLastLevel(level) ? 'Done' : 'Next level';
}
