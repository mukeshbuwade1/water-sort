/**
 * Pour rules and win/loss checks. Every `capacity` argument is optional and defaults to
 * `BOTTLE_CAPACITY`. The defaults use `??` rather than parameter defaults, and the hot paths avoid
 * `Number.*` and `Math.*`: the solver calls these functions for every candidate pour, and under
 * Jest (where the timing test runs) Babel compiles parameter defaults to `arguments` reads and the
 * sandbox makes global lookups slow. Together they made level generation over ten times slower.
 */
import { BOTTLE_CAPACITY } from './constants';
import type { Bottle, Bottles, ColourId, PourResult } from './types';

/** How many units of the top colour sit together at the top of a bottle (0 when empty). */
function topRunLength(bottle: Bottle): number {
  const top = bottle.length - 1;
  let count = 0;
  while (count <= top && bottle[top - count] === bottle[top]) {
    count += 1;
  }
  return count;
}

/**
 * Whether `index` is a whole number in [0, bottles.length). NaN and ±Infinity fail the range
 * checks, and `% 1` rejects fractions.
 */
function isBottleIndex(bottles: Bottles, index: number): boolean {
  return index >= 0 && index < bottles.length && index % 1 === 0;
}

/** The colour on top of a bottle and how many units of it are stacked together, or null when empty. */
export function topRun(bottle: Bottle): { colour: ColourId; count: number } | null {
  if (bottle.length === 0) {
    return null;
  }
  return { colour: bottle[bottle.length - 1], count: topRunLength(bottle) };
}

/**
 * Whether pouring from `from` into `to` is allowed: both are valid, different indexes, the source
 * has liquid, the target has room, and the target is empty or shows the same colour on top.
 * A bad index gives false, never an exception.
 */
export function canPour(bottles: Bottles, from: number, to: number, capacity?: number): boolean {
  if (!isBottleIndex(bottles, from) || !isBottleIndex(bottles, to) || from === to) {
    return false;
  }
  const source = bottles[from];
  const target = bottles[to];
  if (source.length === 0 || target.length >= (capacity ?? BOTTLE_CAPACITY)) {
    return false;
  }
  return target.length === 0 || target[target.length - 1] === source[source.length - 1];
}

/**
 * Pours the source's top run into the target, as much as fits. Returns null when `canPour` is
 * false. The input is never changed: the result is a new outer array in which only the two
 * changed bottles are new arrays.
 */
export function pour(
  bottles: Bottles,
  from: number,
  to: number,
  capacity?: number,
): PourResult | null {
  const limit = capacity ?? BOTTLE_CAPACITY;
  if (!canPour(bottles, from, to, limit)) {
    return null;
  }
  const source = bottles[from];
  const target = bottles[to];
  const colour = source[source.length - 1];
  const run = topRunLength(source);
  const room = limit - target.length;
  const moved = run < room ? run : room;
  const filled = target.slice();
  for (let unit = 0; unit < moved; unit += 1) {
    filled.push(colour);
  }
  const next = bottles.slice();
  next[from] = source.slice(0, source.length - moved);
  next[to] = filled;
  return { bottles: next, moved };
}

/** Whether a bottle holds exactly `capacity` units, all one colour. */
export function isBottleComplete(bottle: Bottle, capacity?: number): boolean {
  const limit = capacity ?? BOTTLE_CAPACITY;
  return bottle.length > 0 && bottle.length === limit && topRunLength(bottle) === limit;
}

export function countCompletedBottles(bottles: Bottles, capacity?: number): number {
  return bottles.filter((bottle) => isBottleComplete(bottle, capacity)).length;
}

/** The win condition: every bottle is empty or complete. */
export function isSolved(bottles: Bottles, capacity?: number): boolean {
  return bottles.every((bottle) => bottle.length === 0 || isBottleComplete(bottle, capacity));
}

/** Whether any ordered pair of bottles allows a pour. */
export function hasAnyMove(bottles: Bottles, capacity?: number): boolean {
  for (let from = 0; from < bottles.length; from += 1) {
    for (let to = 0; to < bottles.length; to += 1) {
      if (canPour(bottles, from, to, capacity)) {
        return true;
      }
    }
  }
  return false;
}

/** The "no moves left" loss condition: not solved, and no pour is possible. */
export function isStuck(bottles: Bottles, capacity?: number): boolean {
  return !isSolved(bottles, capacity) && !hasAnyMove(bottles, capacity);
}
