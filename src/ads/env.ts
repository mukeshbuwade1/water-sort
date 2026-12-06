/** The raw AdMob environment variables the app reads (Table U), by variable name. */
export type AdsEnv = Readonly<{
  EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID: string | undefined;
  EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: string | undefined;
  EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: string | undefined;
  EXPO_PUBLIC_ADMOB_CONSENT_DEBUG_GEOGRAPHY: string | undefined;
}>;

/**
 * Whether this build shows ads at all: only when `EXPO_PUBLIC_ADS_ENABLED` is `true` (any case).
 * Off by default, so a release goes out without ads, consent form or ad requests until AdMob is
 * ready; development builds need it too, to see Google's test ads.
 */
export function areAdsEnabled(raw: string | undefined): boolean {
  return raw?.trim().toLowerCase() === 'true';
}

/** Reads `EXPO_PUBLIC_ADS_ENABLED` (a static read, so Expo inlines it). */
export function readAdsEnabled(): boolean {
  return areAdsEnabled(process.env.EXPO_PUBLIC_ADS_ENABLED);
}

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
