import { useSyncExternalStore } from 'react';

import { getShopState, subscribeShop } from '@/shop/shop';
import { type ShopState } from '@/shop/types';

/** The Shop state; the snapshot object is replaced only when a value changes. */
export function useShopState(): ShopState {
  return useSyncExternalStore(subscribeShop, getShopState, getShopState);
}
