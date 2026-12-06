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
