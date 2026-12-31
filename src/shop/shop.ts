import { logEvent } from '@/analytics/analytics';
import { type ShopProductId } from '@/constants/shop';
import { reportWarning } from '@/monitoring';
import { addCoins, setNoAds } from '@/player/actions';
import { getPlayerSnapshot, savePlayerNow } from '@/player/store';
import { readGrantedTokens, writeGrantedTokens } from '@/shop/granted-tokens';
import { loadStoreIap } from '@/shop/load-store-iap';
import { createShopController } from '@/shop/shop-controller';
import { type ShopState } from '@/shop/types';
import { verifyPurchase } from '@/shop/verify-purchase';

/**
 * The app's one Shop controller. Creating it calls nothing native and starts no async work: the
 * billing module loads, and the store connects, only when the Shop is first shown.
 */
const controller = createShopController({
  load: loadStoreIap,
  readGrantedTokens,
  writeGrantedTokens,
  verify: verifyPurchase,
  grantCoins: (amount) => {
    addCoins(amount);
  },
  grantNoAds: () => {
    setNoAds(true);
  },
  isNoAds: () => getPlayerSnapshot().noAds,
  savePlayer: savePlayerNow,
  logEvent,
  warn: reportWarning,
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) => clearTimeout(handle),
});

/**
 * The Shop gained focus. The first time it connects to Google Play and loads the prices; after a
 * store error it tries again; when ready it fetches any missing prices and picks up unfinished
 * purchases. It returns at once and never throws.
 */
export function focusShop(): void {
  controller.focus();
}

/** The Shop unmounted (the app's React tree went away): ends the store connection. */
export function closeShop(): void {
  controller.close();
}

/**
 * Opens Google Play's purchase sheet for a product. False, doing nothing, when it cannot be bought
 * now: the store is not ready, it has no price, another purchase or a restore is running, it is
 * pending, or it is No Ads and the player already has it.
 */
export function buyProduct(id: ShopProductId): boolean {
  return controller.buy(id);
}

/** RESTORE PURCHASES: brings back No Ads (and grants any unfinished purchase), then a notice. */
export function restoreShopPurchases(): void {
  controller.restore();
}

export function dismissShopNotice(): void {
  controller.dismissNotice();
}

export function getShopState(): ShopState {
  return controller.getState();
}

export function subscribeShop(listener: () => void): () => void {
  return controller.subscribe(listener);
}
