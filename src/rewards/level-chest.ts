import { type RemoteSettings } from '@/remote-settings/types';
import { MAX_LEVEL } from '@/utils/level';

/**
 * Level chests: a first completion of every `levelChestEveryLevels`th level pays a level chest, and
 * of every `bigChestEveryLevels`th level a big chest (more coins and full hearts) instead. Pure:
 * settings are passed in.
 */

/** A chest to pay. `refillsHearts` is true for the big chest only. */
export type LevelChest = Readonly<{ kind: 'level' | 'big'; coins: number; refillsHearts: boolean }>;

export type ChestSettings = Pick<
  RemoteSettings,
  'levelChestEveryLevels' | 'levelChestCoins' | 'bigChestEveryLevels' | 'bigChestCoins'
>;

export type LevelChestInput = Readonly<{
  /** The level just completed. */
  level: number;
  /** True when the level had never been completed before this completion. */
  isFirstCompletion: boolean;
  /** The highest level whose chest was already paid (`rewards.chestLevel`). */
  chestLevel: number;
  settings: ChestSettings;
}>;

function isMultipleOf(level: number, every: number): boolean {
  return Number.isInteger(every) && every >= 1 && level % every === 0;
}

/**
 * The chest a level completion pays, or null. Only the first completion of a level from 1 to
 * `MAX_LEVEL` above `chestLevel` can pay one, so a chest never pays twice. A level that is a
 * multiple of both intervals pays only the big chest.
 */
export function getLevelChest({
  level,
  isFirstCompletion,
  chestLevel,
  settings,
}: LevelChestInput): LevelChest | null {
  const isEligible =
    Number.isInteger(level) &&
    level >= 1 &&
    level <= MAX_LEVEL &&
    isFirstCompletion &&
    level > chestLevel;
  if (!isEligible) {
    return null;
  }
  if (isMultipleOf(level, settings.bigChestEveryLevels)) {
    return { kind: 'big', coins: settings.bigChestCoins, refillsHearts: true };
  }
  if (isMultipleOf(level, settings.levelChestEveryLevels)) {
    return { kind: 'level', coins: settings.levelChestCoins, refillsHearts: false };
  }
  return null;
}

/** The next chest the player can earn: its level, its kind, and how many levels away it is. */
export type NextLevelChest = Readonly<{ level: number; kind: 'level' | 'big'; levelsLeft: number }>;

export type NextLevelChestInput = Readonly<{
  /** The highest unlocked level (the level PLAY opens). */
  currentLevel: number;
  /** True when `currentLevel` itself has been completed (only possible on the last level). */
  isCurrentLevelCompleted: boolean;
  /** The highest level whose chest was already paid (`rewards.chestLevel`). */
  chestLevel: number;
  settings: ChestSettings;
}>;

/** The smallest multiple of `every` from `start` on, or null when `every` is not a valid interval. */
function nextMultipleOf(start: number, every: number): number | null {
  if (!Number.isInteger(every) || every < 1) {
    return null;
  }
  return Math.ceil(start / every) * every;
}

/**
 * The next chest level the player has not completed yet and that is above `chestLevel`, or null
 * when none is left up to `MAX_LEVEL`. `levelsLeft` counts the level PLAY opens, so on level 8 the
 * level 10 chest is 3 levels away. It matches `getLevelChest`: a level that is a multiple of both
 * intervals is a big chest, and an invalid interval is ignored. Found arithmetically, in O(1).
 */
export function getNextLevelChest({
  currentLevel,
  isCurrentLevelCompleted,
  chestLevel,
  settings,
}: NextLevelChestInput): NextLevelChest | null {
  const isValidLevel =
    Number.isInteger(currentLevel) && currentLevel >= 1 && currentLevel <= MAX_LEVEL;
  if (!isValidLevel || Number.isNaN(chestLevel)) {
    return null;
  }
  const firstPlayable = isCurrentLevelCompleted ? currentLevel + 1 : currentLevel;
  const start = Math.max(firstPlayable, Math.floor(chestLevel) + 1);
  const candidates = [
    nextMultipleOf(start, settings.bigChestEveryLevels),
    nextMultipleOf(start, settings.levelChestEveryLevels),
  ].filter((level): level is number => level !== null && level <= MAX_LEVEL);
  if (candidates.length === 0) {
    return null;
  }
  const level = Math.min(...candidates);
  return {
    level,
    kind: isMultipleOf(level, settings.bigChestEveryLevels) ? 'big' : 'level',
    levelsLeft: level - firstPlayable + 1,
  };
}
