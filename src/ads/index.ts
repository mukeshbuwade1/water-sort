/**
 * Ads (Android only): Google's UMP consent, then the Mobile Ads SDK, a banner on the game screen,
 * paced interstitials after COMPLETED! and the rewarded offers. When switched off for the build
 * (`ADS_ENABLED`), in Expo Go, on iOS and on web, or when consent does not allow ads, every call is
 * inert and no ad UI shows.
 */
export {
  ADS_ENABLED,
  continueWithInterstitial,
  ensureFullScreenAdsLoaded,
  showPrivacyOptions,
  showRewarded,
  startAds,
} from '@/ads/ads';
export { type FullScreenStatus, type RewardedPlacement, type RewardedRequest } from '@/ads/types';
export {
  useIsFullScreenAdShowing,
  useIsGatheringAdsConsent,
  useIsPrivacyOptionsRequired,
  useRewardedStatus,
} from '@/ads/use-ads';
export { type GameBannerHandle, useGameBanner } from '@/ads/use-game-banner';
