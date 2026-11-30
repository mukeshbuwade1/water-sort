/**
 * Analytics: typed Firebase Analytics events and screen views, sent in the background with no
 * personal data. With native Firebase off (Expo Go, no `google-services.json`, iOS or web) every
 * call does nothing.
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
