import { SHOP_PRODUCT_IDS, type ShopProductId } from '@/constants/shop';
import { GrantedTokenSet } from '@/shop/granted-token-set';
import { type GrantedTokensRead } from '@/shop/granted-tokens';
import { ShopCore, type ShopControllerDeps } from '@/shop/shop-core';
import { ShopPurchases } from '@/shop/shop-purchases';
import { missingPriceIds } from '@/shop/shop-store';
import { callWithTimeout } from '@/shop/store-calls';
import {
  type NativeStoreIap,
  type ShopState,
  type StoreIapLoad,
  type StoreProduct,
} from '@/shop/types';
import { warningCode } from '@/shop/warnings';

export { type ShopControllerDeps } from '@/shop/shop-core';
export { PURCHASE_LOCK_TIMEOUT_MS } from '@/shop/shop-purchases';

/** The Shop controller. Call its functions as methods: `controller.focus()`. */
export type ShopController = {
  /** The Shop gained focus: connect the first time, retry after a store error, else refresh. */
  focus(): void;
  /** The Shop unmounted: end the connection and reset the state. */
  close(): void;
  /** Opens Google Play's purchase sheet. False, doing nothing, when the product cannot be bought. */
  buy(id: ShopProductId): boolean;
  restore(): void;
  dismissNotice(): void;
  getState(): ShopState;
  subscribe(listener: () => void): () => void;
};

/**
 * All Shop logic, without React or the package: the adapter, storage, player grants, analytics and
 * timers come in through `ShopControllerDeps`, so the whole flow is tested with fakes. Every store
 * call is wrapped, so no store error ever reaches the caller. This part owns the connection
 * lifecycle (AC-7 to AC-9); `ShopPurchases` owns buying, restoring and the purchase queue.
 */
class ShopMachine implements ShopController {
  private readonly core: ShopCore;
  private readonly purchases: ShopPurchases;
  private loaded: StoreIapLoad | null = null;
  private unsubscribers: (() => void)[] = [];
  /** `initConnection()` was called since the last close. */
  private isConnectionOpen = false;
  private isRefreshingPrices = false;

  constructor(deps: ShopControllerDeps) {
    this.core = new ShopCore(deps);
    this.purchases = new ShopPurchases(this.core);
  }

  getState(): ShopState {
    return this.core.store.getState();
  }

  subscribe(listener: () => void): () => void {
    return this.core.store.subscribe(listener);
  }

  focus(): void {
    const { connection, unavailableReason } = this.core.store.getState();
    if (connection === 'idle') {
      this.runConnect(true).catch(() => undefined);
    } else if (connection === 'unavailable' && unavailableReason === 'storeError') {
      this.runConnect(false).catch(() => undefined);
    } else if (connection === 'ready') {
      this.refreshOnFocus();
    }
  }

  /** AC-9. */
  close(): void {
    const { core } = this;
    core.session += 1;
    this.removeListeners();
    if (this.isConnectionOpen && core.native !== null) {
      core.endConnection(core.native);
    }
    this.isConnectionOpen = false;
    this.isRefreshingPrices = false;
    this.purchases.reset();
    core.tokens = null;
    core.store.reset();
  }

  buy(id: ShopProductId): boolean {
    return this.purchases.buy(id);
  }

  restore(): void {
    this.purchases.restore();
  }

  dismissNotice(): void {
    this.core.store.update({ notice: null });
  }

  /** AC-7: load the adapter (first time only), read the tokens, listen, connect, load prices. */
  private async runConnect(loadFirst: boolean): Promise<void> {
    const { core } = this;
    const { session } = core;
    core.store.update({ connection: 'connecting', unavailableReason: null });
    const native = loadFirst ? this.loadAdapter() : core.native;
    if (native === null) {
      core.store.update({ connection: 'unavailable', unavailableReason: 'unsupported' });
      return;
    }
    if (
      !(await this.loadTokens(session)) ||
      !this.addListeners(native, session) ||
      !(await this.openConnection(native, session))
    ) {
      return;
    }
    await this.loadPrices(native, session);
    if (!core.isCurrent(session)) {
      return;
    }
    core.store.update({ connection: 'ready', unavailableReason: null });
    this.purchases.startReconcile();
  }

  /** Step 1: loaded once per app session; an unavailable store is never retried. */
  private loadAdapter(): NativeStoreIap | null {
    let loaded = this.loaded;
    if (loaded === null) {
      try {
        loaded = this.core.deps.load();
      } catch {
        loaded = { native: null, reason: 'loadFailed' };
      }
      this.loaded = loaded;
    }
    if (loaded.native === null) {
      this.core.warnOnce('unavailable', loaded.reason);
      return null;
    }
    this.core.native = loaded.native;
    return loaded.native;
  }

