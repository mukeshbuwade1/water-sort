/**
 * How a level ends: stars, the coin reward, the NO MOVES LEFT options and the screen-reader text
 * for each result. Pure: no React or React Native, so every rule and string is unit-tested. Rewards
 * and prices come from remote settings, read at the time of use; the star thresholds come from the
 * economy module.
 */
import { THREE_STAR_MAX_HELPER_USES, TWO_STAR_MAX_HELPER_USES } from '@/constants/economy';
import { type Tier } from '@/game';
import {
  addBottleAccessibilityLabel,
  addBottleBadge,
  type HelperBadge,
  undoAccessibilityLabel,
  undoBadge,
} from '@/game-ui/helper-bar-model';
import { completedChestSuffix } from '@/game-ui/level-chest-model';
import { getUndoCost } from '@/game-ui/session';
import {
  completedStreakSuffix,
  failedStreakOfferSuffix,
  type StreakBonus,
  type StreakOffer,
} from '@/game-ui/win-streak-model';
import { type StarRating } from '@/player/types';
import { getRemoteSettings } from '@/remote-settings';
import { type LevelChest } from '@/rewards/level-chest';
import { groupThousands } from '@/utils/format';
import { MAX_LEVEL } from '@/utils/level';

/** Why a level failed: the player gave up, or the countdown ran out. */
export type FailReason = 'gaveUp' | 'timeout';

/** One NO MOVES LEFT option, ready to render. */
export type StuckOption = {
  badge: HelperBadge;
  accessibilityLabel: string;
  disabled: boolean;
  cost: number;
};

/** Stars a level can earn. */
const MAX_STARS = 3;

const NOT_ENOUGH_COINS = ', not enough coins';

/** 3 stars with no helpers, 2 with a few, 1 with more (Table S). */
export function getStarRating(helperUses: number): StarRating {
  if (helperUses <= THREE_STAR_MAX_HELPER_USES) {
    return 3;
  }
  return helperUses <= TWO_STAR_MAX_HELPER_USES ? 2 : 1;
}

/** Coins for solving a level: its tier's reward, plus the bonus extra on a bonus level (Table R). */
export function getLevelReward(level: { tier: Tier; isBonus: boolean }): number {
  const { levelRewardCoins, bonusLevelExtraCoins } = getRemoteSettings();
  const reward = levelRewardCoins[level.tier];
  return level.isBonus ? reward + bonusLevelExtraCoins : reward;
}

/**
 * Coins a win pays: the level's reward the first time it is beaten, and nothing on a replay, so
 * easy levels cannot be farmed.
 */
export function getWinCoins(
  level: { tier: Tier; isBonus: boolean },
  wasCompletedBefore: boolean,
): number {
  return wasCompletedBefore ? 0 : getLevelReward(level);
}

/**
 * An option is disabled when the helper cannot apply or the player cannot pay for it. Only an
 * option that could otherwise apply says it is short of coins.
 */
function stuckOption(
  base: { badge: HelperBadge; accessibilityLabel: string; cost: number },
  canApply: boolean,
  coins: number,
): StuckOption {
  const isShort = coins < base.cost;
  return {
    badge: base.badge,
    accessibilityLabel:
      canApply && isShort
        ? `${base.accessibilityLabel}${NOT_ENOUGH_COINS}`
        : base.accessibilityLabel,
    disabled: !canApply || isShort,
    cost: base.cost,
  };
}

/**
 * The Undo option on NO MOVES LEFT, with the helper bar's badge, label and price (Table N). While a
 * rewarded ad pays for it (`viaAd`, when the player is short of coins), it costs no coins.
 */
export function stuckUndoOption(input: {
  canUndo: boolean;
  undosUsed: number;
  coins: number;
  viaAd?: boolean;
}): StuckOption {
  const viaAd = input.viaAd ?? false;
  return stuckOption(
    {
      badge: undoBadge(input.undosUsed, viaAd),
      accessibilityLabel: undoAccessibilityLabel(input.undosUsed, viaAd),
      cost: viaAd ? 0 : getUndoCost(input.undosUsed),
    },
    input.canUndo,
    input.coins,
  );
}

/**
 * The Add Bottle option on NO MOVES LEFT, with the helper bar's badge, label and price (Table N).
 * While a rewarded ad pays for it (`viaAd`), it costs no coins.
 */
export function stuckAddBottleOption(input: {
  canAddBottle: boolean;
  bottlesAdded: number;
  coins: number;
  viaAd?: boolean;
}): StuckOption {
  const viaAd = input.viaAd ?? false;
  return stuckOption(
    {
      badge: addBottleBadge(input.bottlesAdded, viaAd),
      accessibilityLabel: addBottleAccessibilityLabel(input.bottlesAdded, viaAd),
      cost: viaAd ? 0 : getRemoteSettings().addBottleCostCoins,
    },
    input.canAddBottle,
    input.coins,
  );
}

/**
 * "Level complete! 3 of 3 stars. You earned 10 coins.", without the coins on a replay. `coins` is
 * the total paid: the level reward plus any streak bonus and level chest, which follow in that
 * order: "... You earned 125 coins. Win streak 5: 50 bonus coins. Level chest: 50 coins."
 */
export function completedAnnouncement(
  stars: StarRating,
  coins: number,
  streakBonus: StreakBonus | null = null,
  chest: LevelChest | null = null,
): string {
  const result = `Level complete! ${starsAccessibilityLabel(stars)}.`;
  const withCoins = coins > 0 ? `${result} ${rewardAccessibilityLabel(coins)}.` : result;
  const withStreak =
    streakBonus === null ? withCoins : `${withCoins}${completedStreakSuffix(streakBonus)}`;
  return chest === null ? withStreak : `${withStreak}${completedChestSuffix(chest)}`;
}

/** "Time's up! Level failed. You lost 1 heart." for a timeout, without "Time's up!" otherwise. */
export function failedAnnouncement(reason: FailReason): string {
  const failed = 'Level failed. You lost 1 heart.';
  return reason === 'timeout' ? `Time's up! ${failed}` : failed;
}

/**
 * `failedAnnouncement`, followed by the saver offer while one is pending: "Time's up! Level
 * failed. You lost 1 heart. Keep your 5 win streak for 60 coins?"
 */
export function failedAnnouncementWithOffer(reason: FailReason, offer: StreakOffer | null): string {
  const failed = failedAnnouncement(reason);
  return offer === null ? failed : `${failed}${failedStreakOfferSuffix(offer)}`;
}

/** "2 of 3 stars" */
export function starsAccessibilityLabel(stars: StarRating): string {
  return `${stars} of ${MAX_STARS} stars`;
}

/** "You earned 25 coins" */
export function rewardAccessibilityLabel(coins: number): string {
  return `You earned ${groupThousands(coins)} coins`;
}

/** "Continue to level 8", or "Continue" on the last level, which goes Home. */
export function continueAccessibilityLabel(level: number): string {
  return level >= MAX_LEVEL ? 'Continue' : `Continue to level ${level + 1}`;
}
