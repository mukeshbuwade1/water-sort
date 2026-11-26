import { generateLevel } from '../generator';
import {
  canPour,
  countCompletedBottles,
  hasAnyMove,
  isBottleComplete,
  isSolved,
  isStuck,
  pour,
  topRun,
} from '../rules';
import type { Bottles } from '../types';

/** A frozen copy of a board: mutating it, or any bottle in it, throws in strict mode. */
function deepFreeze(bottles: readonly (readonly number[])[]): Bottles {
  return Object.freeze(bottles.map((bottle) => Object.freeze(bottle.slice())));
}

function copyOf(bottles: Bottles): number[][] {
  return bottles.map((bottle) => bottle.slice());
}

type PourCase = {
  name: string;
  bottles: number[][];
  from: number;
  to: number;
  expected: { bottles: number[][]; moved: number } | null;
};

/** Table R. `expected` is the `pour` result; null means `canPour` is false. */
const TABLE_R: PourCase[] = [
  {
    name: 'R1',
    bottles: [[0, 1, 1], []],
    from: 0,
    to: 1,
    expected: { bottles: [[0], [1, 1]], moved: 2 },
  },
  {
    name: 'R2 (only 2 fit)',
    bottles: [
      [0, 1, 1, 1],
      [2, 1],
    ],
    from: 0,
    to: 1,
    expected: {
      bottles: [
        [0, 1],
        [2, 1, 1, 1],
      ],
      moved: 2,
    },
  },
  {
    name: 'R3',
    bottles: [
      [1, 1],
      [0, 1, 1],
    ],
    from: 0,
    to: 1,
    expected: { bottles: [[1], [0, 1, 1, 1]], moved: 1 },
  },
  {
    name: 'R4 (the run is only the top unit)',
    bottles: [[0, 1, 0, 1], []],
    from: 0,
    to: 1,
    expected: { bottles: [[0, 1, 0], [1]], moved: 1 },
  },
  {
    name: 'R5 (a complete bottle may be poured)',
    bottles: [[2, 2, 2, 2], []],
    from: 0,
    to: 1,
    expected: { bottles: [[], [2, 2, 2, 2]], moved: 4 },
  },
  {
    name: 'R6 (tops differ)',
    bottles: [
      [0, 1],
      [0, 2],
    ],
    from: 0,
    to: 1,
    expected: null,
  },
  { name: 'R7 (same bottle)', bottles: [[0, 1], []], from: 0, to: 0, expected: null },
  { name: 'R8 (empty source)', bottles: [[], [0]], from: 0, to: 1, expected: null },
  {
    name: 'R9 (target full, even though the top matches)',
    bottles: [[1], [0, 1, 1, 1]],
    from: 0,
    to: 1,
    expected: null,
  },
  { name: 'R10 (from -1)', bottles: [[0], []], from: -1, to: 1, expected: null },
  { name: 'R10 (to 2, out of range)', bottles: [[0], []], from: 0, to: 2, expected: null },
  { name: 'R10 (from 0.5)', bottles: [[0], []], from: 0.5, to: 1, expected: null },
  { name: 'R10 (from NaN)', bottles: [[0], []], from: NaN, to: 1, expected: null },
  { name: 'R10 (to -1)', bottles: [[0], []], from: 1, to: -1, expected: null },
];

describe('Table R: canPour and pour', () => {
  it.each(TABLE_R)('$name', ({ bottles, from, to, expected }) => {
    expect(canPour(bottles, from, to)).toBe(expected !== null);
    expect(pour(bottles, from, to)).toEqual(expected);
  });

  it('respects a custom capacity', () => {
    expect(canPour([[0, 0], [0]], 0, 1, 2)).toBe(true);
    expect(pour([[0, 0], [0]], 0, 1, 2)).toEqual({ bottles: [[0], [0, 0]], moved: 1 });
    expect(canPour([[0], [0, 0]], 0, 1, 2)).toBe(false);
  });
});

