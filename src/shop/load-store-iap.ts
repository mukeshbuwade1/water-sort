import { type StoreIapLoad } from '@/shop/types';

/**
 * iOS and web (and Jest by default): purchases are Android only, so this build has no billing code
 * at all. Android uses `load-store-iap.android.ts`.
 */
export function loadStoreIap(): StoreIapLoad {
  return { native: null, reason: 'unsupportedPlatform' };
}
