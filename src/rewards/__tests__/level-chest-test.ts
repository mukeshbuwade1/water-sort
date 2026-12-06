import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { type ChestSettings, getLevelChest, type LevelChest } from '@/rewards/level-chest';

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
