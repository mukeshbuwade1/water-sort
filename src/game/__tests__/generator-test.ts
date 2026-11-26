import { generateLevel } from '../generator';
import { isBottleComplete, isSolved, pour } from '../rules';
import * as solverModule from '../solver';
import { getLevelConfig } from '../tiers';
import type { Bottles, Level, Move } from '../types';

/** Generating and solving 300 levels takes well under a second here; the limit leaves headroom. */
const BULK_TIMEOUT_MS = 60_000;

/** Replays moves with `pour`; an invalid move gives null. */
function replay(bottles: Bottles, moves: readonly Move[]): Bottles | null {
  let state: Bottles | null = bottles;
  for (const move of moves) {
    state = state === null ? null : (pour(state, move.from, move.to)?.bottles ?? null);
  }
  return state;
}

function hasConfig(level: Level, n: number): boolean {
  const expected = getLevelConfig(n);
  return (
    level.tier === expected.tier &&
    level.isBonus === expected.isBonus &&
    level.colours === expected.colours &&
    level.timeLimitSeconds === expected.timeLimitSeconds
  );
}

/** The first `colours` bottles hold 4 units each and the rest are empty, two of them. */
function isDealtFull(level: Level): boolean {
  const full = level.bottles.slice(0, level.colours);
  const empty = level.bottles.slice(level.colours);
  return (
    empty.length === 2 &&
    full.every((bottle) => bottle.length === 4) &&
    empty.every((bottle) => bottle.length === 0)
  );
}

/** Every id from 0 to `colours - 1` appears exactly 4 times, and no other id appears. */
function hasEachColourFourTimes(level: Level): boolean {
  const counts = new Map<number, number>();
  for (const id of level.bottles.flat()) {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const ids = Array.from({ length: level.colours }, (_, id) => id);
  return counts.size === level.colours && ids.every((id) => counts.get(id) === 4);
}

function replaysToSolved(level: Level): boolean {
  const solution = solverModule.solve(level.bottles);
  const end = solution === null ? null : replay(level.bottles, solution);
  return end !== null && isSolved(end);
}

/** Every AC-16 property a generated level must have, as a list of failures (empty when valid). */
function levelProblems(level: Level, n: number): string[] {
  const checks: [string, boolean][] = [
    ['level and capacity', level.level === n && level.capacity === 4],
    ['config', hasConfig(level, n)],
    ['bottle count', level.bottles.length === level.colours + 2],
    ['fill', isDealtFull(level)],
    ['colour counts', hasEachColourFourTimes(level)],
    ['no complete bottle', !level.bottles.some((bottle) => isBottleComplete(bottle))],
    ['solution replays', replaysToSolved(level)],
  ];
  return checks.filter(([, passed]) => !passed).map(([name]) => name);
}

describe('golden layouts', () => {
  it('level 1', () => {
    expect(generateLevel(1).bottles).toEqual([[1, 0, 0, 2], [1, 1, 2, 1], [2, 0, 2, 0], [], []]);
  });

  it('level 16', () => {
    expect(generateLevel(16).bottles).toEqual([
      [1, 0, 5, 1],
      [3, 0, 5, 4],
      [0, 3, 4, 2],
      [0, 4, 1, 2],
      [2, 2, 1, 3],
      [5, 3, 4, 5],
      [],
      [],
    ]);
  });

  it('level 51', () => {
    expect(generateLevel(51).bottles).toEqual([
      [8, 6, 7, 5],
      [4, 1, 1, 2],
      [7, 1, 7, 1],
      [0, 6, 2, 0],
      [6, 4, 2, 5],
      [2, 5, 8, 0],
      [8, 3, 0, 3],
      [4, 4, 5, 6],
      [7, 3, 8, 3],
      [],
      [],
    ]);
  });

  it('level 101', () => {
    expect(generateLevel(101).bottles).toEqual([
      [3, 9, 8, 6],
      [1, 10, 4, 7],
      [7, 2, 2, 5],
      [1, 3, 9, 7],
      [10, 0, 8, 6],
      [0, 2, 5, 9],
      [5, 0, 3, 1],
      [2, 0, 4, 1],
      [3, 8, 6, 7],
      [4, 5, 10, 10],
      [6, 4, 9, 8],
      [],
      [],
    ]);
  });

  it('returns the level in the documented key order', () => {
    expect(Object.keys(generateLevel(1))).toEqual([
      'level',
      'tier',
      'isBonus',
      'colours',
      'capacity',
      'bottles',
      'timeLimitSeconds',
    ]);
  });
});

describe('levels 1 to 300', () => {
  it(
    'are well formed, playable and solvable',
    () => {
      const failures: string[] = [];
      for (let n = 1; n <= 300; n += 1) {
        const problems = levelProblems(generateLevel(n), n);
        if (problems.length > 0) {
          failures.push(`${String(n)}: ${problems.join(', ')}`);
        }
      }
      expect(failures).toEqual([]);
    },
    BULK_TIMEOUT_MS,
  );
});

describe('determinism', () => {
  it.each([1, 10, 16, 50, 51, 100, 101, 500, 1000])('level %i is the same on every call', (n) => {
    expect(generateLevel(n)).toEqual(generateLevel(n));
  });

  it('gives different layouts to levels 1 and 2', () => {
    expect(generateLevel(1).bottles).not.toEqual(generateLevel(2).bottles);
  });
});

describe('errors', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([0, -1, 1.5, NaN, Infinity])('throws a RangeError for level %p', (level) => {
    expect(() => generateLevel(level)).toThrow(RangeError);
  });

  it('throws an Error naming the level when every attempt is rejected', () => {
    jest.spyOn(solverModule, 'solve').mockReturnValue(null);
    expect(() => generateLevel(7)).toThrow(/level 7\b/);
    expect(solverModule.solve).toHaveBeenCalled();
  });
});
