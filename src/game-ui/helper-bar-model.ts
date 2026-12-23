/**
 * What the helper bar shows and says: badges, screen-reader labels and the "need coins" message,
 * plus the rule for paying for a helper. Pure: no React or React Native, so every string and price
 * is unit-tested. Prices and free undos come from remote settings, read at the time of use; the
 * per-attempt bottle limit comes from the economy module.
 */
import { type FullScreenStatus } from '@/ads';
import { HINT_COST_COINS, MAX_ADDED_BOTTLES_PER_ATTEMPT } from '@/constants/economy';
import { getFreeUndosLeft } from '@/game-ui/session';
import { getRemoteSettings } from '@/remote-settings';
import { groupThousands } from '@/utils/format';

/** A helper button's caption. A price badge shows the coin glyph before the text. */
export type HelperBadge = { text: string; isPrice: boolean };

/** The helpers that can cost coins. */
export type PaidHelper = 'undo' | 'addBottle' | 'hint';

const HELPER_NAMES: Record<PaidHelper, string> = {
  undo: 'Undo',
  addBottle: 'Add Bottle',
  hint: 'Hint',
};

/** The session's price of a paid helper (the undo price applies once the free undos are used). */
function helperPrice(helper: PaidHelper): number {
  const settings = getRemoteSettings();
  switch (helper) {
    case 'undo':
      return settings.undoCostCoins;
    case 'addBottle':
      return settings.addBottleCostCoins;
    case 'hint':
      return HINT_COST_COINS;
  }
}

/** A hint's price in coins. */
export function getHintCost(): number {
  return helperPrice('hint');
}

function priceBadge(price: number): HelperBadge {
  return { text: groupThousands(price), isPrice: true };
}

/** Add Bottle's caption once the attempt's bottle has been added. */
export const USED_BADGE: HelperBadge = { text: 'Used', isPrice: false };

/** A helper's caption while a rewarded ad pays for it. */
export const WATCH_AD_BADGE: HelperBadge = { text: 'Watch ad', isPrice: false };

/**
 * Whether the next undo is paid for by watching a rewarded ad: once the free undos are used, when
 * the player cannot afford the undo price and a rewarded ad is loaded. Coins come first.
 */
export function isUndoViaAd(input: {
  undosUsed: number;
  coins: number;
  rewarded: FullScreenStatus;
}): boolean {
  const freeLeft = getFreeUndosLeft(input.undosUsed);
  return freeLeft === 0 && input.coins < helperPrice('undo') && input.rewarded === 'ready';
}

/** "<n> free" while free undos are left, then "Watch ad" when an ad pays for it, else the price. */
export function undoBadge(undosUsed: number, viaAd = false): HelperBadge {
  const freeLeft = getFreeUndosLeft(undosUsed);
  if (freeLeft > 0) {
    return { text: `${freeLeft} free`, isPrice: false };
  }
  return viaAd ? WATCH_AD_BADGE : priceBadge(helperPrice('undo'));
}

/** "Undo, <n> free left", then "Undo, watch an ad" when an ad pays for it, else "Undo, <price> coins". */
export function undoAccessibilityLabel(undosUsed: number, viaAd = false): string {
  const freeLeft = getFreeUndosLeft(undosUsed);
  if (freeLeft > 0) {
    return `Undo, ${freeLeft} free left`;
  }
  return viaAd ? 'Undo, watch an ad' : `Undo, ${groupThousands(helperPrice('undo'))} coins`;
}

export const RESET_ACCESSIBILITY_LABEL = 'Reset, free';

/**
 * Whether the next hint is paid for by watching a rewarded ad: when the player cannot afford its
 * price and a rewarded ad is loaded. Coins come first.
 */
export function isHintViaAd(input: { coins: number; rewarded: FullScreenStatus }): boolean {
  return input.coins < helperPrice('hint') && input.rewarded === 'ready';
}

/** "Hint, watch an ad" when an ad pays for it, else "Hint, <price> coins". */
export function hintAccessibilityLabel(viaAd = false): string {
  return viaAd ? 'Hint, watch an ad' : `Hint, ${groupThousands(helperPrice('hint'))} coins`;
}

/** Why Hint did nothing: from this board no sequence of pours wins (or none was found). */
export const NO_HINT_MESSAGE =
  "There's no winning move from here. Undo a pour or reset to try another way. No coins were spent.";

function isAddBottleUsed(bottlesAdded: number): boolean {
  return bottlesAdded >= MAX_ADDED_BOTTLES_PER_ATTEMPT;
}

/**
 * Whether Add Bottle is paid for by watching a rewarded ad: whenever this build and device can show
 * ads, even while the next one is still loading (the press then asks the player to try again). Only
 * when ads can never show (switched off for the build, Expo Go, iOS, or no consent) does it cost
 * coins instead, so the helper always has a way to pay.
 */
export function isAddBottleViaAd(rewarded: FullScreenStatus): boolean {
  return rewarded !== 'unavailable';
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

/**
 * What a helper button's corner shows: free uses left, a price after a coin, a play mark for an
 * ad, or a tick once used. Reset and Settings show none.
 */
export type HelperCorner =
  | { kind: 'count'; text: string }
  | { kind: 'price'; text: string }
  | { kind: 'ad' }
  | { kind: 'used' };

/** A helper bar button, ready to render. */
export type HelperButtonModel = {
  /** What the button's corner shows (free uses, a price, an ad or a tick); null for none. */
  corner: HelperCorner | null;
  accessibilityLabel: string;
  disabled: boolean;
  onPress: () => void;
};

/** The undo button's corner: the free undos left, then the ad or the price. */
export function undoCorner(undosUsed: number, viaAd = false): HelperCorner {
  const freeLeft = getFreeUndosLeft(undosUsed);
  if (freeLeft > 0) {
    return { kind: 'count', text: String(freeLeft) };
  }
  return viaAd ? { kind: 'ad' } : { kind: 'price', text: groupThousands(helperPrice('undo')) };
}

/** The hint button's corner: the ad or the price. */
export function hintCorner(viaAd = false): HelperCorner {
  return viaAd ? { kind: 'ad' } : { kind: 'price', text: groupThousands(helperPrice('hint')) };
}

/** The Add Bottle button's corner: the ad or the price, then a tick once the bottle is added. */
export function addBottleCorner(bottlesAdded: number, viaAd = false): HelperCorner {
  if (isAddBottleUsed(bottlesAdded)) {
    return { kind: 'used' };
  }
  return viaAd ? { kind: 'ad' } : { kind: 'price', text: groupThousands(helperPrice('addBottle')) };
}

/** Why Add Bottle did nothing while its ad is still loading. */
export const NO_AD_READY_MESSAGE = 'No ad is ready yet. Try again in a moment.';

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
