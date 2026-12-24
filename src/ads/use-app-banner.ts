import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { getBanner, reportBannerFailed, reportBannerLoaded, subscribeAds } from '@/ads/ads';
import { type BannerAdHandle } from '@/ads/types';
import { useNoAds } from '@/hooks/use-player';

/** How long the banner stays hidden after each failed load in a row before it tries again. */
const RETRY_DELAYS_MS = [30_000, 60_000, 120_000, 300_000] as const;

/**
 * The app's banner and what its banner view reports. A view calls each callback at most once: on
 * its first load, or when it fails before anything loaded.
 */
export type AppBannerHandle = BannerAdHandle &
  Readonly<{
    onFirstLoad: () => void;
    onLoadFailed: (reason: string | undefined) => void;
  }>;

function retryDelayMs(failuresInARow: number): number {
  return RETRY_DELAYS_MS[Math.min(failuresInARow, RETRY_DELAYS_MS.length) - 1];
}

/**
 * The banner under every screen, or null when it must not show: ads cannot be requested, the player
 * has No Ads (read live, so buying it removes the banner at once), the build has no banner unit ID,
 * or its last load failed and it is waiting to try again. A first load logs `ad_shown`. A failure
 * logs `ad_failed` and hides the banner for 30 s, then 1, 2 and 5 minutes as failures repeat;
 * showing it again mounts a fresh banner view, which loads anew.
 */
export function useAppBanner(): AppBannerHandle | null {
  const noAds = useNoAds();
  const banner = useSyncExternalStore(subscribeAds, getBanner, getBanner);
  const [isWaitingToRetry, setIsWaitingToRetry] = useState(false);
  const failuresInARowRef = useRef(0);

  useEffect(() => {
    if (!isWaitingToRetry) {
      return;
    }
    const timer = setTimeout(
      () => setIsWaitingToRetry(false),
      retryDelayMs(failuresInARowRef.current),
    );
    return () => clearTimeout(timer);
  }, [isWaitingToRetry]);

  if (banner === null || noAds || isWaitingToRetry) {
    return null;
  }
  return {
    Component: banner.Component,
    size: banner.size,
    unitId: banner.unitId,
    onFirstLoad() {
      failuresInARowRef.current = 0;
      reportBannerLoaded();
    },
    onLoadFailed(reason) {
      failuresInARowRef.current += 1;
      reportBannerFailed(reason);
      setIsWaitingToRetry(true);
    },
  };
}
