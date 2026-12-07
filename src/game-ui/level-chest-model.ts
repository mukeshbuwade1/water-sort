/**
 * Level chests as the game shows them: the COMPLETED! payout row and labels, the Home next-chest
 * hint, the `level_chest_opened` parameters and the COMPLETED! chest timeline (Tables L and T).
 * Pure: no React, React Native, player store, remote settings store or analytics, so every string
 * and rule is unit-tested. It never imports `@/game-ui/level-outcome`; that module imports the
 * announcement suffix from here instead.
 */
import {
  CHEST_OPEN_DELAY_MS,
  CHEST_REVEAL_AFTER_STREAK_MS,
  CHEST_REVEAL_DELAY_MS,
} from '@/game-ui/constants';
import { MAX_LIVES } from '@/player/lives';
import { type LevelChest, type NextLevelChest } from '@/rewards/level-chest';
import { groupThousands, toWholeCount } from '@/utils/format';

/** The Home pill under PLAY: the chest icon's kind, its text and its screen-reader label. */
export type NextChestHint = Readonly<{
  kind: NextLevelChest['kind'];
  text: string;
  accessibilityLabel: string;
}>;

/** `level_chest_opened`'s parameters. */
export type LevelChestEventParams = Readonly<{ level: number; coins: number; hearts: number }>;

/** When the COMPLETED! chest pops in and when it opens, in ms after the card appears (Table T). */
export type ChestTimeline = Readonly<{ revealAtMs: number; openAtMs: number }>;

/** The big chest's hearts line on COMPLETED!. */
export const FULL_HEARTS_TEXT = 'FULL HEARTS';

/** `count` and `unit`, with an `s` unless the count is exactly 1. */
function countWords(count: number, unit: string): string {
  const plural = toWholeCount(count) === 1 ? unit : `${unit}s`;
  return `${groupThousands(count)} ${plural}`;
}

/** The chest block's label: `Level chest: 50 coins`, `Big chest: 200 coins and full hearts`. */
export function levelChestLabel(chest: LevelChest): string {
  const coins = countWords(chest.coins, 'coin');
  return chest.kind === 'big' ? `Big chest: ${coins} and full hearts` : `Level chest: ${coins}`;
}

/** The payout row's coins: `+50`, `+10,000`. */
export function levelChestCoinsText(chest: LevelChest): string {
  return `+${groupThousands(chest.coins)}`;
}

/** The payout row's hearts: `FULL HEARTS` for a big chest, null for a level chest. */
export function levelChestHeartsText(chest: LevelChest): string | null {
  return chest.kind === 'big' ? FULL_HEARTS_TEXT : null;
}

/** Appended to the COMPLETED! announcement: ` Level chest: 50 coins.` */
export function completedChestSuffix(chest: LevelChest): string {
  return ` ${levelChestLabel(chest)}.`;
}

/** The Home hint: `Chest in 3 levels`, `Big chest in 1 level`; null when no chest is left. */
export function nextChestHint(next: NextLevelChest | null): NextChestHint | null {
  if (next === null) {
    return null;
  }
  const levels = countWords(next.levelsLeft, 'level');
  const text = next.kind === 'big' ? `Big chest in ${levels}` : `Chest in ${levels}`;
  return { kind: next.kind, text, accessibilityLabel: text };
}

/**
 * `level_chest_opened`'s parameters: the level, the chest's configured coins, and its nominal
 * hearts (`MAX_LIVES` for a chest that refills hearts, 0 otherwise).
 */
export function levelChestEventParams(level: number, chest: LevelChest): LevelChestEventParams {
  return { level, coins: chest.coins, hearts: chest.refillsHearts ? MAX_LIVES : 0 };
}

/**
 * When the chest pops in and opens (Table T): in the streak line's slot without a streak bonus,
 * and after the streak count has finished with one.
 */
export function chestTimeline(hasStreakBonus: boolean): ChestTimeline {
  const revealAtMs = hasStreakBonus ? CHEST_REVEAL_AFTER_STREAK_MS : CHEST_REVEAL_DELAY_MS;
  return { revealAtMs, openAtMs: revealAtMs + CHEST_OPEN_DELAY_MS };
}
