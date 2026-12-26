import { FULL_ENV } from '@/ads/__fixtures__/ads-harness';
import {
  type GoogleMobileAdsMock,
  mockGoogleMobileAds,
} from '@/ads/__fixtures__/google-mobile-ads-mock';
import { type AdsEnv } from '@/ads/env';
import type * as LoaderModule from '@/ads/load-mobile-ads.android';

/**
 * The Android adapter's consent half: Google's UMP form collects consent, and the player's choice
 * (not merely `canRequestAds`) goes to LevelPlay as its GDPR consent.
 */

jest.mock('expo', () => ({ isRunningInExpoGo: () => false }));

jest.mock('unity-levelplay-mediation', () => ({
  LevelPlayPrivacySettings: { setGDPRConsent: jest.fn(() => Promise.resolve()) },
  LevelPlayAdSize: { BANNER: { width: 320, height: 50 } },
  LevelPlayBannerAdView: function LevelPlayBannerAdView() {
    return null;
  },
}));

jest.mock('react-native-google-mobile-ads', () => mockGoogleMobileAds());

type LevelPlayMock = { LevelPlayPrivacySettings: { setGDPRConsent: jest.Mock } };

const ENV: AdsEnv = { ...FULL_ENV, EXPO_PUBLIC_LEVELPLAY_APP_KEY: '85460dcd' };

/** A fresh adapter, with fresh package mocks. */
function loadAdapter() {
  jest.resetModules();
  const { loadMobileAds } = jest.requireActual<typeof LoaderModule>(
    '@/ads/load-mobile-ads.android',
  );
  const result = loadMobileAds(ENV);
  if (result.native === null) {
    throw new Error(`expected an adapter, got ${result.reason}`);
  }
  return {
    native: result.native,
    lib: jest.requireMock<LevelPlayMock>('unity-levelplay-mediation'),
    consent: jest.requireMock<GoogleMobileAdsMock>('react-native-google-mobile-ads'),
  };
}

const REQUIRED = { canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' };
/** The player answered the form: `canRequestAds` is true whether they agreed or declined. */
const OBTAINED = { ...REQUIRED, status: 'OBTAINED' };

/** The three TCF purposes a personalised ad needs (1, 3 and 4), all agreed or all declined. */
const ALL_PURPOSES = {
  storeAndAccessInformationOnDevice: true,
  createAPersonalisedAdsProfile: true,
  selectPersonalisedAds: true,
};
const NO_PURPOSES = {
  storeAndAccessInformationOnDevice: false,
  createAPersonalisedAdsProfile: false,
  selectPersonalisedAds: false,
};

describe('the consent adapter (T8)', () => {
  it('passes the debug geography only when there is one', async () => {
    const { native, consent } = loadAdapter();
    consent.AdsConsent.gatherConsent.mockResolvedValue(REQUIRED);
    await native.gatherConsent('EEA');
    await native.gatherConsent('REGULATED_US_STATE');
    await native.gatherConsent(null);
    expect(consent.AdsConsent.gatherConsent.mock.calls).toEqual([
      [{ debugGeography: 1 }],
      [{ debugGeography: 3 }],
      [{}],
    ]);
  });

  it.each([
    ['REQUIRED', true],
    ['NOT_REQUIRED', false],
    ['UNKNOWN', false],
  ])('maps privacyOptionsRequirementStatus %p to %p', async (status, required) => {
    const { native, consent } = loadAdapter();
    const info = { canRequestAds: true, privacyOptionsRequirementStatus: status };
    consent.AdsConsent.gatherConsent.mockResolvedValue(info);
    consent.AdsConsent.getConsentInfo.mockResolvedValue(info);
    consent.AdsConsent.showPrivacyOptionsForm.mockResolvedValue({ ...info, canRequestAds: false });
    await expect(native.gatherConsent(null)).resolves.toEqual({
      canRequestAds: true,
      privacyOptionsRequired: required,
    });
    await expect(native.getConsentInfo()).resolves.toEqual({
      canRequestAds: true,
      privacyOptionsRequired: required,
    });
    await expect(native.showPrivacyOptionsForm()).resolves.toEqual({
      canRequestAds: false,
      privacyOptionsRequired: required,
    });
  });

  it('passes the consent on to LevelPlay as the GDPR consent', async () => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.getUserChoices.mockResolvedValue(ALL_PURPOSES);
    consent.AdsConsent.gatherConsent.mockResolvedValue(OBTAINED);
    await native.gatherConsent(null);
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(true);
    consent.AdsConsent.getUserChoices.mockResolvedValue(NO_PURPOSES);
    consent.AdsConsent.showPrivacyOptionsForm.mockResolvedValue(OBTAINED);
    await native.showPrivacyOptionsForm();
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(false);
  });

  it('passes no consent after "Do not consent", although ads may still be requested', async () => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.getUserChoices.mockResolvedValue(NO_PURPOSES);
    consent.AdsConsent.gatherConsent.mockResolvedValue(OBTAINED);
    await expect(native.gatherConsent(null)).resolves.toMatchObject({ canRequestAds: true });
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(false);
  });

  it.each([
    ['store and access only', { ...NO_PURPOSES, storeAndAccessInformationOnDevice: true }],
    ['no personalised ads profile', { ...ALL_PURPOSES, createAPersonalisedAdsProfile: false }],
    ['no personalised ad selection', { ...ALL_PURPOSES, selectPersonalisedAds: false }],
  ])('passes no consent when the player agreed to %s', async (_label, choices) => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.getUserChoices.mockResolvedValue(choices);
    consent.AdsConsent.gatherConsent.mockResolvedValue(OBTAINED);
    await native.gatherConsent(null);
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(false);
  });

  it.each([
    ['NOT_REQUIRED', true],
    ['REQUIRED', false],
    ['UNKNOWN', false],
  ])('passes %p as %p without reading the choices', async (status, expected) => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.gatherConsent.mockResolvedValue({ ...REQUIRED, status });
    await native.gatherConsent(null);
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(expected);
    expect(consent.AdsConsent.getUserChoices).not.toHaveBeenCalled();
  });

  it('passes consent when GDPR does not apply to an obtained consent', async () => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.getGdprApplies.mockResolvedValue(false);
    consent.AdsConsent.gatherConsent.mockResolvedValue(OBTAINED);
    await native.gatherConsent(null);
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(true);
    expect(consent.AdsConsent.getUserChoices).not.toHaveBeenCalled();
  });

  it('passes no consent when the choices cannot be read', async () => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.getUserChoices.mockRejectedValue(new Error('no TC string'));
    consent.AdsConsent.gatherConsent.mockResolvedValue(OBTAINED);
    await expect(native.gatherConsent(null)).resolves.toMatchObject({ canRequestAds: true });
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(false);
  });

  it('passes the cached consent on too, for the fallback when the form fails', async () => {
    const { native, lib, consent } = loadAdapter();
    consent.AdsConsent.getUserChoices.mockResolvedValue(ALL_PURPOSES);
    consent.AdsConsent.getConsentInfo.mockResolvedValue(OBTAINED);
    await native.getConsentInfo();
    expect(lib.LevelPlayPrivacySettings.setGDPRConsent).toHaveBeenLastCalledWith(true);
  });

  it('forwards rejections', async () => {
    const { native, consent } = loadAdapter();
    consent.AdsConsent.gatherConsent.mockRejectedValue(new Error('offline'));
    await expect(native.gatherConsent(null)).rejects.toThrow('offline');
  });
});
