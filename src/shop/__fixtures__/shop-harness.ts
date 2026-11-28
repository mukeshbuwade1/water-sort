import { ANDROID_PACKAGE_NAME, type ShopProductId } from '@/constants/shop';
import { type GrantedTokensRead } from '@/shop/granted-tokens';
import { createShopController, type ShopController } from '@/shop/shop-controller';
import {
  type NativeStoreIap,
  type StoreError,
  type StoreIapLoad,
  type StoreProduct,
  type StorePurchase,
} from '@/shop/types';
import { type PurchaseVerdict, verifyPurchase } from '@/shop/verify-purchase';

/**
 * A fake billing adapter and a Shop controller wired to it, with fake token storage, player
 * grants, saving, analytics and warnings. Tests use Jest's fake timers, so the store timeouts and
 * the purchase lock run only when they advance them.
 */

/** Stand-ins for the store's localized prices: plain labels, never real prices. */
export const TEST_PRICES: Readonly<Record<ShopProductId, string>> = {
  coins_500: 'Price A',
  coins_1200: 'Price B',
  coins_2500: 'Price C',
  coins_6500: 'Price D',
  no_ads: 'Price E',
};

/** A fake adapter: connects, returns every product and no purchases, all by default. */
export class FakeStoreIap implements NativeStoreIap {
  readonly purchaseListeners = new Set<(purchase: StorePurchase) => void>();
  readonly errorListeners = new Set<(error: StoreError) => void>();
  readonly initConnection = jest.fn(() => Promise.resolve(true));
  readonly endConnection = jest.fn(() => Promise.resolve());
  readonly fetchProducts = jest.fn(
    (ids: readonly ShopProductId[]): Promise<readonly StoreProduct[]> =>
      Promise.resolve(ids.map((id) => ({ id, displayPrice: TEST_PRICES[id] }))),
  );
  readonly requestPurchase = jest.fn((_id: ShopProductId) => Promise.resolve());
  readonly finishTransaction = jest.fn((_purchase: StorePurchase, _isConsumable: boolean) =>
    Promise.resolve(),
  );
  readonly getAvailablePurchases = jest.fn((): Promise<readonly StorePurchase[]> =>
    Promise.resolve([]),
  );
  readonly addPurchaseListener = jest.fn((listener: (purchase: StorePurchase) => void) => {
    this.purchaseListeners.add(listener);
    return () => {
      this.purchaseListeners.delete(listener);
    };
  });
  readonly addErrorListener = jest.fn((listener: (error: StoreError) => void) => {
    this.errorListeners.add(listener);
    return () => {
      this.errorListeners.delete(listener);
    };
  });

  emitPurchase(purchase: StorePurchase): void {
    for (const listener of [...this.purchaseListeners]) {
      listener(purchase);
    }
  }

  emitError(code: string | undefined): void {
    for (const listener of [...this.errorListeners]) {
      listener({ code });
    }
  }
}

/** A purchased (not pending) purchase of this app, not yet acknowledged. */
export function purchased(
  productId: string,
  purchaseToken: string,
  overrides: Partial<StorePurchase> = {},
): StorePurchase {
  return {
    productId,
    purchaseToken,
    purchaseState: 'purchased',
    quantity: 1,
    isAcknowledged: false,
    packageName: ANDROID_PACKAGE_NAME,
    raw: { productId, purchaseToken },
    ...overrides,
  };
}

export function pendingPurchase(productId: string, purchaseToken: string): StorePurchase {
  return purchased(productId, purchaseToken, { purchaseState: 'pending' });
}

type HarnessOptions = {
  load?: () => StoreIapLoad;
  /** The tokens already in storage. */
  storedTokens?: readonly string[];
  noAds?: boolean;
};

export type ShopHarness = ReturnType<typeof createHarness>;

export function createHarness(options: HarnessOptions = {}) {
  const native = new FakeStoreIap();
  const player = { coins: 0, noAds: options.noAds ?? false };
  let stored: readonly string[] = options.storedTokens ?? [];
  const load = jest.fn(options.load ?? ((): StoreIapLoad => ({ native, reason: null })));
  const readGrantedTokens = jest.fn((): Promise<GrantedTokensRead> =>
    Promise.resolve({ tokens: [...stored], status: 'ok' }),
  );
  const writeGrantedTokens = jest.fn((tokens: readonly string[]) => {
    stored = [...tokens];
    return Promise.resolve();
  });
  const verify = jest.fn((purchase: StorePurchase): Promise<PurchaseVerdict> =>
    verifyPurchase(purchase),
  );
  const grantCoins = jest.fn((amount: number) => {
    player.coins += amount;
  });
  const grantNoAds = jest.fn(() => {
    player.noAds = true;
  });
  const savePlayer = jest.fn(() => Promise.resolve());
  const logEvent = jest.fn();
  const warn = jest.fn<void, [string, string]>();
  const controller: ShopController = createShopController({
    load,
    readGrantedTokens,
    writeGrantedTokens,
    verify,
    grantCoins,
    grantNoAds,
    isNoAds: () => player.noAds,
    savePlayer,
    logEvent,
    warn,
    setTimeout: (callback, ms) => setTimeout(callback, ms),
    clearTimeout: (handle) => clearTimeout(handle),
  });

  return {
    controller,
    native,
    player,
    load,
    readGrantedTokens,
    writeGrantedTokens,
    verify,
    grantCoins,
    grantNoAds,
    savePlayer,
    logEvent,
    warn,
    /** What token storage holds now. */
    storedTokens: () => stored,
  };
}

/** Lets pending promise callbacks run (works with Jest's fake timers). */
export async function flush(): Promise<void> {
  for (let index = 0; index < 50; index += 1) {
    await Promise.resolve();
  }
}

/** Focuses the Shop and lets it connect and load the prices. */
export async function connect(harness: ShopHarness): Promise<void> {
  harness.controller.focus();
  await flush();
}

/** The params of every `logEvent` call with this name. */
export function loggedParams(harness: ShopHarness, name: string): unknown[] {
  return harness.logEvent.mock.calls
    .filter((call: unknown[]) => call[0] === name)
    .map((call: unknown[]) => call[1]);
}

/** Every warning message logged, in order. */
export function warnedMessages(harness: ShopHarness): string[] {
  return harness.warn.mock.calls.map(([message]) => message);
}

export function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (error: unknown) => void = () => undefined;
  const promise = new Promise<T>((_resolve, _reject) => {
    resolve = _resolve;
    reject = _reject;
  });
  return { promise, resolve, reject };
}

export function codedError(code: string): Error {
  return Object.assign(new Error('native failure with details'), { code });
}
