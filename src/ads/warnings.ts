/**
 * The ads developer warnings (Table W). Each is logged at most once per app session, with a detail
 * that is only a reason, an error code or variable names: never an ad unit ID, a consent value, an
 * error object or a raw error message. Full-screen load failures and no-fill are routine and never
 * warned; the banner's first failure is, since it is the only sign of a banner that never fills.
 */
export const ADS_WARNINGS = {
  /**
   * AD1: the ads module is unavailable; detail: `disabled`, `notConfigured`, `expoGo`,
   * `unsupportedPlatform` or `loadFailed`.
   */
  unavailable:
    'Ads are off in this build (switched off with EXPO_PUBLIC_ADS_ENABLED, no valid EXPO_PUBLIC_LEVELPLAY_APP_KEY, Expo Go, not Android, or the ads module failed to load), so the game shows no ads.',
  /** AD2: `gatherConsent` rejected; detail: the error code, or `unknown`. */
  consentFailed:
    'Ad consent could not be gathered; using the consent saved by an earlier session, if any.',
  /** AD3: `initialize()` rejected; detail: the error code, or `unknown`. */
  initializeFailed: 'The ads SDK could not start, so the game shows no ads this session.',
  /** AD4: a release build lacks a valid ad unit ID; detail: the variable names, comma-separated. */
  invalidAdUnitIds:
    'Some LevelPlay ad unit IDs are missing or invalid in this build, so those ads are off.',
  /** AD5: `showPrivacyOptionsForm` rejected; detail: the error code, or `unknown`. */
  privacyOptionsFailed: 'The privacy options form could not be shown.',
  /**
   * AD6: the banner failed to load before showing anything; detail: `no-fill`, `network-error`,
   * `timeout` or LevelPlay's error code.
   */
  bannerFailed:
    'The banner could not load, so it hides and tries again later. no-fill usually means the LevelPlay banner ad unit has no ad network instance yet.',
} as const;

export type AdsWarning = keyof typeof ADS_WARNINGS;
