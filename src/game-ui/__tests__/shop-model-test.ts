import { COIN_PACK_IDS } from '@/constants/shop';
import {
  coinPackViews,
  noAdsView,
  restoreButtonView,
  shopNoticeContent,
  storeNoteText,
} from '@/game-ui/shop-model';
import { INITIAL_SHOP_STATE } from '@/shop/shop-store';
import { type ShopState } from '@/shop/types';

const PRICES = {
  coins_500: 'Price A',
  coins_1200: 'Price B',
  coins_2500: 'Price C',
  coins_6500: 'Price D',
  no_ads: 'Price E',
} as const;

const READY: ShopState = { ...INITIAL_SHOP_STATE, connection: 'ready', prices: PRICES };

const UNSUPPORTED_NOTE = "Purchases aren't available in this version of the game.";
const STORE_ERROR_NOTE =
  "The store isn't available right now. Check your connection and come back to the Shop later.";

function state(patch: Partial<ShopState>): ShopState {
  return { ...READY, ...patch };
}

describe('coin pack cards (Table B)', () => {
  it('lists the four packs in order with their amounts, badges and piles', () => {
    expect(
      coinPackViews(READY).map(({ id, amountText, badge, badgeText, pileCoins }) => ({
        id,
        amountText,
        badge,
        badgeText,
        pileCoins,
      })),
    ).toEqual([
      { id: 'coins_500', amountText: '500', badge: null, badgeText: null, pileCoins: 2 },
      { id: 'coins_1200', amountText: '1,200', badge: null, badgeText: null, pileCoins: 3 },
      {
        id: 'coins_2500',
        amountText: '2,500',
        badge: 'popular',
        badgeText: 'POPULAR',
        pileCoins: 4,
      },
      {
        id: 'coins_6500',
        amountText: '6,500',
        badge: 'bestValue',
        badgeText: 'BEST VALUE',
        pileCoins: 5,
      },
    ]);
  });

  const LOADING = {
    label: 'Loading...',
    disabled: true,
    accessibilityLabel: '2,500 coins, loading price',
    tone: 'off',
  };
  const UNAVAILABLE = {
    label: 'Unavailable',
    disabled: true,
    accessibilityLabel: '2,500 coins, unavailable',
    tone: 'off',
  };
  const BUY = 'Buy 2,500 coins for Price C, popular';

  it.each([
    ['idle', INITIAL_SHOP_STATE, LOADING],
    ['connecting', state({ connection: 'connecting', prices: {} }), LOADING],
    [
      'unsupported',
      state({ connection: 'unavailable', unavailableReason: 'unsupported', prices: {} }),
      UNAVAILABLE,
    ],
    [
      'storeError',
      state({ connection: 'unavailable', unavailableReason: 'storeError' }),
      UNAVAILABLE,
    ],
    ['ready, no price', state({ prices: { coins_500: 'Price A' } }), UNAVAILABLE],
    [
      'pending',
      state({ pending: ['coins_2500'], purchasing: 'no_ads' }),
      {
        label: 'Price C',
        disabled: true,
        accessibilityLabel: '2,500 coins, purchase pending',
        tone: 'pending',
      },
    ],
    [
      'purchasing',
      state({ purchasing: 'coins_500' }),
      { label: 'Price C', disabled: true, accessibilityLabel: BUY, tone: 'ready' },
    ],
    [
      'restoring',
      state({ restoring: true }),
      { label: 'Price C', disabled: true, accessibilityLabel: BUY, tone: 'ready' },
    ],
    ['ready', READY, { label: 'Price C', disabled: false, accessibilityLabel: BUY, tone: 'ready' }],
  ] as const)('is %p', (_case, shopState, button) => {
    expect(coinPackViews(shopState)[2]?.button).toEqual(button);
  });

  it('says the badge for best value and nothing for a pack without one', () => {
    const [small, , , best] = coinPackViews(READY);
    expect(small?.button.accessibilityLabel).toBe('Buy 500 coins for Price A');
    expect(best?.button.accessibilityLabel).toBe('Buy 6,500 coins for Price D, best value');
  });

  it('shows "Purchase pending" only on a pending pack', () => {
    const views = coinPackViews(state({ pending: ['coins_1200'] }));
    expect(views.map((view) => view.statusText)).toEqual([null, 'Purchase pending', null, null]);
  });
});

