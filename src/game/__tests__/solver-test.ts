import { generateLevel } from '../generator';
import { isSolved, pour } from '../rules';
import { solve, stateKey } from '../solver';
import type { Bottles, Move } from '../types';

/** A frozen copy of a board: mutating it, or any bottle in it, throws in strict mode. */
function deepFreeze(bottles: readonly (readonly number[])[]): Bottles {
  return Object.freeze(bottles.map((bottle) => Object.freeze(bottle.slice())));
}

/** Replays moves with `pour`, failing the test on the first invalid one. */
function replay(bottles: Bottles, moves: readonly Move[]): Bottles {
  let state = bottles;
  moves.forEach((move, index) => {
    const result = pour(state, move.from, move.to);
    if (result === null) {
      throw new Error(
        `Move ${String(index)} (${String(move.from)} → ${String(move.to)}) is invalid`,
      );
    }
    state = result.bottles;
  });
  return state;
}

function expectSolution(bottles: Bottles, moves: Move[] | null): void {
  expect(moves).not.toBeNull();
  expect(isSolved(replay(bottles, moves ?? []))).toBe(true);
}

const UNSOLVABLE: Bottles = [[1, 2, 0, 1], [0, 2, 0, 1], [1, 2, 2, 0], []];

describe('stateKey', () => {
  it('ignores the order of bottles', () => {
    expect(stateKey([[0, 1], [2], []])).toBe(stateKey([[], [2], [0, 1]]));
  });

  it('keeps multi-digit ids apart from repeated ids', () => {
    expect(stateKey([[1, 1], []])).not.toBe(stateKey([[11], []]));
  });

  it('keeps the order of units inside a bottle', () => {
    expect(stateKey([[0, 1], []])).not.toBe(stateKey([[1, 0], []]));
  });

  it('keeps bottle boundaries', () => {
    expect(stateKey([[0], [1]])).not.toBe(stateKey([[0, 1], []]));
  });
});

describe('solve', () => {
  it('returns [] for a board that is already solved', () => {
    expect(solve([[0, 0, 0, 0], [], [1, 1, 1, 1]])).toEqual([]);
    expect(solve([])).toEqual([]);
  });

  it('solves level 1 with a solution that replays to solved', () => {
    const { bottles } = generateLevel(1);
    expectSolution(bottles, solve(bottles));
  });

  it('solves level 16 with a solution that replays to solved', () => {
    const { bottles } = generateLevel(16);
    expectSolution(bottles, solve(bottles));
  });

  it('solves a board with a custom capacity', () => {
    const bottles: Bottles = [[0, 1, 0], [1, 0, 1], []];
    const moves = solve(bottles, { capacity: 3 });
    expect(moves).not.toBeNull();
    let state = bottles;
    for (const move of moves ?? []) {
      state = pour(state, move.from, move.to, 3)?.bottles ?? [];
    }
    expect(isSolved(state, 3)).toBe(true);
  });

  it('returns null for an unsolvable board even when moves exist', () => {
    expect(solve(UNSOLVABLE, { nodeBudget: 1_000_000 })).toBeNull();
  });

  it('returns null for a board with no moves', () => {
    expect(
      solve([
        [0, 1, 0, 1],
        [1, 0, 1, 0],
      ]),
    ).toBeNull();
  });

  it('returns null when the node budget runs out', () => {
    expect(solve(generateLevel(1).bottles, { nodeBudget: 1 })).toBeNull();
  });

  it.each([0, -5, 2.5, NaN, Infinity])('throws a RangeError for nodeBudget %p', (nodeBudget) => {
    expect(() => solve(generateLevel(1).bottles, { nodeBudget })).toThrow(RangeError);
  });

  it('is deterministic', () => {
    const { bottles } = generateLevel(51);
    expect(solve(bottles)).toEqual(solve(bottles));
    expect(solve(UNSOLVABLE, { nodeBudget: 1_000_000 })).toEqual(
      solve(UNSOLVABLE, { nodeBudget: 1_000_000 }),
    );
  });

  it('neither throws on nor changes deep-frozen input', () => {
    const frozen = deepFreeze(generateLevel(16).bottles);
    const before = frozen.map((bottle) => bottle.slice());
    const options = Object.freeze({ nodeBudget: 5000 });
    let moves: Move[] | null = null;
    expect(() => {
      stateKey(frozen);
      moves = solve(frozen, options);
    }).not.toThrow();
    expect(frozen).toEqual(before);
    expectSolution(frozen, moves);
  });
});
