import { NO_ADS_PRODUCT_ID, type ShopProductId } from '@/constants/shop';
import { classifyStoreError, purchaseFailReasonFor, storeErrorCode } from '@/shop/errors';
import { type GrantedTokenSet } from '@/shop/granted-token-set';
import {
  processPurchase,
  type PurchaseContext,
  type PurchaseJob,
  type PurchaseResult,
  type PurchaseSource,
} from '@/shop/purchase-processor';
import { type ShopCore } from '@/shop/shop-core';
import { canStartPurchase } from '@/shop/shop-store';
import { callSafely, callWithTimeout, type TimeoutHandle } from '@/shop/store-calls';
import { type NativeStoreIap, type StoreError, type StorePurchase } from '@/shop/types';
import { warningCode } from '@/shop/warnings';

/** A purchase sheet that reports nothing this long releases the buy buttons, silently. */
export const PURCHASE_LOCK_TIMEOUT_MS = 120_000;

type AvailablePurchases =
  { ok: true; purchases: readonly StorePurchase[] } | { ok: false; detail: string };

/** RESTORE counts No Ads purchased-and-verified or already granted, and coin packs granted now. */
function countsAsRestored(productId: string, result: PurchaseResult | undefined): boolean {
  if (productId === NO_ADS_PRODUCT_ID) {
    return result === 'granted' || result === 'alreadyGranted';
  }
  return result === 'granted';
}

/**
 * Buying, the purchase lock, the purchase and error events, the serial purchase queue, RESTORE
 * PURCHASES and the silent reconcile (AC-11 to AC-27).
 */
export class ShopPurchases {
  private lockTimer: TimeoutHandle | null = null;
  private isReconciling = false;
  /** Every purchase runs on this chain, one at a time. Jobs never reject. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly core: ShopCore) {}

  /** Resolves once every job queued so far has run. Never rejects. */
  drained(): Promise<unknown> {
    return this.queue;
  }

  /** For `close()`: the lock timer is cleared and a running reconcile no longer blocks a new one. */
  reset(): void {
    this.clearLockTimer();
    this.isReconciling = false;
  }

  /** AC-11. */
  buy(id: ShopProductId): boolean {
    const { core } = this;
    const { native, session } = core;
    if (
      native === null ||
      !canStartPurchase(core.store.getState(), id) ||
      (id === NO_ADS_PRODUCT_ID && core.deps.isNoAds())
    ) {
      return false;
    }
    core.store.update({ purchasing: id });
    this.startLockTimer(id);
    core.deps.logEvent('purchase_started', { product: id });
    callSafely(() => native.requestPurchase(id)).catch((error: unknown) => {
      if (core.isCurrent(session) && core.store.getState().purchasing === id) {
        this.handlePurchaseError(storeErrorCode(error));
      }
    });
    return true;
  }

  /** AC-25. */
  restore(): void {
    const { native, store } = this.core;
    const state = store.getState();
    if (
      native === null ||
      state.connection !== 'ready' ||
      state.restoring ||
      state.purchasing !== null
    ) {
      return;
    }
    this.runRestore(native).catch(() => undefined);
  }

  /** AC-27: the silent restore. Skipped while another reconcile or a restore runs. */
  startReconcile(): void {
    const { native, store } = this.core;
    if (native === null || this.isReconciling || store.getState().restoring) {
      return;
    }
    this.runReconcile(native).catch(() => undefined);
  }

  /** The purchase event: it releases the lock when it is for the product being bought. */
  onPurchase(purchase: StorePurchase, session: number): void {
    try {
      if (!this.core.isCurrent(session)) {
        return;
      }
      const { purchasing } = this.core.store.getState();
      const inFlight = purchasing !== null && purchase.productId === purchasing;
      if (inFlight) {
        this.releaseLock();
      }
      this.enqueue(purchase, 'listener', inFlight).catch(() => undefined);
    } catch {
      // A store callback must never throw back into the billing module.
    }
  }

  onStoreError(error: StoreError, session: number): void {
    try {
      if (this.core.isCurrent(session)) {
        this.handlePurchaseError(error.code);
      }
    } catch {
      // A store callback must never throw back into the billing module.
    }
  }

