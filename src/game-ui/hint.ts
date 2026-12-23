/**
 * The Hint helper's move: the first pour of a solution from the current board, found by the same
 * solver the level generator uses. Pure, so it is unit-tested in Node.
 */
import { type Bottles, type Move, solve } from '@/game';

/**
 * The next move toward a win, or null when the board is already solved, or when no solution was
 * found from here (none exists, or the search ran past its node budget).
 */
export function findHintMove(bottles: Bottles, capacity: number): Move | null {
  const solution = solve(bottles, { capacity });
  return solution === null || solution.length === 0 ? null : solution[0];
}

/** Bottle `index`'s part in a hint: the bottle to pour from, the one to pour into, or none. */
export type HintRole = 'from' | 'to';

export function hintRoleFor(hint: Move | null, index: number): HintRole | null {
  if (hint === null) {
    return null;
  }
  if (hint.from === index) {
    return 'from';
  }
  return hint.to === index ? 'to' : null;
}

/** What a screen reader adds to a hinted bottle's label: ", hint: pour from here" or "into here". */
export function hintLabelSuffix(role: HintRole | null): string {
  if (role === null) {
    return '';
  }
  return role === 'from' ? ', hint: pour from this bottle' : ', hint: pour into this bottle';
}
