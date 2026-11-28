/** The raw AdMob environment variables the app reads (Table U), by variable name. */
export type AdsEnv = Readonly<{
  EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID: string | undefined;
  EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: string | undefined;
  EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: string | undefined;
  EXPO_PUBLIC_ADMOB_CONSENT_DEBUG_GEOGRAPHY: string | undefined;
}>;

/**
 * Reads the AdMob environment variables. Expo inlines `EXPO_PUBLIC_` values at bundle time only
 * for static dot-notation reads, so each one is spelled out. This is the only file that reads them;
 * the app ID is read by `app.config.ts` at build time instead.
 */
export function readAdsEnv(): AdsEnv {
  return {
    EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID: process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID,
    EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID:
      process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID,
    EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID,
    EXPO_PUBLIC_ADMOB_CONSENT_DEBUG_GEOGRAPHY:
      process.env.EXPO_PUBLIC_ADMOB_CONSENT_DEBUG_GEOGRAPHY,
  };
}
