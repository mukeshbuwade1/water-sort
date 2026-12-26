import { useSyncExternalStore } from 'react';

import { getAdsState, subscribeAds } from '@/ads/ads';
import { rewardedStatusIn } from '@/ads/ads-store';
import { getIsGatheringConsent, subscribeConsentGathering } from '@/ads/consent-gathering';
import { type FullScreenStatus, type RewardedAvailability } from '@/ads/types';

function selectIsFullScreenAdShowing(): boolean {
  return getAdsState().isFullScreenAdShowing;
}

function selectRewardedStatus(): FullScreenStatus {
  return rewardedStatusIn(getAdsState());
}

function selectRewardedAvailability(): RewardedAvailability {
  return getAdsState().rewardedAvailability;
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

/** Whether a rewarded ad can show now, and if not, why not (`RewardedAvailability`). */
export function useRewardedAvailability(): RewardedAvailability {
  return useSyncExternalStore(subscribeAds, selectRewardedAvailability, selectRewardedAvailability);
}

/** True when Google's UMP says the player must be able to change their consent (Settings). */
export function useIsPrivacyOptionsRequired(): boolean {
  return useSyncExternalStore(
    subscribeAds,
    selectIsPrivacyOptionsRequired,
    selectIsPrivacyOptionsRequired,
  );
}

/**
 * True while this session's ads consent is being gathered (Google's UMP form may be on screen), so
 * Home's own pop-ups wait. With ads off it is never true.
 */
export function useIsGatheringAdsConsent(): boolean {
  return useSyncExternalStore(
    subscribeConsentGathering,
    getIsGatheringConsent,
    getIsGatheringConsent,
  );
}
