import { useRef, useState, useSyncExternalStore } from 'react';

import { getBanner, reportBannerFailed, reportBannerLoaded, subscribeAds } from '@/ads/ads';
import { type BannerAdHandle } from '@/ads/types';
import { useNoAds } from '@/hooks/use-player';

/** The banner the game screen renders, with the callbacks its `BannerAd` reports to. */
export type GameBannerHandle = BannerAdHandle &
  Readonly<{
    onLoaded: () => void;
    onFailed: (reason: string | undefined) => void;
  }>;

/**
 * The game screen's banner, or null when it must not show: ads cannot be requested, the player has
 * No Ads (read live, so buying it removes the banner at once), the build has no banner unit ID, or
 * the banner failed to load during this mount. The first load of a mount logs `ad_shown` (refreshes
 * log nothing more); a failure logs `ad_failed` and collapses the slot until the next mount.
 */
export function useGameBanner(): GameBannerHandle | null {
  const noAds = useNoAds();
  const banner = useSyncExternalStore(subscribeAds, getBanner, getBanner);
  const [hasFailed, setHasFailed] = useState(false);
  const reportedRef = useRef({ loaded: false, failed: false });

  if (banner === null || noAds || hasFailed) {
    return null;
  }
  return {
    Component: banner.Component,
    size: banner.size,
    unitId: banner.unitId,
    onLoaded() {
      if (reportedRef.current.loaded) {
        return;
      }
      reportedRef.current.loaded = true;
      reportBannerLoaded();
    },
    onFailed(reason) {
      if (!reportedRef.current.failed) {
        reportedRef.current.failed = true;
        reportBannerFailed(reason);
      }
      setHasFailed(true);
    },
  };
}
