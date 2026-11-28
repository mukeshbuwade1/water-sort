import { type ShopProductId } from '@/constants/shop';

/**
 * The adapter over the billing package that the Shop controller uses, and the Shop state. Only the Android
 * loader builds an adapter; everything else sees `null` and a reason.
 */

export type StorePurchaseState = 'pending' | 'purchased' | 'unknown';

/** A Google Play purchase, narrowed to what the Shop reads. */
export type StorePurchase = Readonly<{
  productId: string;
  purchaseToken: string | null;
  purchaseState: StorePurchaseState;
  quantity: number;
  isAcknowledged: boolean | null;
  packageName: string | null;
  /** The package's own purchase object, passed back to finishTransaction untouched. */
  raw: unknown;
}>;

/** A product the store returned, with its localized price (trimmed, at most 32 characters). */
export type StoreProduct = Readonly<{ id: ShopProductId; displayPrice: string }>;

export type StoreError = Readonly<{ code: string | undefined }>;

export type NativeStoreIap = {
  initConnection(): Promise<boolean>;
  endConnection(): Promise<void>;
  fetchProducts(ids: readonly ShopProductId[]): Promise<readonly StoreProduct[]>;
  /** The result arrives through the listeners; a rejection is a purchase error. */
  requestPurchase(id: ShopProductId): Promise<void>;
  /** `isConsumable`: consume (coin packs) rather than acknowledge (No Ads). */
  finishTransaction(purchase: StorePurchase, isConsumable: boolean): Promise<void>;
  getAvailablePurchases(): Promise<readonly StorePurchase[]>;
  /** Returns an unsubscribe function. */
  addPurchaseListener(listener: (purchase: StorePurchase) => void): () => void;
  /** Returns an unsubscribe function. */
  addErrorListener(listener: (error: StoreError) => void): () => void;
};

/** Why purchases are off for the session: Expo Go, not Android, or loading the package failed. */
export type StoreIapUnavailableReason = 'expoGo' | 'unsupportedPlatform' | 'loadFailed';

export type StoreIapLoad =
  { native: NativeStoreIap; reason: null } | { native: null; reason: StoreIapUnavailableReason };

/** `idle` until the Shop is first shown; `unavailable` with a reason when the store cannot be used. */
export type ShopConnection = 'idle' | 'connecting' | 'ready' | 'unavailable';

/** `unsupported`: this build has no store (never retried); `storeError`: retried on the next focus. */
export type ShopUnavailableReason = 'unsupported' | 'storeError';

export type ShopNoticeError = 'network' | 'unavailable' | 'verification' | 'other';

/** The one result panel the Shop shows over itself (Table N). */
export type ShopNotice =
  | { kind: 'granted'; productId: ShopProductId; coins: number }
  | { kind: 'pending'; productId: ShopProductId }
  | { kind: 'error'; error: ShopNoticeError }
  | { kind: 'restored' }
  | { kind: 'nothingToRestore' }
  | { kind: 'restoreFailed' };

/** The Shop state components read. The snapshot object is replaced only when a value changes. */
export type ShopState = Readonly<{
  connection: ShopConnection;
  /** Non-null only while `unavailable`. */
  unavailableReason: ShopUnavailableReason | null;
  /** The store's localized price for each product it returned. */
  prices: Readonly<Partial<Record<ShopProductId, string>>>;
  /** The product whose purchase sheet is open, or null. */
  purchasing: ShopProductId | null;
  /** Products with a pending purchase, in `SHOP_PRODUCT_IDS` order. */
  pending: readonly ShopProductId[];
  restoring: boolean;
  notice: ShopNotice | null;
}>;