describe('topRun', () => {
  it('is null for an empty bottle', () => {
    expect(topRun([])).toBeNull();
  });

  it('counts the units of the top colour stacked together', () => {
    expect(topRun([0, 1, 1])).toEqual({ colour: 1, count: 2 });
    expect(topRun([3, 3, 3, 3])).toEqual({ colour: 3, count: 4 });
    expect(topRun([1, 0])).toEqual({ colour: 0, count: 1 });
  });
});

type CompletionCase = [number[][], boolean, number];

const TABLE_S: CompletionCase[] = [
  [[[0, 0, 0, 0], [], [1, 1, 1, 1]], true, 2],
  [[], true, 0],
  [[[], []], true, 0],
  [[[0, 0, 0], [0]], false, 0],
  [
    [
      [0, 0, 0, 1],
      [1, 1, 1, 0],
    ],
    false,
    0,
  ],
  [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 2],
      [2, 2, 2, 1],
    ],
    false,
    1,
  ],
];

describe('Table S: completion', () => {
  it.each(TABLE_S)('%j: isSolved %s, %s complete', (bottles, solved, completed) => {
    expect(isSolved(bottles)).toBe(solved);
    expect(countCompletedBottles(bottles)).toBe(completed);
  });

  it('isBottleComplete needs exactly capacity units, all one colour', () => {
    expect(isBottleComplete([0, 0, 0, 0])).toBe(true);
    expect(isBottleComplete([0, 0, 0])).toBe(false);
    expect(isBottleComplete([])).toBe(false);
    expect(isBottleComplete([0, 0, 1, 0])).toBe(false);
    expect(isBottleComplete([5, 5, 5], 3)).toBe(true);
  });
});

type MovesCase = [string, Bottles, boolean, boolean];

const TABLE_M: MovesCase[] = [
  [
    'two full mixed bottles',
    [
      [0, 1, 0, 1],
      [1, 0, 1, 0],
    ],
    false,
    true,
  ],
  ['a unit beside a full bottle', [[0], [1, 1, 1, 1]], false, true],
  [
    'full bottles beside a mismatched top',
    [
      [0, 0, 0, 1],
      [1, 1, 1, 0],
      [2, 2, 2],
    ],
    false,
    true,
  ],
  [
    'matching tops',
    [
      [0, 1],
      [2, 1],
    ],
    true,
    false,
  ],
  ['complete into empty (solved)', [[0, 0, 0, 0], [1, 1, 1, 1], []], true, false],
  [
    'solved, no empty bottle',
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
    ],
    false,
    false,
  ],
  ['unsolvable but movable', [[1, 2, 0, 1], [0, 2, 0, 1], [1, 2, 2, 0], []], true, false],
  ['generateLevel(1)', generateLevel(1).bottles, true, false],
];

describe('Table M: moves left', () => {
  it.each(TABLE_M)('%s', (_name, bottles, anyMove, stuck) => {
    expect(hasAnyMove(bottles)).toBe(anyMove);
    expect(isStuck(bottles)).toBe(stuck);
  });
});

describe('immutability', () => {
  const board = [[0, 1, 1], [2, 1], [], [3, 3, 3, 3]];

  it('no rule function throws on, or changes, deep-frozen input', () => {
    const frozen = deepFreeze(board);
    const before = copyOf(frozen);
    expect(() => {
      topRun(frozen[0]);
      isBottleComplete(frozen[3]);
      canPour(frozen, 0, 1);
      pour(frozen, 0, 1);
      pour(frozen, 0, 2);
      pour(frozen, 3, 2);
      countCompletedBottles(frozen);
      isSolved(frozen);
      hasAnyMove(frozen);
      isStuck(frozen);
    }).not.toThrow();
    expect(frozen).toEqual(before);
  });

  it('pour returns a new outer array and reuses every unchanged bottle', () => {
    const frozen = deepFreeze(board);
    const result = pour(frozen, 0, 1);
    expect(result).not.toBeNull();
    const next = result?.bottles ?? [];
    expect(next).not.toBe(frozen);
    expect(next[0]).not.toBe(frozen[0]);
    expect(next[1]).not.toBe(frozen[1]);
    expect(next[2]).toBe(frozen[2]);
    expect(next[3]).toBe(frozen[3]);
  });
});
