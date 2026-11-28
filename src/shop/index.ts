/**
 * The Shop (Android only): coin packs and No Ads through Google Play Billing, with prices from the
 * store. In Expo Go, on iOS and on web, or when the store cannot be reached, every item shows as
 * unavailable and nothing throws.
 */
export {
  buyProduct,
  closeShop,
  dismissShopNotice,
  focusShop,
  restoreShopPurchases,
} from '@/shop/shop';
export {
  type ShopConnection,
  type ShopNotice,
  type ShopNoticeError,
  type ShopState,
  type ShopUnavailableReason,
} from '@/shop/types';
export { useShopState } from '@/shop/use-shop';
