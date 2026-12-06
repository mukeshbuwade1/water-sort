import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import {
  type ChestSettings,
  getLevelChest,
  getNextLevelChest,
  type LevelChest,
  type NextLevelChest,
  type NextLevelChestInput,
} from '@/rewards/level-chest';
import { MAX_LEVEL } from '@/utils/level';

/** AC-14: level chests (Table C). */

const SETTINGS: ChestSettings = DEFAULT_REMOTE_SETTINGS;

const LEVEL: LevelChest = { kind: 'level', coins: 50, refillsHearts: false };
const BIG: LevelChest = { kind: 'big', coins: 200, refillsHearts: true };

function chestFor(level: number, isFirstCompletion: boolean, chestLevel: number) {
  return getLevelChest({ level, isFirstCompletion, chestLevel, settings: SETTINGS });
}

/** Table C: level, isFirstCompletion, chestLevel, result. */
const TABLE_C: [number, boolean, number, LevelChest | null][] = [
  [10, true, 0, LEVEL],
  [20, true, 10, LEVEL],
  [50, true, 40, BIG],
  [100, true, 90, BIG],
  [9990, true, 9980, LEVEL],
  [10, false, 0, null],
  [10, true, 10, null],
  [10, true, 30, null],
  [11, true, 0, null],
  [0, true, 0, null],
  [-10, true, 0, null],
  [10.5, true, 0, null],
  [10000, true, 0, null],
  [NaN, true, 0, null],
];

describe('getLevelChest (Table C)', () => {
  it.each(TABLE_C)(
    'level %p, first completion %p, chest level %p gives %p',
    (level, isFirstCompletion, chestLevel, expected) => {
      expect(chestFor(level, isFirstCompletion, chestLevel)).toEqual(expected);
    },
  );

  it('follows non-default intervals: every 7 levels, a big chest every 21', () => {
    const settings: ChestSettings = {
      levelChestEveryLevels: 7,
      levelChestCoins: 30,
      bigChestEveryLevels: 21,
      bigChestCoins: 90,
    };
    const chest = (level: number) =>
      getLevelChest({ level, isFirstCompletion: true, chestLevel: 0, settings });
    expect(chest(14)).toEqual({ kind: 'level', coins: 30, refillsHearts: false });
    expect(chest(21)).toEqual({ kind: 'big', coins: 90, refillsHearts: true });
    expect(chest(42)).toEqual({ kind: 'big', coins: 90, refillsHearts: true });
    expect(chest(15)).toBeNull();
  });

  it('pays only the big chest on a multiple of both', () => {
    expect(chestFor(50, true, 0)).toEqual(BIG);
    expect(chestFor(150, true, 140)).toEqual(BIG);
  });

  it('handles the highest level, which pays only when it is a chest level', () => {
    expect(chestFor(9999, true, 0)).toBeNull();
    const everyLevel = { ...SETTINGS, levelChestEveryLevels: 1 };
    expect(
      getLevelChest({ level: 9999, isFirstCompletion: true, chestLevel: 0, settings: everyLevel }),
    ).toEqual(LEVEL);
  });
});

/** Settings with the given intervals (and the default amounts). */
function every(levelChestEveryLevels: number, bigChestEveryLevels: number): ChestSettings {
  return { ...SETTINGS, levelChestEveryLevels, bigChestEveryLevels };
}

/** The input for a player on `currentLevel` with `chestLevel` paid. */
function at(
  currentLevel: number,
  chestLevel: number,
  settings: ChestSettings = SETTINGS,
  isCurrentLevelCompleted = false,
): NextLevelChestInput {
  return { currentLevel, isCurrentLevelCompleted, chestLevel, settings };
}

