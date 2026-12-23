import { type AdsEnv } from '@/ads/env';
import { type MobileAdsLoad } from '@/ads/types';

/**
 * iOS and web (and Jest by default): ads are Android only, so this build has no ads code at all.
 * Android uses `load-mobile-ads.android.ts`.
 */
export function loadMobileAds(_env: AdsEnv): MobileAdsLoad {
  return { native: null, reason: 'unsupportedPlatform' };
}
