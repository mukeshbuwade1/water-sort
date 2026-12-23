/**
 * What the helper bar shows and says: badges, screen-reader labels and the "need coins" message,
 * plus the rule for paying for a helper. Pure: no React or React Native, so every string and price
 * is unit-tested. Prices and free undos come from remote settings, read at the time of use; the
 * per-attempt bottle limit comes from the economy module.
 */
import { type FullScreenStatus } from '@/ads';
import { MAX_ADDED_BOTTLES_PER_ATTEMPT } from '@/constants/economy';
import { getFreeUndosLeft } from '@/game-ui/session';
import { getRemoteSettings } from '@/remote-settings';
import { groupThousands } from '@/utils/format';

/** A helper button's caption. A price badge shows the coin glyph before the text. */
export type HelperBadge = { text: string; isPrice: boolean };

/** The helpers that can cost coins. */
export type PaidHelper = 'undo' | 'addBottle';

const HELPER_NAMES: Record<PaidHelper, string> = { undo: 'Undo', addBottle: 'Add Bottle' };

/** The session's price of a paid helper (the undo price applies once the free undos are used). */
function helperPrice(helper: PaidHelper): number {
  const settings = getRemoteSettings();
  return helper === 'undo' ? settings.undoCostCoins : settings.addBottleCostCoins;
}

function priceBadge(price: number): HelperBadge {
  return { text: groupThousands(price), isPrice: true };
}

/** "<n> free" while free undos are left, then the undo price. */
export function undoBadge(undosUsed: number): HelperBadge {
  const freeLeft = getFreeUndosLeft(undosUsed);
  return freeLeft > 0
    ? { text: `${freeLeft} free`, isPrice: false }
    : priceBadge(helperPrice('undo'));
}

/** "Undo, <n> free left" while free undos are left, then "Undo, <price> coins". */
export function undoAccessibilityLabel(undosUsed: number): string {
  const freeLeft = getFreeUndosLeft(undosUsed);
  return freeLeft > 0
    ? `Undo, ${freeLeft} free left`
    : `Undo, ${groupThousands(helperPrice('undo'))} coins`;
}

export const RESET_BADGE: HelperBadge = { text: 'Free', isPrice: false };

export const RESET_ACCESSIBILITY_LABEL = 'Reset, free';

function isAddBottleUsed(bottlesAdded: number): boolean {
  return bottlesAdded >= MAX_ADDED_BOTTLES_PER_ATTEMPT;
}

/** Add Bottle's caption once the attempt's bottle has been added. */
export const USED_BADGE: HelperBadge = { text: 'Used', isPrice: false };

/** Add Bottle's caption while a rewarded ad pays for it. */
export const WATCH_AD_BADGE: HelperBadge = { text: 'Watch ad', isPrice: false };

/**
 * Whether Add Bottle is paid for by watching a rewarded ad: while one is loaded (or on screen).
 * With none loaded (ads off in this build, no fill, or still loading), it costs coins instead, so
 * the helper never gets stuck.
 */
export function isAddBottleViaAd(rewarded: FullScreenStatus): boolean {
  return rewarded === 'ready' || rewarded === 'showing';
}

/** "Watch ad" or the Add Bottle price, or "Used" once the attempt's bottle has been added. */
export function addBottleBadge(bottlesAdded: number, viaAd = false): HelperBadge {
  if (isAddBottleUsed(bottlesAdded)) {
    return USED_BADGE;
  }
  return viaAd ? WATCH_AD_BADGE : priceBadge(helperPrice('addBottle'));
}

/** "Add Bottle, watch an ad" or "Add Bottle, <price> coins", or "Add Bottle, used" once added. */
export function addBottleAccessibilityLabel(bottlesAdded: number, viaAd = false): string {
  if (isAddBottleUsed(bottlesAdded)) {
    return 'Add Bottle, used';
  }
  return viaAd
    ? 'Add Bottle, watch an ad'
    : `Add Bottle, ${groupThousands(helperPrice('addBottle'))} coins`;
}

/** Why a paid helper did nothing: "<Helper> costs <price> coins. You have <coins>. Reset is always free." */
export function notEnoughCoinsMessage(helper: PaidHelper, coins: number): string {
  const price = groupThousands(helperPrice(helper));
  return `${HELPER_NAMES[helper]} costs ${price} coins. You have ${groupThousands(coins)}. Reset is always free.`;
}

/**
 * Pays `cost` coins through `spend` and reports whether the helper may apply. A free helper never
 * calls `spend`, because spending 0 coins is rejected.
 */
export function payForHelper(cost: number, spend: (amount: number) => boolean): boolean {
  return cost === 0 ? true : spend(cost);
}
