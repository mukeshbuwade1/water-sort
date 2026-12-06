/**
 * What the Shop screen shows for a Shop state: each card's price button (Table B), the store note
 * (Table S), RESTORE PURCHASES and the notice panel (Table N). Pure: no React or React Native, so
 * every rule and string is unit-tested. Prices are the store's own strings, shown as they are.
 */
import {
  COIN_PACK_IDS,
  COIN_PACKS,
  type CoinPack,
  type CoinPackBadge,
  type CoinPackId,
  isCoinPackId,
  NO_ADS_PRODUCT_ID,
  SHOP_PRODUCT_IDS,
  type ShopProductId,
} from '@/constants/shop';
import { type ShopNotice, type ShopState } from '@/shop/types';
import { groupThousands } from '@/utils/format';

export const SHOP_TITLE = 'SHOP';
export const PURCHASE_PENDING_TEXT = 'Purchase pending';
export const NO_ADS_TITLE = 'NO ADS';
export const NO_ADS_DESCRIPTION = 'Removes banners and in-between ads. Reward ads stay.';
export const NO_ADS_OWNED_TEXT = 'OWNED';
export const NO_ADS_OWNED_ACCESSIBILITY_LABEL = 'No Ads: owned';

const LOADING_LABEL = 'Loading...';
const UNAVAILABLE_LABEL = 'Unavailable';
const NO_ADS_NAME = 'No Ads';

const BADGE_TEXT: Readonly<Record<CoinPackBadge, string>> = {
  popular: 'POPULAR',
  bestValue: 'BEST VALUE',
};

const BADGE_SUFFIX: Readonly<Record<CoinPackBadge, string>> = {
  popular: ', popular',
  bestValue: ', best value',
};

const UNSUPPORTED_NOTE = "Purchases aren't available in this version of the game.";
const STORE_ERROR_NOTE =
  "The store isn't available right now. Check your connection and come back to the Shop later.";

type ButtonView = Readonly<{
  label: string;
  disabled: boolean;
  accessibilityLabel: string;
}>;

/**
 * How a price button looks: `ready` to buy (dimmed while another purchase or a restore runs),
 * `pending` while Google Play holds the purchase, `off` while loading or unavailable.
 */
export type PriceButtonTone = 'ready' | 'pending' | 'off';

export type PriceButtonView = ButtonView & Readonly<{ tone: PriceButtonTone }>;

export type CoinPackView = Readonly<{
  id: CoinPackId;
  /** The coins, grouped: "2,500". */
  amountText: string;
  /** "POPULAR", "BEST VALUE" or null. */
  badgeText: string | null;
  badge: CoinPackBadge | null;
  pileCoins: CoinPack['pileCoins'];
  /** "Purchase pending", or null (the line keeps its height). */
  statusText: string | null;
  button: PriceButtonView;
}>;

export type NoAdsView = Readonly<{
  /** The player has No Ads: the card shows OWNED instead of a button, whatever the store state. */
  owned: boolean;
  statusText: string | null;
  /** Null when owned. */
  button: PriceButtonView | null;
}>;

export type RestoreButtonView = ButtonView;

/** The art above a notice's message: a coin pack's pile, the No Ads icon, or none. */
export type NoticeArt =
  { kind: 'coins'; pileCoins: CoinPack['pileCoins'] } | { kind: 'noAds' } | null;

export type ShopNoticeContent = Readonly<{ title: string; message: string; art: NoticeArt }>;

function coinsName(coins: number): string {
  return `${groupThousands(coins)} coins`;
}

/** Table B, for a product called `name`; `badgeSuffix` is "" without a badge. */
function priceButton(
  state: ShopState,
  id: ShopProductId,
  name: string,
  badgeSuffix: string,
): PriceButtonView {
  if (state.connection === 'idle' || state.connection === 'connecting') {
    return {
      label: LOADING_LABEL,
      disabled: true,
      accessibilityLabel: `${name}, loading price`,
      tone: 'off',
    };
  }
  const price = state.connection === 'ready' ? state.prices[id] : undefined;
  if (price === undefined) {
    return {
      label: UNAVAILABLE_LABEL,
      disabled: true,
      accessibilityLabel: `${name}, unavailable`,
      tone: 'off',
    };
  }
  if (state.pending.includes(id)) {
    return {
      label: price,
      disabled: true,
      accessibilityLabel: `${name}, purchase pending`,
      tone: 'pending',
    };
  }
  return {
    label: price,
    disabled: state.purchasing !== null || state.restoring,
    accessibilityLabel: `Buy ${name} for ${price}${badgeSuffix}`,
    tone: 'ready',
  };
}