describe('the No Ads card (Table B, AC-33)', () => {
  it('shows OWNED whatever the store state', () => {
    for (const shopState of [
      INITIAL_SHOP_STATE,
      READY,
      state({ connection: 'unavailable', unavailableReason: 'unsupported' }),
    ]) {
      expect(noAdsView(shopState, true)).toEqual({ owned: true, statusText: null, button: null });
    }
  });

  it.each([
    [
      'loading',
      INITIAL_SHOP_STATE,
      {
        label: 'Loading...',
        disabled: true,
        accessibilityLabel: 'No Ads, loading price',
        tone: 'off',
      },
    ],
    [
      'unavailable',
      state({ prices: {} }),
      {
        label: 'Unavailable',
        disabled: true,
        accessibilityLabel: 'No Ads, unavailable',
        tone: 'off',
      },
    ],
    [
      'ready',
      READY,
      {
        label: 'Price E',
        disabled: false,
        accessibilityLabel: 'Buy No Ads for Price E',
        tone: 'ready',
      },
    ],
  ] as const)('offers the price button when %p', (_case, shopState, button) => {
    expect(noAdsView(shopState, false)).toEqual({ owned: false, statusText: null, button });
  });

  it('is pending with a disabled button', () => {
    expect(noAdsView(state({ pending: ['no_ads'] }), false)).toEqual({
      owned: false,
      statusText: 'Purchase pending',
      button: {
        label: 'Price E',
        disabled: true,
        accessibilityLabel: 'No Ads, purchase pending',
        tone: 'pending',
      },
    });
  });
});

describe('the store note (Table S)', () => {
  it.each([
    ['idle', INITIAL_SHOP_STATE, null],
    ['connecting', state({ connection: 'connecting', prices: {} }), null],
    [
      'unsupported',
      state({ connection: 'unavailable', unavailableReason: 'unsupported' }),
      UNSUPPORTED_NOTE,
    ],
    [
      'storeError',
      state({ connection: 'unavailable', unavailableReason: 'storeError' }),
      STORE_ERROR_NOTE,
    ],
    [
      'ready with a missing price',
      state({ prices: { ...PRICES, no_ads: undefined } }),
      STORE_ERROR_NOTE,
    ],
    ['ready with every price', READY, null],
  ] as const)('is right when %p', (_case, shopState, text) => {
    expect(storeNoteText(shopState)).toBe(text);
  });

  it('ignores a missing price for a product the Shop does not offer', () => {
    const { no_ads: _noAds, ...coinPrices } = PRICES;
    const shopState = state({ prices: coinPrices });
    expect(storeNoteText(shopState)).not.toBeNull();
    expect(storeNoteText(shopState, COIN_PACK_IDS)).toBeNull();
  });
});

describe('RESTORE PURCHASES (AC-34)', () => {
  it.each([
    ['idle', INITIAL_SHOP_STATE, 'RESTORE PURCHASES', true],
    [
      'unavailable',
      state({ connection: 'unavailable', unavailableReason: 'storeError' }),
      'RESTORE PURCHASES',
      true,
    ],
    ['purchasing', state({ purchasing: 'coins_500' }), 'RESTORE PURCHASES', true],
    ['restoring', state({ restoring: true }), 'RESTORING...', true],
    ['ready', READY, 'RESTORE PURCHASES', false],
    ['ready without prices', state({ prices: {} }), 'RESTORE PURCHASES', false],
  ] as const)('is right when %p', (_case, shopState, label, disabled) => {
    expect(restoreButtonView(shopState)).toEqual({
      label,
      disabled,
      accessibilityLabel: 'Restore purchases',
    });
  });
});

describe('notices (Table N)', () => {
  it.each([
    [
      { kind: 'granted', productId: 'coins_2500', coins: 2500 },
      'THANK YOU!',
      '2,500 coins were added to your balance.',
      { kind: 'coins', pileCoins: 4 },
    ],
    [
      { kind: 'granted', productId: 'no_ads', coins: 0 },
      'THANK YOU!',
      'No Ads is on. Banners and in-between ads are gone; reward ads stay.',
      { kind: 'noAds' },
    ],
    [
      { kind: 'pending', productId: 'coins_500' },
      'PURCHASE PENDING',
      "Your payment is still processing. You'll get your item as soon as it completes.",
      null,
    ],
    [
      { kind: 'error', error: 'network' },
      'PURCHASE FAILED',
      "Couldn't reach Google Play. Check your connection and try again.",
      null,
    ],
    [
      { kind: 'error', error: 'unavailable' },
      'PURCHASE FAILED',
      "This item isn't available right now. Please try again later.",
      null,
    ],
    [
      { kind: 'error', error: 'verification' },
      'PURCHASE FAILED',
      "We couldn't confirm this purchase, so nothing was added. If you were charged, Google Play will refund it automatically.",
      null,
    ],
    [
      { kind: 'error', error: 'other' },
      'PURCHASE FAILED',
      'Something went wrong. Please try again.',
      null,
    ],
    [{ kind: 'restored' }, 'RESTORE', 'Your purchases are restored.', null],
    [
      { kind: 'nothingToRestore' },
      'RESTORE',
      "There's nothing to restore for this Google account.",
      null,
    ],
    [
      { kind: 'restoreFailed' },
      'RESTORE',
      "Couldn't restore purchases. Check your connection and try again.",
      null,
    ],
  ] as const)('shows %j', (notice, title, message, art) => {
    expect(shopNoticeContent(notice)).toEqual({ title, message, art });
  });

  it('groups the coins of a multi-quantity grant', () => {
    expect(
      shopNoticeContent({ kind: 'granted', productId: 'coins_6500', coins: 13000 }).message,
    ).toBe('13,000 coins were added to your balance.');
  });
});
