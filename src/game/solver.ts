import { BOTTLE_CAPACITY, SOLVER_NODE_BUDGET } from './constants';
import { canPour, isSolved, pour, topRun } from './rules';
import type { Bottle, Bottles, Move } from './types';

/** Joins bottle codes into a key. Bottle codes never contain it, so keys are unambiguous. */
const BOTTLE_SEPARATOR = '|';

/** A board with each bottle's code in board order, and the same codes sorted. */
type State = { bottles: Bottles; codes: string[]; sorted: string[] };

/** A state reached by one pour, with its canonical key. */
type Child = State & { key: string };

/** A state on the search stack, its candidate moves and the index of the next one to try. */
type Frame = State & { moves: Move[]; next: number };

/** One bottle as a string. Ids are joined by `,`, so `[1, 1]` and `[11]` never collide. */
function encodeBottle(bottle: Bottle): string {
  return bottle.join(',');
}

/**
 * A canonical key for a board. Two boards share a key exactly when one is a reordering of the
 * other's bottles; the order of units inside a bottle matters.
 */
export function stateKey(bottles: Bottles): string {
  return bottles.map(encodeBottle).sort().join(BOTTLE_SEPARATOR);
}

function isOneColour(bottle: Bottle): boolean {
  return topRun(bottle)?.count === bottle.length;
}

/**
 * Adds the pours from `from` onto non-empty bottles. The indexes come from `bottles` itself, so
 * this is `canPour` without its index checks, written out because it runs for every pair of
 * bottles in every expanded state. `pour` still validates each move before it is applied.
 */
function addPoursOnto(bottles: Bottles, from: number, capacity: number, moves: Move[]): void {
  const source = bottles[from];
  const colour = source[source.length - 1];
  bottles.forEach((target, to) => {
    const size = target.length;
    if (to !== from && size > 0 && size < capacity && target[size - 1] === colour) {
      moves.push({ from, to });
    }
  });
}

/**
 * The moves worth trying from a state: pours onto non-empty bottles first, then pours into an
 * empty bottle. Two prunings are used, and neither changes whether a solution exists:
 * - only the lowest-index empty bottle is a target, because every empty bottle gives the same
 *   state under `stateKey`;
 * - a one-colour bottle (complete ones included) is never poured into an empty bottle, because
 *   that only moves it and leaves the same state under `stateKey`.
 */
function candidateMoves(bottles: Bottles, capacity: number): Move[] {
  const firstEmpty = bottles.findIndex((bottle) => bottle.length === 0);
  const onto: Move[] = [];
  const intoEmpty: Move[] = [];
  bottles.forEach((source, from) => {
    if (source.length === 0) {
      return;
    }
    addPoursOnto(bottles, from, capacity, onto);
    if (firstEmpty !== -1 && !isOneColour(source) && canPour(bottles, from, firstEmpty, capacity)) {
      intoEmpty.push({ from, to: firstEmpty });
    }
  });
  return onto.concat(intoEmpty);
}

function makeFrame({ bottles, codes, sorted }: State, capacity: number): Frame {
  return { bottles, codes, sorted, moves: candidateMoves(bottles, capacity), next: 0 };
}

/**
 * Applies a move to a frame's state, or returns null if `pour` rejects it. Only the two changed
 * bottles are re-encoded. Their new codes replace the old ones in a copy of the parent's sorted
 * codes; that copy is nearly sorted, so re-sorting it is cheaper than sorting from scratch.
 */
function applyMove(frame: Frame, move: Move, capacity: number): Child | null {
  const result = pour(frame.bottles, move.from, move.to, capacity);
  if (result === null) {
    return null;
  }
  const fromCode = encodeBottle(result.bottles[move.from]);
  const toCode = encodeBottle(result.bottles[move.to]);
  const codes = frame.codes.slice();
  codes[move.from] = fromCode;
  codes[move.to] = toCode;
  const sorted = frame.sorted.slice();
  sorted[sorted.indexOf(frame.codes[move.from])] = fromCode;
  sorted[sorted.indexOf(frame.codes[move.to])] = toCode;
  sorted.sort();
  return { bottles: result.bottles, codes, sorted, key: sorted.join(BOTTLE_SEPARATOR) };
}

/**
 * Iterative depth-first search with an explicit stack. Returns as soon as a child is solved.
 * `path` always holds the moves that lead to the top frame.
 */
function search(start: Bottles, nodeBudget: number, capacity: number): Move[] | null {
  const codes = start.map(encodeBottle);
  const sorted = codes.slice().sort();
  const visited = new Set<string>([sorted.join(BOTTLE_SEPARATOR)]);
  const stack: Frame[] = [makeFrame({ bottles: start, codes, sorted }, capacity)];
  const path: Move[] = [];
  let expanded = 1;
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.next >= frame.moves.length) {
      stack.pop();
      path.pop();
      continue;
    }
    const move = frame.moves[frame.next];
    frame.next += 1;
    const child = applyMove(frame, move, capacity);
    if (child === null || visited.has(child.key)) {
      continue;
    }
    visited.add(child.key);
    path.push(move);
    if (isSolved(child.bottles, capacity)) {
      return path;
    }
    if (expanded >= nodeBudget) {
      return null;
    }
    expanded += 1;
    stack.push(makeFrame(child, capacity));
  }
  return null;
}

/**
 * Finds a sequence of pours that solves the board, or returns null when there is none or when the
 * search would expand more than `nodeBudget` states (the start state counts). The result is a
 * valid solution but not necessarily the shortest. Deterministic: no randomness and no clock.
 *
 * @throws RangeError when `nodeBudget` is not a positive safe integer.
 */
export function solve(
  bottles: Bottles,
  options: { nodeBudget?: number; capacity?: number } = {},
): Move[] | null {
  const nodeBudget = options.nodeBudget ?? SOLVER_NODE_BUDGET;
  const capacity = options.capacity ?? BOTTLE_CAPACITY;
  if (!Number.isSafeInteger(nodeBudget) || nodeBudget < 1) {
    throw new RangeError(`nodeBudget must be a positive safe integer, got ${String(nodeBudget)}`);
  }
  if (isSolved(bottles, capacity)) {
    return [];
  }
  return search(bottles, nodeBudget, capacity);
}
