import { areAdsEnabled, readAdsEnabled } from '@/ads/env';

describe('areAdsEnabled', () => {
  it.each(['true', 'TRUE', ' True '])('is on for %p', (raw) => {
    expect(areAdsEnabled(raw)).toBe(true);
  });

  it.each([undefined, '', 'false', '1', 'yes', 'on'])('is off for %p', (raw) => {
    expect(areAdsEnabled(raw)).toBe(false);
  });
});

describe('readAdsEnabled', () => {
  const saved = process.env.EXPO_PUBLIC_ADS_ENABLED;
  afterEach(() => {
    if (saved === undefined) {
      delete process.env.EXPO_PUBLIC_ADS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_ADS_ENABLED = saved;
    }
  });

  it('is off when the variable is not set', () => {
    delete process.env.EXPO_PUBLIC_ADS_ENABLED;
    expect(readAdsEnabled()).toBe(false);
  });

  it('reads the variable', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'true';
    expect(readAdsEnabled()).toBe(true);
  });
});