  /** AC-23 and AC-24: only the purchase in flight has errors; anything else is ignored. */
  private handlePurchaseError(code: string | undefined): void {
    const { core } = this;
    const product = core.store.getState().purchasing;
    if (product === null) {
      return;
    }
    this.releaseLock();
    const kind = classifyStoreError(code);
    if (kind === 'pending') {
      core.addPending(product, true);
      return;
    }
    core.deps.logEvent('purchase_failed', { product, reason: purchaseFailReasonFor(kind) });
    if (kind === 'alreadyOwned') {
      this.startReconcile();
    } else if (kind !== 'cancelled') {
      core.store.update({ notice: { kind: 'error', error: kind } });
    }
  }

  /** AC-26. */
  private async runRestore(native: NativeStoreIap): Promise<void> {
    const { core } = this;
    const { session } = core;
    core.store.update({ restoring: true });
    const available = await this.availablePurchases(native);
    if (!core.isCurrent(session)) {
      return;
    }
    if (!available.ok) {
      core.store.update({ restoring: false, notice: { kind: 'restoreFailed' } });
      return;
    }
    const { purchases } = available;
    const results = await Promise.all(
      purchases.map((purchase) => this.enqueue(purchase, 'restore')),
    );
    if (!core.isCurrent(session)) {
      return;
    }
    const restored = purchases.some((purchase, index) =>
      countsAsRestored(purchase.productId, results[index]),
    );
    core.store.update({
      restoring: false,
      notice: restored ? { kind: 'restored' } : { kind: 'nothingToRestore' },
    });
  }

  private async runReconcile(native: NativeStoreIap): Promise<void> {
    const { core } = this;
    const { session } = core;
    this.isReconciling = true;
    try {
      const available = await this.availablePurchases(native);
      if (!core.isCurrent(session)) {
        return;
      }
      if (!available.ok) {
        core.warnOnce('reconcileFailed', available.detail);
        return;
      }
      await Promise.all(available.purchases.map((purchase) => this.enqueue(purchase, 'reconcile')));
    } finally {
      if (core.isCurrent(session)) {
        this.isReconciling = false;
      }
    }
  }

  private async availablePurchases(native: NativeStoreIap): Promise<AvailablePurchases> {
    try {
      const result = await callWithTimeout(() => native.getAvailablePurchases(), this.core.deps);
      return result.timedOut
        ? { ok: false, detail: 'timeout' }
        : { ok: true, purchases: result.value };
    } catch (error: unknown) {
      return { ok: false, detail: warningCode(error) };
    }
  }

  /** AC-13: one purchase at a time. Jobs queued before a close are dropped when their turn comes. */
  private enqueue(
    purchase: StorePurchase,
    source: PurchaseSource,
    inFlight = false,
  ): Promise<PurchaseResult> {
    const { session } = this.core;
    const run = this.queue.then(() => this.runJob({ purchase, source, inFlight }, session));
    this.queue = run;
    return run;
  }

  private async runJob(job: PurchaseJob, session: number): Promise<PurchaseResult> {
    const { core } = this;
    const { native, tokens } = core;
    if (!core.isCurrent(session) || native === null || tokens === null) {
      return 'ignored';
    }
    try {
      return await processPurchase(job, this.contextFor(session, native, tokens), core.deps);
    } catch {
      return 'failed';
    }
  }

  /** A started job finishes even after a close, but then leaves the Shop state alone. */
  private contextFor(
    session: number,
    native: NativeStoreIap,
    tokens: GrantedTokenSet,
  ): PurchaseContext {
    const { core } = this;
    return {
      native,
      tokens,
      addPending: (id, showNotice) => {
        if (core.isCurrent(session)) {
          core.addPending(id, showNotice);
        }
      },
      removePending: (id) => {
        if (core.isCurrent(session)) {
          core.removePending(id);
        }
      },
      setNotice: (notice) => {
        if (core.isCurrent(session)) {
          core.store.update({ notice });
        }
      },
      warn: (warning, detail) => core.warnOnce(warning, detail),
    };
  }

  /** AC-12. */
  private startLockTimer(id: ShopProductId): void {
    const { core } = this;
    const { session } = core;
    this.clearLockTimer();
    this.lockTimer = core.deps.setTimeout(() => {
      this.lockTimer = null;
      if (core.isCurrent(session) && core.store.getState().purchasing === id) {
        core.store.update({ purchasing: null });
      }
    }, PURCHASE_LOCK_TIMEOUT_MS);
  }

  private releaseLock(): void {
    this.clearLockTimer();
    this.core.store.update({ purchasing: null });
  }

  private clearLockTimer(): void {
    if (this.lockTimer !== null) {
      this.core.deps.clearTimeout(this.lockTimer);
      this.lockTimer = null;
    }
  }
}
