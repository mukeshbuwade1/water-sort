import { SHOP_PRODUCT_IDS, type ShopProductId } from '@/constants/shop';
import { type ShopState } from '@/shop/types';

type Prices = ShopState['prices'];

/** Before the Shop is first shown: nothing loaded, nothing in flight, no notice. */
export const INITIAL_SHOP_STATE: ShopState = Object.freeze({
  connection: 'idle',
  unavailableReason: null,
  prices: Object.freeze({}),
  purchasing: null,
  pending: Object.freeze([]),
  restoring: false,
  notice: null,
});

const STATE_KEYS = Object.keys(INITIAL_SHOP_STATE) as readonly (keyof ShopState)[];

function samePrices(a: Prices, b: Prices): boolean {
  return SHOP_PRODUCT_IDS.every((id) => a[id] === b[id]);
}

function sameIds(a: readonly ShopProductId[], b: readonly ShopProductId[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

/** `pending` with `id` added once, kept in `SHOP_PRODUCT_IDS` order. */
export function withPending(
  pending: readonly ShopProductId[],
  id: ShopProductId,
): readonly ShopProductId[] {
  return SHOP_PRODUCT_IDS.filter((candidate) => candidate === id || pending.includes(candidate));
}

export function withoutPending(
  pending: readonly ShopProductId[],
  id: ShopProductId,
): readonly ShopProductId[] {
  return pending.filter((candidate) => candidate !== id);
}

/** The products the store has not given a price for, in `SHOP_PRODUCT_IDS` order. */
export function missingPriceIds(prices: Prices): ShopProductId[] {
  return SHOP_PRODUCT_IDS.filter((id) => prices[id] === undefined);
}

/** AC-11's guard, apart from the No Ads ownership check. */
export function canStartPurchase(state: ShopState, id: ShopProductId): boolean {
  return (
    state.connection === 'ready' &&
    state.prices[id] !== undefined &&
    state.purchasing === null &&
    !state.restoring &&
    !state.pending.includes(id)
  );
}

export type ShopStore = {
  getState(): ShopState;
  subscribe(listener: () => void): () => void;
  /** Merges `patch`; the snapshot (and `prices` and `pending`) is replaced only on a change. */
  update(patch: Partial<ShopState>): void;
  reset(): void;
};

/** An external store for `useSyncExternalStore`. Listeners never throw into the caller. */
export function createShopStore(): ShopStore {
  let state = INITIAL_SHOP_STATE;
  const listeners = new Set<() => void>();

  function publish(next: ShopState): void {
    if (STATE_KEYS.every((key) => next[key] === state[key])) {
      return;
    }
    state = Object.freeze(next);
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch {
        // A failing subscriber must not break the Shop flow.
      }
    }
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update(patch) {
      const merged = { ...state, ...patch };
      publish({
        ...merged,
        prices: samePrices(merged.prices, state.prices)
          ? state.prices
          : Object.freeze({ ...merged.prices }),
        pending: sameIds(merged.pending, state.pending)
          ? state.pending
          : Object.freeze([...merged.pending]),
      });
    },
    reset() {
      publish(INITIAL_SHOP_STATE);
    },
  };
}
