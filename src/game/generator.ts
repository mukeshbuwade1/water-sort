import {
  BOTTLE_CAPACITY,
  EMPTY_BOTTLE_COUNT,
  MAX_GENERATION_ATTEMPTS,
  SOLVER_NODE_BUDGET,
} from './constants';
import { levelSeed, mulberry32 } from './random';
import { isBottleComplete } from './rules';
import { solve } from './solver';
import { getLevelConfig } from './tiers';
import type { Bottle, Bottles, ColourId, Level } from './types';

/**
 * Deals `colours` full bottles from a seeded shuffle, then adds the empty bottles. Units start as
 * `BOTTLE_CAPACITY` copies of each colour id in ascending order, are shuffled with Fisher–Yates
 * from the last index down, and are cut in order into bottles.
 */
function dealBottles(colours: number, rng: () => number): Bottles {
  const units: ColourId[] = [];
  for (let colour = 0; colour < colours; colour += 1) {
    for (let copy = 0; copy < BOTTLE_CAPACITY; copy += 1) {
      units.push(colour);
    }
  }
  for (let i = units.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = units[i];
    units[i] = units[j];
    units[j] = swap;
  }
  const bottles: Bottle[] = [];
  for (let start = 0; start < units.length; start += BOTTLE_CAPACITY) {
    bottles.push(units.slice(start, start + BOTTLE_CAPACITY));
  }
  for (let empty = 0; empty < EMPTY_BOTTLE_COUNT; empty += 1) {
    bottles.push([]);
  }
  return bottles;
}

/** A layout is playable when no bottle starts complete and the solver proves it solvable. */
function isPlayable(bottles: Bottles): boolean {
  if (bottles.some((bottle) => isBottleComplete(bottle))) {
    return false;
  }
  return solve(bottles, { nodeBudget: SOLVER_NODE_BUDGET }) !== null;
}

/**
 * Generates level `level`: the same, provably solvable layout for every player.
 *
 * Layouts are a contract shared by every player. Changing `mulberry32`, `levelSeed`, the dealing
 * order, the solver's search order or node budget, or the tier table can change which layout a
 * level number produces. The golden-layout test exists to catch that; update it only as a
 * deliberate decision.
 *
 * @throws RangeError when `level` is not a safe integer of at least 1.
 * @throws Error when no attempt yields a playable layout.
 */
export function generateLevel(level: number): Level {
  const { tier, isBonus, colours, timeLimitSeconds } = getLevelConfig(level);
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const bottles = dealBottles(colours, mulberry32(levelSeed(level, attempt)));
    if (isPlayable(bottles)) {
      return {
        level,
        tier,
        isBonus,
        colours,
        capacity: BOTTLE_CAPACITY,
        bottles,
        timeLimitSeconds,
      };
    }
  }
  throw new Error(
    `No solvable layout for level ${String(level)} after ${String(MAX_GENERATION_ATTEMPTS)} attempts`,
  );
}
