import { DEFAULT_INTERSTITIAL_SETTINGS } from '@/ads/__fixtures__/ads-harness';
import { type InterstitialSettings, shouldShowInterstitial } from '@/ads/interstitial-policy';

const SECOND = 1000;
const NOW = 10_000_000;

function decide(
  overrides: Partial<{
    completedLevel: number;
    completedSinceLast: number;
    lastFullScreenAdAt: number | null;
    now: number;
    settings: InterstitialSettings;
  }>,
): boolean {
  return shouldShowInterstitial({
    completedLevel: 50,
    completedSinceLast: 10,
    lastFullScreenAdAt: null,
    now: NOW,
    settings: DEFAULT_INTERSTITIAL_SETTINGS,
    ...overrides,
  });
}

describe('shouldShowInterstitial (T1, AC-19)', () => {
  it('starts at the first interstitial level', () => {
    expect(decide({ completedLevel: 5 })).toBe(false);
    expect(decide({ completedLevel: 6 })).toBe(true);
  });

  it('needs N completed levels since the last interstitial', () => {
    expect(decide({ completedSinceLast: 2 })).toBe(false);
    expect(decide({ completedSinceLast: 3 })).toBe(true);
  });

  it('needs the minimum gap since the last full-screen ad', () => {
    expect(decide({ lastFullScreenAdAt: NOW - 179 * SECOND })).toBe(false);
    expect(decide({ lastFullScreenAdAt: NOW - 180 * SECOND })).toBe(true);
  });

  it('counts a clock that went backwards as too soon', () => {
    expect(decide({ lastFullScreenAdAt: NOW + SECOND })).toBe(false);
    const noGap = { ...DEFAULT_INTERSTITIAL_SETTINGS, interstitialMinSeconds: 0 };
    expect(decide({ lastFullScreenAdAt: NOW + 1, settings: noGap })).toBe(false);
  });

  it('passes with a minimum gap of 0, and with no full-screen ad yet', () => {
    const noGap = { ...DEFAULT_INTERSTITIAL_SETTINGS, interstitialMinSeconds: 0 };
    expect(decide({ lastFullScreenAdAt: NOW, settings: noGap })).toBe(true);
    expect(decide({ lastFullScreenAdAt: null })).toBe(true);
  });

  it('gives Table I session A', () => {
    const taps = [
      { level: 3, secondsSinceAd: null, shows: false },
      { level: 4, secondsSinceAd: null, shows: false },
      { level: 5, secondsSinceAd: null, shows: false },
      { level: 6, secondsSinceAd: null, shows: true },
      { level: 7, secondsSinceAd: 60, shows: false },
      { level: 8, secondsSinceAd: 120, shows: false },
      { level: 9, secondsSinceAd: 170, shows: false },
      { level: 10, secondsSinceAd: 230, shows: true },
    ];
    let completedSinceLast = 0;
    let lastFullScreenAdAt: number | null = null;
    const results = taps.map((tap) => {
      completedSinceLast += 1;
      const now = tap.secondsSinceAd === null ? NOW : NOW + tap.secondsSinceAd * SECOND;
      const shows = shouldShowInterstitial({
        completedLevel: tap.level,
        completedSinceLast,
        lastFullScreenAdAt,
        now,
        settings: DEFAULT_INTERSTITIAL_SETTINGS,
      });
      if (shows) {
        // OPENED: the count resets and the gap starts. Tap 4's ad opens at NOW.
        completedSinceLast = 0;
        lastFullScreenAdAt = now;
      }
      return shows;
    });
    expect(results).toEqual(taps.map((tap) => tap.shows));
  });

  it('gives Table I session B, from level 20', () => {
    const base = { now: NOW, lastFullScreenAdAt: null };
    expect(decide({ ...base, completedLevel: 20, completedSinceLast: 1 })).toBe(false);
    expect(decide({ ...base, completedLevel: 21, completedSinceLast: 2 })).toBe(false);
    expect(decide({ ...base, completedLevel: 22, completedSinceLast: 3 })).toBe(true);
    // A rewarded ad opened 100 s before tap 3: nothing until 180 s after it.
    const rewardedAt = NOW - 100 * SECOND;
    expect(
      decide({ completedLevel: 22, completedSinceLast: 3, lastFullScreenAdAt: rewardedAt }),
    ).toBe(false);
    expect(
      decide({
        completedLevel: 23,
        completedSinceLast: 4,
        lastFullScreenAdAt: rewardedAt,
        now: rewardedAt + 180 * SECOND,
      }),
    ).toBe(true);
  });
});
