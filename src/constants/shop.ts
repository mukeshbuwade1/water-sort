/**
 * The Shop's catalogue: the Google Play product ids and what each one grants. Prices are never
 * set here: the Shop shows only the store's localized prices.
 */

/** The four consumable coin packs, smallest first. */
export const COIN_PACK_IDS = ['coins_500', 'coins_1200', 'coins_2500', 'coins_6500'] as const;

export type CoinPackId = (typeof COIN_PACK_IDS)[number];

/** The one-time (non-consumable) No Ads product. */
export const NO_ADS_PRODUCT_ID = 'no_ads';

export type ShopProductId = CoinPackId | typeof NO_ADS_PRODUCT_ID;

/** Every product the Shop sells: the coin packs in order, then No Ads. */
export const SHOP_PRODUCT_IDS: readonly ShopProductId[] = Object.freeze([
  ...COIN_PACK_IDS,
  NO_ADS_PRODUCT_ID,
]);

export type CoinPackBadge = 'popular' | 'bestValue';

export type CoinPack = Readonly<{
  /** Coins one purchase grants. */
  coins: number;
  /** The ribbon over the card's top edge, if any. */
  badge: CoinPackBadge | null;
  /** How many coins the card's pile draws. */
  pileCoins: 2 | 3 | 4 | 5;
}>;

export const COIN_PACKS: Readonly<Record<CoinPackId, CoinPack>> = Object.freeze({
  coins_500: { coins: 500, badge: null, pileCoins: 2 },
  coins_1200: { coins: 1200, badge: null, pileCoins: 3 },
  coins_2500: { coins: 2500, badge: 'popular', pileCoins: 4 },
  coins_6500: { coins: 6500, badge: 'bestValue', pileCoins: 5 },
});

/** Coins the Shop's FREE COINS card gives for one rewarded video. There is no daily limit. */
export const FREE_COINS_REWARD = 30;

/** The Android package name; Google Play reports it on each purchase. */
export const ANDROID_PACKAGE_NAME = 'com.water.sort.game.puzzle';

const SHOP_PRODUCT_ID_SET: ReadonlySet<unknown> = new Set<unknown>(SHOP_PRODUCT_IDS);
const COIN_PACK_ID_SET: ReadonlySet<unknown> = new Set<unknown>(COIN_PACK_IDS);

export function isShopProductId(value: unknown): value is ShopProductId {
  return SHOP_PRODUCT_ID_SET.has(value);
}

export function isCoinPackId(value: unknown): value is CoinPackId {
  return COIN_PACK_ID_SET.has(value);
}

/** True for the coin packs, which are consumed so they can be bought again; false for No Ads. */
export function isConsumableProduct(id: ShopProductId): boolean {
  return isCoinPackId(id);
}
