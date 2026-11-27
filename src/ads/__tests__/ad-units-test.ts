import { EMPTY_ENV, TEST_UNIT_IDS } from '@/ads/__fixtures__/ads-harness';
import { parseConsentDebugGeography, resolveAdUnitIds } from '@/ads/ad-units';
import { type AdsEnv } from '@/ads/env';

const VALID_ENV: AdsEnv = {
  ...EMPTY_ENV,
  EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID: ' ca-app-pub-1234567890123456/1111111111 ',
  EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: 'ca-app-pub-1234567890123456/2222222222',
  EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: 'ca-app-pub-1234567890123456/3333333333',
};

describe('resolveAdUnitIds (T7, AC-8)', () => {
  it('gives development builds the test IDs, even with env values set', () => {
    expect(resolveAdUnitIds({ isDev: true, env: VALID_ENV, testUnitIds: TEST_UNIT_IDS })).toEqual({
      ids: TEST_UNIT_IDS,
      invalidVariables: [],
    });
    expect(resolveAdUnitIds({ isDev: true, env: EMPTY_ENV, testUnitIds: TEST_UNIT_IDS })).toEqual({
      ids: TEST_UNIT_IDS,
      invalidVariables: [],
    });
  });

  it('gives release builds the valid, trimmed env values', () => {
    expect(resolveAdUnitIds({ isDev: false, env: VALID_ENV, testUnitIds: TEST_UNIT_IDS })).toEqual({
      ids: {
        banner: 'ca-app-pub-1234567890123456/1111111111',
        interstitial: 'ca-app-pub-1234567890123456/2222222222',
        rewarded: 'ca-app-pub-1234567890123456/3333333333',
      },
      invalidVariables: [],
    });
  });

  it('turns a missing or malformed ID off in a release build, never using a test ID', () => {
    const env: AdsEnv = {
      ...VALID_ENV,
      EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID: undefined,
      EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID: 'ca-app-pub-3940256099942544~3347511713',
    };
    expect(resolveAdUnitIds({ isDev: false, env, testUnitIds: TEST_UNIT_IDS })).toEqual({
      ids: {
        banner: null,
        interstitial: 'ca-app-pub-1234567890123456/2222222222',
        rewarded: null,
      },
      invalidVariables: [
        'EXPO_PUBLIC_ADMOB_ANDROID_BANNER_ID',
        'EXPO_PUBLIC_ADMOB_ANDROID_REWARDED_ID',
      ],
    });
  });

  it.each(['', '   ', 'ca-app-pub-123/456', 'abc', 'ca-app-pub-1234567890123456/12345678901'])(
    'rejects %p',
    (value) => {
      const env = { ...VALID_ENV, EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID: value };
      const { ids, invalidVariables } = resolveAdUnitIds({
        isDev: false,
        env,
        testUnitIds: TEST_UNIT_IDS,
      });
      expect(ids.interstitial).toBeNull();
      expect(invalidVariables).toEqual(['EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL_ID']);
    },
  );
});

describe('parseConsentDebugGeography (T7, AC-9)', () => {
  it.each([
    ['EEA', 'EEA'],
    ['REGULATED_US_STATE', 'REGULATED_US_STATE'],
    ['OTHER', 'OTHER'],
    ['eea', 'EEA'],
    [' regulated_us_state ', 'REGULATED_US_STATE'],
    ['Other', 'OTHER'],
  ])('reads %p as %p', (raw, expected) => {
    expect(parseConsentDebugGeography(raw)).toBe(expected);
  });

  it.each([undefined, '', '  ', 'NOT_EEA', 'DISABLED', 'EU', 'eea1'])('ignores %p', (raw) => {
    expect(parseConsentDebugGeography(raw)).toBeNull();
  });
});
