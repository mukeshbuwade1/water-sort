import { DEFAULT_INTERSTITIAL_SETTINGS } from '@/ads/__fixtures__/ads-harness';
import {
  InterstitialPacing,
  isGapOver,
  NEW_PACING,
  pacingAfterWin,
  parsePacing,
  type SavedPacing,
} from '@/ads/interstitial-policy';

const SECOND = 1000;
const NOW = 10_000_000;
const settings = DEFAULT_INTERSTITIAL_SETTINGS;

function pacing(saved: SavedPacing[] = []) {
  return new InterstitialPacing((next) => saved.push(next));
}

describe('pacingAfterWin (T1, AC-19)', () => {
  const counted = { ...NEW_PACING, completedSinceLast: 9 };

  it('earns from the first interstitial level', () => {
    expect(pacingAfterWin(counted, 5, settings).isDue).toBe(false);
    expect(pacingAfterWin(counted, 6, settings).isDue).toBe(true);
  });

  it('needs N won levels since the last interstitial', () => {
    expect(pacingAfterWin(NEW_PACING, 50, settings).isDue).toBe(false);
    const one = { ...NEW_PACING, completedSinceLast: 1 };
    expect(pacingAfterWin(one, 50, settings).isDue).toBe(true);
  });

  it('earns nothing from a level with a rewarded ad, and keeps the count (T0.3)', () => {
    const next = pacingAfterWin({ ...counted, hadRewarded: true }, 50, settings);
    expect(next).toMatchObject({ isDue: false, hadRewarded: false, completedSinceLast: 10 });
  });
});

describe('isGapOver', () => {
  it('needs the minimum gap since the last full-screen ad', () => {
    expect(isGapOver(null, NOW, settings)).toBe(true);
    expect(isGapOver(NOW - 89 * SECOND, NOW, settings)).toBe(false);
    expect(isGapOver(NOW - 90 * SECOND, NOW, settings)).toBe(true);
  });

  it('counts a clock that went backwards as too soon', () => {
    expect(isGapOver(NOW + SECOND, NOW, settings)).toBe(false);
  });
});

describe('InterstitialPacing', () => {
  it('keeps an earned ad due until one opens', () => {
    const state = pacing();
    state.countWin(8, settings);
    state.countWin(9, settings);
    expect(state.takeBreak(NOW, settings)).toBe(true);
    expect(state.takeBreak(NOW, settings)).toBe(true);
    state.adOpened('interstitial', NOW);
    expect(state.takeBreak(NOW + 600 * SECOND, settings)).toBe(false);
  });

  it('is still due after the app restarts', () => {
    const saved: SavedPacing[] = [];
    const first = pacing(saved);
    first.countWin(8, settings);
    first.countWin(9, settings);
    const second = pacing();
    second.restore(parsePacing(JSON.stringify(saved.at(-1))));
    expect(second.takeBreak(NOW, settings)).toBe(true);
  });

  it('ignores a saved pacing that loads after a change', () => {
    const state = pacing();
    state.countWin(9, settings);
    state.restore({ ...NEW_PACING, isDue: true });
    expect(state.takeBreak(NOW, settings)).toBe(false);
  });

  it('skips the break after a rewarded ad', () => {
    const state = pacing();
    state.restore({ ...NEW_PACING, completedSinceLast: 2, isDue: true });
    state.adOpened('rewarded', NOW - 600 * SECOND);
    expect(state.takeBreak(NOW, settings)).toBe(false);
    expect(state.takeBreak(NOW, settings)).toBe(false);
  });
});

describe('parsePacing', () => {
  it('reads anything missing or invalid as a new pacing', () => {
    for (const json of [null, 'x', '[]', '{}', '{"completedSinceLast":"1"}']) {
      expect(parsePacing(json)).toEqual(NEW_PACING);
    }
  });
});
