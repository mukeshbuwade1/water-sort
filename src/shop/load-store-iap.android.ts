import { isRunningInExpoGo } from 'expo';
import type * as ExpoIap from 'expo-iap';

import { isShopProductId } from '@/constants/shop';
import { storeErrorCode } from '@/shop/errors';
import {
  type NativeStoreIap,
  type StoreIapLoad,
  type StoreProduct,
  type StorePurchase,
  type StorePurchaseState,
} from '@/shop/types';

type Lib = typeof ExpoIap;

type UnknownRecord = Readonly<Record<string, unknown>>;

/** Longest localized price the Shop shows; a longer one counts as missing. */
export const MAX_DISPLAY_PRICE_LENGTH = 32;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function booleanOrNull(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function purchaseStateOf(value: unknown): StorePurchaseState {
  return value === 'pending' || value === 'purchased' ? value : 'unknown';
}

/** Keeps the Shop's products with a usable price: a trimmed, non-empty string of at most 32. */
function toStoreProducts(items: unknown): StoreProduct[] {
  if (!Array.isArray(items)) {
    return [];
  }
  const products: StoreProduct[] = [];
  for (const item of items) {
    if (!isRecord(item) || !isShopProductId(item.id) || typeof item.displayPrice !== 'string') {
      continue;
    }
    const displayPrice = item.displayPrice.trim();
    if (displayPrice.length > 0 && displayPrice.length <= MAX_DISPLAY_PRICE_LENGTH) {
      products.push({ id: item.id, displayPrice });
    }
  }
  return products;
}

/** The package's purchase, narrowed; the original object stays in `raw`. */
function toStorePurchase(raw: unknown): StorePurchase {
  const source: UnknownRecord = isRecord(raw) ? raw : {};
  return {
    productId: typeof source.productId === 'string' ? source.productId : '',
    purchaseToken: stringOrNull(source.purchaseToken),
    purchaseState: purchaseStateOf(source.purchaseState),
    quantity: typeof source.quantity === 'number' ? source.quantity : 1,
    isAcknowledged: booleanOrNull(source.isAcknowledgedAndroid),
    packageName: stringOrNull(source.packageNameAndroid),
    raw,
  };
}

function toStorePurchases(items: unknown): StorePurchase[] {
  return Array.isArray(items) ? items.map(toStorePurchase) : [];
}

/** A purchase object as the package delivered it, which `finishTransaction` takes back. */
function isPackagePurchase(value: unknown): value is ExpoIap.Purchase {
  return isRecord(value) && typeof value.productId === 'string';
}

/** The adapter over the package's direct API (Technical plan section 2, AC-6). */
function createAdapter(lib: Lib): NativeStoreIap {
  return {
    initConnection: () => lib.initConnection(),
    async endConnection() {
      await lib.endConnection();
    },
    async fetchProducts(ids) {
      return toStoreProducts(await lib.fetchProducts({ skus: [...ids], type: 'in-app' }));
    },
    async requestPurchase(id) {
      await lib.requestPurchase({ request: { google: { skus: [id] } }, type: 'in-app' });
    },
    async finishTransaction(purchase, isConsumable) {
      const { raw } = purchase;
      if (!isPackagePurchase(raw)) {
        throw new Error('Not a purchase from the store');
      }
      await lib.finishTransaction({ purchase: raw, isConsumable });
    },
    async getAvailablePurchases() {
      return toStorePurchases(await lib.getAvailablePurchases());
    },
    addPurchaseListener(listener) {
      const subscription = lib.purchaseUpdatedListener((purchase) =>
        listener(toStorePurchase(purchase)),
      );
      return () => subscription.remove();
    },
    addErrorListener(listener) {
      const subscription = lib.purchaseErrorListener((error) =>
        listener({ code: storeErrorCode(error) }),
      );
      return () => subscription.remove();
    },
  };
}

/**
 * Android: `expo-iap` (Google Play Billing), loaded lazily. In Expo Go no module of the package is
 * evaluated at all, since Expo Go has none of its native code. The package loads inside `try`, so
 * a load failure turns into `loadFailed` instead of a crash. Nothing here talks to the store: the
 * Shop controller connects when the Shop is first shown.
 */
export function loadStoreIap(): StoreIapLoad {
  if (isRunningInExpoGo()) {
    return { native: null, reason: 'expoGo' };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily so Expo Go never evaluates it, and a load failure is caught
    const lib = require('expo-iap') as Lib;
    return { native: createAdapter(lib), reason: null };
  } catch {
    return { native: null, reason: 'loadFailed' };
  }
}