  /** Step 2. A purchase still finishing from before a close records its token first. */
  private async loadTokens(session: number): Promise<boolean> {
    const { core } = this;
    await this.purchases.drained();
    let read: GrantedTokensRead;
    try {
      read = await core.deps.readGrantedTokens();
    } catch {
      if (core.isCurrent(session)) {
        core.setStoreError();
        core.warnOnce('recordsReadFailed', 'read');
      }
      return false;
    }
    if (!core.isCurrent(session)) {
      return false;
    }
    if (read.status === 'reset') {
      core.warnOnce('recordsReset', 'parse');
    }
    core.tokens = new GrantedTokenSet(read.tokens);
    return true;
  }

  /** Step 3: the listeners are added before connecting. */
  private addListeners(native: NativeStoreIap, session: number): boolean {
    const { purchases } = this;
    try {
      this.unsubscribers.push(
        native.addPurchaseListener((purchase) => purchases.onPurchase(purchase, session)),
      );
      this.unsubscribers.push(
        native.addErrorListener((error) => purchases.onStoreError(error, session)),
      );
      return true;
    } catch (error: unknown) {
      this.removeListeners();
      this.core.setStoreError();
      this.core.warnOnce('connectFailed', warningCode(error));
      return false;
    }
  }

  /** Step 4. A connection that succeeds only after a close is ended at once. */
  private async openConnection(native: NativeStoreIap, session: number): Promise<boolean> {
    const { core } = this;
    this.isConnectionOpen = true;
    let failure: string | null = null;
    try {
      const result = await callWithTimeout(() => native.initConnection(), core.deps);
      if (!core.isCurrent(session)) {
        if (!result.timedOut && result.value === true) {
          core.endConnection(native);
        }
        return false;
      }
      if (result.timedOut) {
        failure = 'timeout';
      } else if (result.value !== true) {
        failure = 'false';
      }
    } catch (error: unknown) {
      if (!core.isCurrent(session)) {
        return false;
      }
      failure = warningCode(error);
    }
    if (failure === null) {
      return true;
    }
    this.removeListeners();
    this.isConnectionOpen = false;
    core.endConnection(native);
    core.setStoreError();
    core.warnOnce('connectFailed', failure);
    return false;
  }

  /** Step 5 (and AC-8's refresh): new prices are merged in; existing ones stay on a failure. */
  private async loadPrices(native: NativeStoreIap, session: number): Promise<void> {
    const { core } = this;
    let failure: string | null = null;
    let products: readonly StoreProduct[] = [];
    try {
      const result = await callWithTimeout(() => native.fetchProducts(SHOP_PRODUCT_IDS), core.deps);
      if (result.timedOut) {
        failure = 'timeout';
      } else {
        products = result.value;
      }
    } catch (error: unknown) {
      failure = warningCode(error);
    }
    if (!core.isCurrent(session)) {
      return;
    }
    const prices = { ...core.store.getState().prices };
    for (const product of products) {
      prices[product.id] = product.displayPrice;
    }
    core.store.update({ prices });
    const missing = missingPriceIds(prices);
    if (failure !== null || missing.length > 0) {
      core.warnOnce('productsMissing', failure ?? missing.join(','));
    }
  }

  /** AC-8 while ready: fetch the missing prices (if any), then reconcile. */
  private refreshOnFocus(): void {
    const { native } = this.core;
    if (native === null || this.isRefreshingPrices) {
      return;
    }
    if (missingPriceIds(this.core.store.getState().prices).length === 0) {
      this.purchases.startReconcile();
      return;
    }
    this.refreshPrices(native).catch(() => undefined);
  }

  private async refreshPrices(native: NativeStoreIap): Promise<void> {
    const { core } = this;
    const { session } = core;
    this.isRefreshingPrices = true;
    try {
      await this.loadPrices(native, session);
    } finally {
      if (core.isCurrent(session)) {
        this.isRefreshingPrices = false;
      }
    }
    if (core.isCurrent(session)) {
      this.purchases.startReconcile();
    }
  }

  private removeListeners(): void {
    const { unsubscribers } = this;
    this.unsubscribers = [];
    for (const unsubscribe of unsubscribers) {
      try {
        unsubscribe();
      } catch {
        // Removing a listener is best-effort.
      }
    }
  }
}

/** Makes the Shop controller. Creating it calls nothing native and starts no async work. */
export function createShopController(deps: ShopControllerDeps): ShopController {
  return new ShopMachine(deps);
}
