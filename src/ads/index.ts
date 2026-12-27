/**
 * Ads (Android only): consent, then the Unity LevelPlay SDK, a banner under every screen,
 * paced interstitials after COMPLETED! and the rewarded offers. When switched off for the build
 * (`ADS_ENABLED`), in Expo Go, on iOS and on web, or when consent does not allow ads, every call is
 * inert and no ad UI shows.
 */
export {
  ADS_ENABLED,
  continueWithInterstitial,
  countCompletedLevel,
  PLAY_AD_WAIT_MS,
  ensureFullScreenAdsLoaded,
  getRewardedAvailability,
  retryRewardedAd,
  showPrivacyOptions,
  showRewarded,
  startAds,
  subscribeRewardedAvailability,
} from '@/ads/ads';
export {
  type BannerSlotOpener,
  createBannerSlotOpener,
  useHoldBannerSlot,
} from '@/ads/banner-slot-hold';
export { isAdServerReachable, isInternetReachable } from '@/ads/internet';
export {
  type FullScreenStatus,
  type RewardedAvailability,
  type RewardedPlacement,
  type RewardedRequest,
} from '@/ads/types';
export {
  useIsFullScreenAdShowing,
  useIsGatheringAdsConsent,
  useIsPrivacyOptionsRequired,
  useRewardedAvailability,
  useRewardedStatus,
} from '@/ads/use-ads';
export { type AppBannerHandle, useAppBanner } from '@/ads/use-app-banner';
