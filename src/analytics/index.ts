/**
 * Analytics: typed Firebase Analytics events and screen views, sent in the background with no
 * personal data. With native Firebase off (Expo Go, no `google-services.json`, iOS or web) every
 * call does nothing.
 */
export { logEvent, logScreenView } from '@/analytics/analytics';
export {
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
  type RewardedPlacementParam,
  settingValueParam,
  type SettingValueParam,
  type ShopProductParam,
} from '@/analytics/events';
export { useScreenView } from '@/analytics/use-screen-view';
