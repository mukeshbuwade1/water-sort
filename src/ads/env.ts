/** The raw ads environment variables the app reads (Table U), by variable name. */
export type AdsEnv = Readonly<{
  /** The LevelPlay app key (the app's Setup page in the LevelPlay dashboard). */
  EXPO_PUBLIC_LEVELPLAY_APP_KEY: string | undefined;
  /** LevelPlay ad unit IDs, one per format (Ad units in the LevelPlay dashboard). */
  EXPO_PUBLIC_LEVELPLAY_BANNER_ID: string | undefined;
  EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID: string | undefined;
  EXPO_PUBLIC_LEVELPLAY_REWARDED_ID: string | undefined;
  EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY: string | undefined;
}>;

/**
 * Whether this build shows ads at all: only when `EXPO_PUBLIC_ADS_ENABLED` is `true` (any case).
 * Off by default, so a release goes out without ads, consent form or ad requests until the ad
 * network is ready; development builds need it too, to see test ads.
 */
export function areAdsEnabled(raw: string | undefined): boolean {
  return raw?.trim().toLowerCase() === 'true';
}

/** Reads `EXPO_PUBLIC_ADS_ENABLED` (a static read, so Expo inlines it). */
export function readAdsEnabled(): boolean {
  return areAdsEnabled(process.env.EXPO_PUBLIC_ADS_ENABLED);
}

/**
 * Reads the ads environment variables. Expo inlines `EXPO_PUBLIC_` values at bundle time only for
 * static dot-notation reads, so each one is spelled out. This is the only file that reads them.
 */
export function readAdsEnv(): AdsEnv {
  return {
    EXPO_PUBLIC_LEVELPLAY_APP_KEY: process.env.EXPO_PUBLIC_LEVELPLAY_APP_KEY,
    EXPO_PUBLIC_LEVELPLAY_BANNER_ID: process.env.EXPO_PUBLIC_LEVELPLAY_BANNER_ID,
    EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID: process.env.EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID,
    EXPO_PUBLIC_LEVELPLAY_REWARDED_ID: process.env.EXPO_PUBLIC_LEVELPLAY_REWARDED_ID,
    EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY: process.env.EXPO_PUBLIC_ADS_CONSENT_DEBUG_GEOGRAPHY,
  };
}
