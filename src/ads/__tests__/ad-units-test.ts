import { EMPTY_ENV, FULL_ENV, UNIT_IDS } from '@/ads/__fixtures__/ads-harness';
import { parseConsentDebugGeography, resolveAdUnitIds, resolveAppKey } from '@/ads/ad-units';
import { type AdsEnv } from '@/ads/env';

const APP_KEY = '85460dcd';

describe('resolveAdUnitIds (T7, AC-8)', () => {
  it('gives every build the valid, trimmed env values', () => {
    const env: AdsEnv = { ...FULL_ENV, EXPO_PUBLIC_LEVELPLAY_BANNER_ID: ` ${UNIT_IDS.banner} ` };
    expect(resolveAdUnitIds(env)).toEqual({ ids: UNIT_IDS, invalidVariables: [] });
  });

  it('accepts upper and lower case letters and digits', () => {
    const env: AdsEnv = { ...FULL_ENV, EXPO_PUBLIC_LEVELPLAY_BANNER_ID: 'ABcdEF0123456789' };
    expect(resolveAdUnitIds(env).ids.banner).toBe('ABcdEF0123456789');
  });

  it('turns a missing or malformed ID off, never inventing one', () => {
    const env: AdsEnv = {
      ...FULL_ENV,
      EXPO_PUBLIC_LEVELPLAY_BANNER_ID: undefined,
      EXPO_PUBLIC_LEVELPLAY_REWARDED_ID: 'ca-app-pub-3940256099942544~3347511713',
    };
    expect(resolveAdUnitIds(env)).toEqual({
      ids: { banner: null, interstitial: UNIT_IDS.interstitial, rewarded: null },
      invalidVariables: ['EXPO_PUBLIC_LEVELPLAY_BANNER_ID', 'EXPO_PUBLIC_LEVELPLAY_REWARDED_ID'],
    });
  });

  it('turns every format off with an empty env', () => {
    expect(resolveAdUnitIds(EMPTY_ENV).ids).toEqual({
      banner: null,
      interstitial: null,
      rewarded: null,
    });
  });

  it.each([
    '',
    '   ',
    'abc',
    'a'.repeat(33),
    'has space1',
    'ca-app-pub-1234567890123456/1234567890',
  ])('rejects %p', (value) => {
    const env = { ...FULL_ENV, EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID: value };
    const { ids, invalidVariables } = resolveAdUnitIds(env);
    expect(ids.interstitial).toBeNull();
    expect(invalidVariables).toEqual(['EXPO_PUBLIC_LEVELPLAY_INTERSTITIAL_ID']);
  });
});

describe('resolveAppKey', () => {
  it('returns a long enough key, trimmed', () => {
    expect(resolveAppKey({ ...EMPTY_ENV, EXPO_PUBLIC_LEVELPLAY_APP_KEY: ` ${APP_KEY} ` })).toBe(
      APP_KEY,
    );
  });

  it.each([undefined, '', '  ', 'short', 'has spaces', 'a$b$c$d$'])('rejects %p', (raw) => {
    expect(resolveAppKey({ ...EMPTY_ENV, EXPO_PUBLIC_LEVELPLAY_APP_KEY: raw })).toBeNull();
  });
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
