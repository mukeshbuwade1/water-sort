import { useSyncExternalStore } from 'react';

import { getAdsState, subscribeAds } from '@/ads/ads';
import { rewardedStatusIn } from '@/ads/ads-store';
import { type FullScreenStatus } from '@/ads/types';

function selectIsFullScreenAdShowing(): boolean {
  return getAdsState().isFullScreenAdShowing;
}

function selectRewardedStatus(): FullScreenStatus {
  return rewardedStatusIn(getAdsState());
}

function selectIsPrivacyOptionsRequired(): boolean {
  return getAdsState().privacyOptionsRequired;
}

/** True while an interstitial or rewarded ad is on screen: the countdown and the music hold. */
export function useIsFullScreenAdShowing(): boolean {
  return useSyncExternalStore(
    subscribeAds,
    selectIsFullScreenAdShowing,
    selectIsFullScreenAdShowing,
  );
}

/**
 * The rewarded ad's status for the offers: `ready` or `showing` means an offer may show (disabled
 * while `showing`). It is `unavailable` whenever ads cannot be requested.
 */
export function useRewardedStatus(): FullScreenStatus {
  return useSyncExternalStore(subscribeAds, selectRewardedStatus, selectRewardedStatus);
}

/** True when Google's UMP says the player must be able to change their consent (Settings). */
export function useIsPrivacyOptionsRequired(): boolean {
  return useSyncExternalStore(
    subscribeAds,
    selectIsPrivacyOptionsRequired,
    selectIsPrivacyOptionsRequired,
  );
}
