import { DEFAULT_INTERSTITIAL_SETTINGS } from '@/ads/__fixtures__/ads-harness';
import { type InterstitialSettings, shouldShowInterstitial } from '@/ads/interstitial-policy';

const SECOND = 1000;
const NOW = 10_000_000;

function decide(
  overrides: Partial<{
    completedLevel: number;
    completedSinceLast: number;
    lastFullScreenAdAt: number | null;
    hadRewardedSinceLastBreak: boolean;
    now: number;
    settings: InterstitialSettings;
  }>,
): boolean {
  return shouldShowInterstitial({
    completedLevel: 50,
    completedSinceLast: 10,
    lastFullScreenAdAt: null,
    hadRewardedSinceLastBreak: false,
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
    expect(decide({ completedSinceLast: 1 })).toBe(false);
    expect(decide({ completedSinceLast: 2 })).toBe(true);
  });

  it('skips the break after a level in which the player watched a rewarded ad (T0.3)', () => {
    expect(decide({ hadRewardedSinceLastBreak: true })).toBe(false);
    expect(
      decide({ hadRewardedSinceLastBreak: true, lastFullScreenAdAt: NOW - 600 * SECOND }),
    ).toBe(false);
  });

  it('needs the minimum gap since the last full-screen ad', () => {
    expect(decide({ lastFullScreenAdAt: NOW - 89 * SECOND })).toBe(false);
    expect(decide({ lastFullScreenAdAt: NOW - 90 * SECOND })).toBe(true);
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
      { level: 3, atSecond: null, shows: false },
      { level: 4, atSecond: null, shows: false },
      { level: 5, atSecond: null, shows: false },
      { level: 6, atSecond: null, shows: true },
      { level: 7, atSecond: 60, shows: false },
      { level: 8, atSecond: 120, shows: true },
      { level: 9, atSecond: 170, shows: false },
      // Only 70 s after level 8's ad: too soon, so the count stays due.
      { level: 10, atSecond: 190, shows: false },
      { level: 11, atSecond: 230, shows: true },
      { level: 12, atSecond: 300, shows: false },
      { level: 13, atSecond: 360, shows: true },
    ];
    let completedSinceLast = 0;
    let lastFullScreenAdAt: number | null = null;
    const results = taps.map((tap) => {
      completedSinceLast += 1;
      const now = tap.atSecond === null ? NOW : NOW + tap.atSecond * SECOND;
      const shows = shouldShowInterstitial({
        completedLevel: tap.level,
        completedSinceLast,
        lastFullScreenAdAt,
        hadRewardedSinceLastBreak: false,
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
    expect(decide({ ...base, completedLevel: 21, completedSinceLast: 2 })).toBe(true);
    // A rewarded ad opened 60 s before tap 2: nothing until 90 s after it.
    const rewardedAt = NOW - 60 * SECOND;
    expect(
      decide({ completedLevel: 21, completedSinceLast: 2, lastFullScreenAdAt: rewardedAt }),
    ).toBe(false);
    expect(
      decide({
        completedLevel: 22,
        completedSinceLast: 3,
        lastFullScreenAdAt: rewardedAt,
        now: rewardedAt + 90 * SECOND,
      }),
    ).toBe(true);
  });
});
