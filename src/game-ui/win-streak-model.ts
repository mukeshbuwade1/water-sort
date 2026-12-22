/**
 * The win streak and the streak saver as the game shows them: when a win counts, what a failed
 * attempt does to the streak, the FAILED! saver row, and every player-facing streak string (Tables
 * W, F, B and L). Pure: no React, React Native, player store, remote settings store or analytics,
 * so every rule and string is unit-tested. It never imports `@/game-ui/level-outcome` (which reads
 * remote settings); that module imports the announcement suffixes from here instead.
 */
import { getStreakSaverOffer, type StreakSaverSettings } from '@/rewards/streak-saver';
import { formatCoins, groupThousands, toWholeCount } from '@/utils/format';

/** A streak bonus a win paid: the streak it reached and the bonus coins (the configured amount). */
export type StreakBonus = Readonly<{ winStreak: number; coins: number }>;

/** A pending or used saver offer: the streak it keeps and its price. */
export type StreakOffer = Readonly<{ streak: number; costCoins: number }>;

/** `offered`: waiting for the player; `kept`: paid, the streak stays. */
export type StreakSaverStatus = 'offered' | 'kept';

/** The saver on FAILED! for one failed attempt. */
export type StreakSaverState = StreakOffer & Readonly<{ status: StreakSaverStatus }>;

/** What a failed attempt does to the streak: nothing, a reset, or a saver offer. */
export type StreakFailurePlan =
  | Readonly<{ kind: 'none' }>
  | Readonly<{ kind: 'lose'; streak: number }>
  | Readonly<{ kind: 'offer'; streak: number; costCoins: number }>;

/** The saver row's button: Keep streak when the player can pay, otherwise Get coins. */
export type StreakSaverButton = Readonly<{
  kind: 'keep' | 'getCoins';
  /** The kit Button's variant: the main action to keep the streak, the quiet one for the Shop. */
  variant: 'primary' | 'secondary';
  icon: 'flame' | 'shop';
  label: string;
  accessibilityLabel: string;
}>;

/** Everything the FAILED! saver row shows (Table B). */
export type StreakSaverView = Readonly<{
  promptText: string;
  promptLabel: string;
  priceText: string;
  /** Null once the streak is kept. */
  button: StreakSaverButton | null;
  keptText: string;
  keptLabel: string;
}>;

export const STREAK_KEEP_LABEL = 'Keep streak';
export const STREAK_GET_COINS_LABEL = 'Get coins';
export const STREAK_KEPT_TEXT = 'Streak kept!';

/** `count` and `unit`, with an `s` unless the count is exactly 1. */
function unitWord(count: number, unit: string): string {
  return toWholeCount(count) === 1 ? unit : `${unit}s`;
}

/** `5 wins`, `1 win`, `12,345 wins`. */
function winsWords(streak: number): string {
  return `${groupThousands(streak)} ${unitWord(streak, 'win')}`;
}

/** `60 coins`, `1 coin`. */
function coinsWords(coins: number): string {
  return `${groupThousands(coins)} ${unitWord(coins, 'coin')}`;
}

/**
 * A win counts towards the streak only on a first completion that the store accepted (Table W). A
 * replay never changes the streak.
 */
export function shouldCountStreakWin(input: { isReplay: boolean; isAccepted: boolean }): boolean {
  return !input.isReplay && input.isAccepted;
}

/** True only for a whole-number streak of at least 1: the counter and chip are hidden otherwise. */
export function isStreakShown(winStreak: number): boolean {
  return Number.isInteger(winStreak) && winStreak >= 1;
}

/**
 * What a failed attempt does to the streak (Table F): nothing on a replay or with no streak, a
 * saver offer when the streak is long enough for one, and a reset otherwise. Whether the player
 * can afford the saver is not part of the plan; the row works that out from the live balance.
 */
export function planStreakFailure(input: {
  isReplay: boolean;
  winStreak: number;
  coins: number;
  settings: StreakSaverSettings;
}): StreakFailurePlan {
  const { isReplay, winStreak, coins, settings } = input;
  if (isReplay || !isStreakShown(winStreak)) {
    return { kind: 'none' };
  }
  const offer = getStreakSaverOffer(winStreak, coins, settings);
  return offer.isOffered
    ? { kind: 'offer', streak: winStreak, costCoins: offer.costCoins }
    : { kind: 'lose', streak: winStreak };
}

/** The saver row's button for an offered saver, from the live balance. */
function saverButton(costCoins: number, coins: number): StreakSaverButton {
  if (coins >= costCoins) {
    return {
      kind: 'keep',
      variant: 'primary',
      icon: 'flame',
      label: STREAK_KEEP_LABEL,
      accessibilityLabel: `Keep streak for ${coinsWords(costCoins)}`,
    };
  }
  return {
    kind: 'getCoins',
    variant: 'secondary',
    icon: 'shop',
    label: STREAK_GET_COINS_LABEL,
    accessibilityLabel: `Get coins in the Shop. Keeping your streak costs ${coinsWords(costCoins)}.`,
  };
}

/** The FAILED! saver row (Table B): the prompt, the price, the button and the kept line. */
export function streakSaverView(input: {
  streak: number;
  costCoins: number;
  status: StreakSaverStatus;
  coins: number;
}): StreakSaverView {
  const { streak, costCoins, status, coins } = input;
  return {
    promptText: `Keep your ${groupThousands(streak)} win streak?`,
    promptLabel: `Keep your ${groupThousands(streak)} win streak for ${coinsWords(costCoins)}?`,
    priceText: formatCoins(costCoins),
    button: status === 'offered' ? saverButton(costCoins, coins) : null,
    keptText: STREAK_KEPT_TEXT,
    keptLabel: `Win streak kept: ${winsWords(streak)}`,
  };
}

/** The Home counter's and the level header chip's value: `5`, `9,999`, `12K`. */
export function streakValueText(winStreak: number): string {
  return formatCoins(winStreak);
}

/** The Home counter's and the level header chip's label: `Win streak: 5 wins`. */
export function streakCounterLabel(winStreak: number): string {
  return `Win streak: ${winsWords(winStreak)}`;
}

/** COMPLETED!'s streak line: `WIN STREAK x5! +50`. */
export function streakBonusText(bonus: StreakBonus): string {
  return `Win streak x${groupThousands(bonus.winStreak)}! +${groupThousands(bonus.coins)}`;
}

/** The streak line's label: `Win streak 5: 50 bonus coins`. */
export function streakBonusLabel(bonus: StreakBonus): string {
  return `Win streak ${groupThousands(bonus.winStreak)}: ${groupThousands(bonus.coins)} bonus ${unitWord(bonus.coins, 'coin')}`;
}

/** Announced after a successful KEEP STREAK: `Win streak kept: 5 wins. 60 coins spent.` */
export function streakKeptAnnouncement(offer: StreakOffer): string {
  return `Win streak kept: ${winsWords(offer.streak)}. ${coinsWords(offer.costCoins)} spent.`;
}

/** Appended to the COMPLETED! announcement: ` Win streak 5: 50 bonus coins.` */
export function completedStreakSuffix(bonus: StreakBonus): string {
  return ` ${streakBonusLabel(bonus)}.`;
}

/** Appended to the FAILED! announcement while the saver is offered: ` Keep your 5 win streak for 60 coins?` */
export function failedStreakOfferSuffix(offer: StreakOffer): string {
  return ` Keep your ${groupThousands(offer.streak)} win streak for ${coinsWords(offer.costCoins)}?`;
}
