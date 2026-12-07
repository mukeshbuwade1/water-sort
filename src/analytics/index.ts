/**
 * Analytics: typed events and screen views, sent in the background with no personal data to
 * Firebase Analytics (off in Expo Go, without `google-services.json`, on iOS and on web) and to
 * Mixpanel (off without `EXPO_PUBLIC_MIXPANEL_TOKEN`). With both off every call does nothing.
 */
export { logEvent, logScreenView } from '@/analytics/analytics';
export {
  type AccountPlacementParam,
  adFailReasonParam,
  type AdFailReasonParam,
  type AdFormatParam,
  type AdPlacementParam,
  type AdStageParam,
  type AnalyticsEventArgs,
  type AnalyticsEventName,
  type AnalyticsEvents,
  type AnalyticsScreen,
  type CoinSpendItem,
  failReasonParam,
  type FailReasonParam,
  helperKindParam,
  type HelperKindParam,
  type PurchaseFailReasonParam,
  type RatePromptResultParam,
  type RewardedPlacementParam,
  settingValueParam,
  type SettingValueParam,
  type ShopProductParam,
  type SignInFailReasonParam,
  type SignInMethodParam,
  type SignInPromptResultParam,
  type SignInResultParam,
} from '@/analytics/events';
export { useScreenView } from '@/analytics/use-screen-view';