/** Table N: row, input (currentLevel, chestLevel, settings, current completed), result. */
const TABLE_N: [string, NextLevelChestInput, NextLevelChest | null][] = [
  ['N1', at(1, 0), { level: 10, kind: 'level', levelsLeft: 10 }],
  ['N2', at(8, 0), { level: 10, kind: 'level', levelsLeft: 3 }],
  ['N3', at(10, 0), { level: 10, kind: 'level', levelsLeft: 1 }],
  ['N4', at(11, 10), { level: 20, kind: 'level', levelsLeft: 10 }],
  ['N5', at(41, 40), { level: 50, kind: 'big', levelsLeft: 10 }],
  ['N6', at(50, 40), { level: 50, kind: 'big', levelsLeft: 1 }],
  ['N7', at(100, 90), { level: 100, kind: 'big', levelsLeft: 1 }],
  ['N8', at(36, 0), { level: 40, kind: 'level', levelsLeft: 5 }],
  ['N9', at(30, 30), { level: 40, kind: 'level', levelsLeft: 11 }],
  ['N10', at(12, 30), { level: 40, kind: 'level', levelsLeft: 29 }],
  ['N11', at(15, 14, every(7, 21)), { level: 21, kind: 'big', levelsLeft: 7 }],
  ['N12', at(9991, 9990), null],
  ['N13', at(9999, 9990, SETTINGS, true), null],
  ['N14', at(9999, 9990, every(1, 50)), { level: 9999, kind: 'level', levelsLeft: 1 }],
  ['N15 (level 0)', at(0, 0), null],
  ['N15 (level 1.5)', at(1.5, 0), null],
  ['N15 (level NaN)', at(NaN, 0), null],
  ['N15 (level 10000)', at(10000, 0), null],
];

describe('getNextLevelChest (Table N)', () => {
  it.each(TABLE_N)('%s', (_row, input, expected) => {
    expect(getNextLevelChest(input)).toEqual(expected);
  });

  it('ignores an interval that is not a whole number of at least 1', () => {
    const input = { currentLevel: 1, isCurrentLevelCompleted: false, chestLevel: 0 };
    expect(getNextLevelChest({ ...input, settings: every(0, 50) })).toEqual({
      level: 50,
      kind: 'big',
      levelsLeft: 50,
    });
    expect(getNextLevelChest({ ...input, settings: every(10, 2.5) })).toEqual({
      level: 10,
      kind: 'level',
      levelsLeft: 10,
    });
    expect(getNextLevelChest({ ...input, settings: every(-10, NaN) })).toBeNull();
  });
});

/**
 * The first chest level from the search start, found by asking `getLevelChest` about every level:
 * what `getNextLevelChest` must agree with.
 */
function bruteForceNext(
  currentLevel: number,
  isCurrentLevelCompleted: boolean,
  chestLevel: number,
  settings: ChestSettings,
): NextLevelChest | null {
  const firstPlayable = isCurrentLevelCompleted ? currentLevel + 1 : currentLevel;
  for (let level = Math.max(firstPlayable, chestLevel + 1); level <= MAX_LEVEL; level += 1) {
    const chest = getLevelChest({ level, isFirstCompletion: true, chestLevel, settings });
    if (chest !== null) {
      return { level, kind: chest.kind, levelsLeft: level - firstPlayable + 1 };
    }
  }
  return null;
}

const CONSISTENCY_SETTINGS: [string, ChestSettings][] = [
  ['default', SETTINGS],
  ['every 7, big every 21', every(7, 21)],
  ['every 1, big every 9999', every(1, 9999)],
  ['every 1000, big every 9999', every(1000, 9999)],
];

describe('getNextLevelChest matches a brute-force scan with getLevelChest', () => {
  it.each(CONSISTENCY_SETTINGS)('with %s settings, levels 1 to 300', (_name, settings) => {
    for (let currentLevel = 1; currentLevel <= 300; currentLevel += 1) {
      for (const chestLevel of [0, currentLevel - 1, currentLevel + 15]) {
        for (const isCurrentLevelCompleted of [false, true]) {
          const input = { currentLevel, isCurrentLevelCompleted, chestLevel, settings };
          expect(getNextLevelChest(input)).toEqual(
            bruteForceNext(currentLevel, isCurrentLevelCompleted, chestLevel, settings),
          );
        }
      }
    }
  });
});
