/**
 * Teaching a new player: the coach hint over level 1's board, which shows until the first level is
 * won, and the How to play steps in Settings. Pure: no React or React Native, so when they show and what
 * they say are unit-tested.
 */
import { FIRST_LEVEL } from '@/player/defaults';

/** What the hint says at each step of the first level. */
export const FIRST_LEVEL_HINTS = {
  pick: 'Tap a bottle to pick it up.',
  pour: 'Now tap another bottle to pour into it: an empty one, or one with the same colour on top.',
  sort: 'Keep pouring until each bottle holds one colour.',
  won: 'Well done! Every colour is sorted.',
} as const;

/** The longest hint. The card is always this tall, so the board never moves as the hint changes. */
export const LONGEST_FIRST_LEVEL_HINT: string = Object.values(FIRST_LEVEL_HINTS).reduce(
  (longest, hint) => (hint.length > longest.length ? hint : longest),
);

/** How to play in Settings, one step per line. */
export const HOW_TO_PLAY_STEPS = [
  'Tap a bottle to pick it up.',
  'Tap another bottle to pour into it. It must be empty, or have the same colour on top.',
  'Fill each bottle with one colour to win.',
] as const;

/** The player has won the first level (it unlocked level 2), so the game needs no teaching. */
export function hasWonFirstLevel(currentLevel: number): boolean {
  return currentLevel > FIRST_LEVEL;
}

/**
 * Whether the hint shows on this level: only on the first level, and only while the player hasn't
 * won it yet. Read once when the level opens, so the board keeps its size when the win unlocks
 * level 2.
 */
export function isFirstLevelHintShown(level: number, currentLevel: number): boolean {
  return level === FIRST_LEVEL && !hasWonFirstLevel(currentLevel);
}

export type FirstLevelHintInput = Readonly<{
  /** A bottle is picked up, waiting for the bottle to pour into. */
  hasSelection: boolean;
  /** Pours made in this attempt and not undone. */
  pours: number;
  /** Every colour is sorted. */
  isWon: boolean;
}>;

/** The next thing to do: pick a bottle up, pour it, keep going, or well done. */
export function firstLevelHintText({ hasSelection, pours, isWon }: FirstLevelHintInput): string {
  if (isWon) {
    return FIRST_LEVEL_HINTS.won;
  }
  if (hasSelection) {
    return FIRST_LEVEL_HINTS.pour;
  }
  return pours === 0 ? FIRST_LEVEL_HINTS.pick : FIRST_LEVEL_HINTS.sort;
}
