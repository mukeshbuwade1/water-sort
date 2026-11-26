import {
  getRefillState,
  HEARTS_READY_ANNOUNCEMENT,
  hasLifeToPlay,
  heartsReadyAccessibilityLabel,
  nextHeartAccessibilityLabel,
  REFILL_DONE_ANNOUNCEMENT,
  refillAccessibilityLabel,
  type RefillState,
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

describe('out-of-hearts request', () => {
  it('is taken once per request', () => {
    expect(takeOutOfHeartsRequest()).toBe(false);
    requestOutOfHeartsPanel();
    expect(takeOutOfHeartsRequest()).toBe(true);
    expect(takeOutOfHeartsRequest()).toBe(false);
  });
});
