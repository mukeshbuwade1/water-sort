/**
 * A fake `react-native-google-mobile-ads`, for the Android ads adapter's tests: only the consent
 * part the adapter uses. Its name starts with `mock`, so a `jest.mock` factory may call it; each
 * `jest.resetModules()` then gets fresh mocks.
 */

type ConsentMethod =
  | 'gatherConsent'
  | 'getConsentInfo'
  | 'showPrivacyOptionsForm'
  | 'getGdprApplies'
  | 'getUserChoices';

/** The fake package, as a test reads it back with `jest.requireMock`. */
export type GoogleMobileAdsMock = { AdsConsent: Record<ConsentMethod, jest.Mock> };

export function mockGoogleMobileAds() {
  return {
    AdsConsent: {
      gatherConsent: jest.fn(),
      getConsentInfo: jest.fn(),
      showPrivacyOptionsForm: jest.fn(),
      getGdprApplies: jest.fn(() => Promise.resolve(true)),
      getUserChoices: jest.fn(),
    },
    AdsConsentDebugGeography: { DISABLED: 0, EEA: 1, NOT_EEA: 2, REGULATED_US_STATE: 3, OTHER: 4 },
    AdsConsentStatus: {
      UNKNOWN: 'UNKNOWN',
      REQUIRED: 'REQUIRED',
      NOT_REQUIRED: 'NOT_REQUIRED',
      OBTAINED: 'OBTAINED',
    },
    AdsConsentPrivacyOptionsRequirementStatus: {
      UNKNOWN: 'UNKNOWN',
      REQUIRED: 'REQUIRED',
      NOT_REQUIRED: 'NOT_REQUIRED',
    },
  };
}
