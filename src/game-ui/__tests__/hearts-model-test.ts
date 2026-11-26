import {
  ALL_HEARTS_FULL_TEXT,
  getRefillState,
  HEARTS_PANEL_TITLE,
  HEARTS_READY_ANNOUNCEMENT,
  hasLifeToPlay,
  heartsCountText,
  heartsPillAccessibilityLabel,
  heartsReadyAccessibilityLabel,
  heartsStatusAccessibilityLabel,
  nextHeartAccessibilityLabel,
  REFILL_DONE_ANNOUNCEMENT,
  refillAccessibilityLabel,
  type RefillState,
  secondsUntilFull,
} from '@/game-ui/hearts-model';
import { requestOutOfHeartsPanel, takeOutOfHeartsRequest } from '@/game-ui/out-of-hearts-request';
import { LIFE_REGEN_MS, type LivesState, type LivesStatus } from '@/player/lives';

describe('hasLifeToPlay (Table L)', () => {
  it.each<[LivesState, number, boolean]>([
    [{ lives: 0, livesUpdatedAt: 0 }, 0, false],
    [{ lives: 0, livesUpdatedAt: 0 }, LIFE_REGEN_MS - 1, false],
    [{ lives: 0, livesUpdatedAt: 0 }, LIFE_REGEN_MS, true],
    [{ lives: 1, livesUpdatedAt: 0 }, 0, true],
  ])('%o at %i: %s', (state, now, expected) => {
    expect(hasLifeToPlay(state, now)).toBe(expected);
  });
});

describe('getRefillState (Table L)', () => {
  it.each<[LivesStatus, number, RefillState]>([
    [{ lives: 0, nextLifeInMs: 1000 }, 150, 'affordable'],
    [{ lives: 0, nextLifeInMs: 1000 }, 149, 'short'],
    [{ lives: 3, nextLifeInMs: 5 }, 1000, 'affordable'],
    [{ lives: 5, nextLifeInMs: null }, 1000, 'full'],
  ])('%o with %i coins: %s', (status, coins, expected) => {
    expect(getRefillState(status, coins)).toBe(expected);
  });
});

describe('hearts strings (Table A)', () => {
  it.each<[string, string]>([
    [nextHeartAccessibilityLabel(754), 'No hearts left. Next heart in 12 minutes 34 seconds'],
    [refillAccessibilityLabel('affordable'), 'Refill all hearts for 150 coins'],
    [refillAccessibilityLabel('short'), 'Refill all hearts for 150 coins, not enough coins'],
    [heartsReadyAccessibilityLabel(1), 'Hearts: 1. You can play again'],
    [HEARTS_READY_ANNOUNCEMENT, 'You have a heart. You can play again.'],
    [REFILL_DONE_ANNOUNCEMENT, 'Hearts refilled.'],
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe('heartsPillAccessibilityLabel (Table P)', () => {
  it.each<[number, number | null, string]>([
    [5, null, 'Hearts: 5 of 5, full'],
    [3, 754, 'Hearts: 3 of 5, next heart in 12 minutes'],
    [0, 1200, 'Hearts: 0 of 5, next heart in 20 minutes'],
    [4, 119, 'Hearts: 4 of 5, next heart in 1 minute'],
    [4, 60, 'Hearts: 4 of 5, next heart in 1 minute'],
    [4, 59, 'Hearts: 4 of 5, next heart in less than a minute'],
  ])('%i hearts, next in %p: %s', (lives, nextLifeInSeconds, expected) => {
    expect(heartsPillAccessibilityLabel(lives, nextLifeInSeconds)).toBe(expected);
  });
});

describe('secondsUntilFull (Table H)', () => {
  it.each<[number, number | null, number | null]>([
    [5, null, null],
    [4, 30, 30],
    [3, 754, 1954],
    [1, 1200, 4800],
    [0, 1200, 6000],
  ])('%i hearts, next in %p: %p', (lives, nextLifeInSeconds, expected) => {
    expect(secondsUntilFull(lives, nextLifeInSeconds)).toBe(expected);
  });
});

describe('HEARTS panel strings (Table H)', () => {
  it.each<[string, string]>([
    [heartsCountText(3), '3 OF 5 HEARTS'],
    [heartsStatusAccessibilityLabel(5, null), 'Hearts: 5 of 5. All hearts are full'],
    [
      heartsStatusAccessibilityLabel(3, 754),
      'Hearts: 3 of 5. Next heart in 12 minutes 34 seconds. All hearts full in 32 minutes 34 seconds',
    ],
    [
      heartsStatusAccessibilityLabel(4, 30),
      'Hearts: 4 of 5. Next heart in 0 minutes 30 seconds. All hearts full in 0 minutes 30 seconds',
    ],
    [HEARTS_PANEL_TITLE, 'HEARTS'],
    [ALL_HEARTS_FULL_TEXT, 'All hearts are full'],
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe('out-of-hearts request', () => {
  it('is taken once per request', () => {
    expect(takeOutOfHeartsRequest()).toBe(false);
    requestOutOfHeartsPanel();
    expect(takeOutOfHeartsRequest()).toBe(true);
    expect(takeOutOfHeartsRequest()).toBe(false);
  });
});