function statusTextFor(state: ShopState, id: ShopProductId): string | null {
  return state.pending.includes(id) ? PURCHASE_PENDING_TEXT : null;
}

/** The four coin cards, in `COIN_PACK_IDS` order. */
export function coinPackViews(state: ShopState): CoinPackView[] {
  return COIN_PACK_IDS.map((id) => {
    const { coins, badge, pileCoins } = COIN_PACKS[id];
    return {
      id,
      amountText: groupThousands(coins),
      badgeText: badge === null ? null : BADGE_TEXT[badge],
      badge,
      pileCoins,
      statusText: statusTextFor(state, id),
      button: priceButton(state, id, coinsName(coins), badge === null ? '' : BADGE_SUFFIX[badge]),
    };
  });
}

export function noAdsView(state: ShopState, noAds: boolean): NoAdsView {
  return {
    owned: noAds,
    statusText: statusTextFor(state, NO_ADS_PRODUCT_ID),
    button: noAds ? null : priceButton(state, NO_ADS_PRODUCT_ID, NO_ADS_NAME, ''),
  };
}

/**
 * Table S: the note above the grid, or null for none. Only the `offered` products count, so a
 * product the Shop does not show (No Ads in a build without ads) never makes the store look broken.
 */
export function storeNoteText(
  state: ShopState,
  offered: readonly ShopProductId[] = SHOP_PRODUCT_IDS,
): string | null {
  if (state.connection === 'unavailable') {
    return state.unavailableReason === 'unsupported' ? UNSUPPORTED_NOTE : STORE_ERROR_NOTE;
  }
  if (state.connection === 'ready') {
    const isAnyPriceMissing = offered.some((id) => state.prices[id] === undefined);
    return isAnyPriceMissing ? STORE_ERROR_NOTE : null;
  }
  return null;
}

/** AC-34: enabled only when the store is ready and nothing is being bought or restored. */
export function restoreButtonView(state: ShopState): RestoreButtonView {
  return {
    label: state.restoring ? 'RESTORING...' : 'RESTORE PURCHASES',
    disabled: state.connection !== 'ready' || state.restoring || state.purchasing !== null,
    accessibilityLabel: 'Restore purchases',
  };
}

const PURCHASE_FAILED_TITLE = 'PURCHASE FAILED';
const RESTORE_TITLE = 'RESTORE';

const ERROR_MESSAGES: Readonly<Record<Extract<ShopNotice, { kind: 'error' }>['error'], string>> = {
  network: "Couldn't reach Google Play. Check your connection and try again.",
  unavailable: "This item isn't available right now. Please try again later.",
  verification:
    "We couldn't confirm this purchase, so nothing was added. If you were charged, Google Play will refund it automatically.",
  other: 'Something went wrong. Please try again.',
};

function grantedContent(productId: ShopProductId, coins: number): ShopNoticeContent {
  if (isCoinPackId(productId)) {
    return {
      title: 'THANK YOU!',
      message: `${coinsName(coins)} were added to your balance.`,
      art: { kind: 'coins', pileCoins: COIN_PACKS[productId].pileCoins },
    };
  }
  return {
    title: 'THANK YOU!',
    message: 'No Ads is on. Banners and in-between ads are gone; reward ads stay.',
    art: { kind: 'noAds' },
  };
}

/** Table N. */
export function shopNoticeContent(notice: ShopNotice): ShopNoticeContent {
  switch (notice.kind) {
    case 'granted':
      return grantedContent(notice.productId, notice.coins);
    case 'pending':
      return {
        title: 'PURCHASE PENDING',
        message: "Your payment is still processing. You'll get your item as soon as it completes.",
        art: null,
      };
    case 'error':
      return { title: PURCHASE_FAILED_TITLE, message: ERROR_MESSAGES[notice.error], art: null };
    case 'restored':
      return { title: RESTORE_TITLE, message: 'Your purchases are restored.', art: null };
    case 'nothingToRestore':
      return {
        title: RESTORE_TITLE,
        message: "There's nothing to restore for this Google account.",
        art: null,
      };
    case 'restoreFailed':
      return {
        title: RESTORE_TITLE,
        message: "Couldn't restore purchases. Check your connection and try again.",
        art: null,
      };
  }
}
