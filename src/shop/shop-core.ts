import { type ShopProductId } from '@/constants/shop';
import { type GrantedTokenSet } from '@/shop/granted-token-set';
import { type GrantedTokensRead } from '@/shop/granted-tokens';
import { type PurchaseDeps } from '@/shop/purchase-processor';
import { createShopStore, withoutPending, withPending } from '@/shop/shop-store';
import { callSafely } from '@/shop/store-calls';
import { type NativeStoreIap, type StoreIapLoad } from '@/shop/types';
import { SHOP_WARNINGS, type ShopWarning } from '@/shop/warnings';

/** `PurchaseDeps` includes the timers the store timeouts and the purchase lock use. */
export type ShopControllerDeps = PurchaseDeps & {
  load: () => StoreIapLoad;
  readGrantedTokens: () => Promise<GrantedTokensRead>;
  isNoAds: () => boolean;
  warn: (message: string, detail: string) => void;
};

/**
 * What the connection and the purchases parts of the controller share: the state store, the
 * session, the adapter, the granted tokens and the once-per-session warnings.
 */
export class ShopCore {
  readonly store = createShopStore();
  /** Bumped by `close()`: continuations from an earlier session do nothing. */
  session = 0;
  /** The adapter, once it loaded; kept for the app session. */
  native: NativeStoreIap | null = null;
  /** The session's granted tokens; null until step 2 reads them, and after a close. */
  tokens: GrantedTokenSet | null = null;
  private readonly warned = new Set<ShopWarning>();

  constructor(readonly deps: ShopControllerDeps) {}

  isCurrent(session: number): boolean {
    return session === this.session;
  }

  setStoreError(): void {
    this.store.update({ connection: 'unavailable', unavailableReason: 'storeError' });
  }

  addPending(id: ShopProductId, showNotice: boolean): void {
    const state = this.store.getState();
    this.store.update({
      pending: withPending(state.pending, id),
      notice: showNotice ? { kind: 'pending', productId: id } : state.notice,
    });
  }

  removePending(id: ShopProductId): void {
    this.store.update({ pending: withoutPending(this.store.getState().pending, id) });
  }

  /** Best-effort: errors are ignored. */
  endConnection(native: NativeStoreIap): void {
    callSafely(() => native.endConnection()).catch(() => undefined);
  }

  warnOnce(warning: ShopWarning, detail: string): void {
    if (this.warned.has(warning)) {
      return;
    }
    this.warned.add(warning);
    try {
      this.deps.warn(SHOP_WARNINGS[warning], detail);
    } catch {
      // A failing logger must not break the Shop flow.
    }
  }
}
