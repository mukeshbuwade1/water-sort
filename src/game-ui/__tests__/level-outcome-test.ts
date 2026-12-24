import { getLevelConfig, type Tier } from '@/game';
import { type HelperBadge } from '@/game-ui/helper-bar-model';
import {
  completedAnnouncement,
  continueAccessibilityLabel,
  failedAnnouncement,
  failedAnnouncementWithOffer,
  getLevelReward,
  getStarRating,
  getWinCoins,
  rewardAccessibilityLabel,
  starsAccessibilityLabel,
  stuckAddBottleOption,
  stuckUndoOption,
} from '@/game-ui/level-outcome';
import { type StarRating } from '@/player/types';

describe('getStarRating (Table S)', () => {
  it.each<[number, StarRating]>([
    [0, 3],
    [1, 2],
    [2, 2],
    [3, 1],
    [4, 1],
    [25, 1],
  ])('%i helper uses earn %i stars', (helperUses, stars) => {
    expect(getStarRating(helperUses)).toBe(stars);
  });
});

describe('getLevelReward (Table R)', () => {
  it.each<[Tier, number, number]>([
    ['easy', 10, 20],
    ['medium', 15, 25],
    ['hard', 25, 35],
    ['pro', 40, 50],
  ])('%s pays %i, or %i on a bonus level', (tier, reward, bonusReward) => {
    expect(getLevelReward({ tier, isBonus: false })).toBe(reward);
    expect(getLevelReward({ tier, isBonus: true })).toBe(bonusReward);
  });

  it.each<[number, number]>([
    [1, 10],
    [10, 25],
    [50, 35],
    [51, 25],
    [60, 50],
    [101, 40],
  ])('level %i pays %i', (level, reward) => {
    expect(getLevelReward(getLevelConfig(level))).toBe(reward);
  });
});

describe('getWinCoins', () => {
  it.each([1, 10, 20, 51, 60, 101])('level %i pays its reward on the first clear only', (level) => {
    const config = getLevelConfig(level);
    expect(getWinCoins(config, false)).toBe(getLevelReward(config));
    expect(getWinCoins(config, true)).toBe(0);
  });
});

type OptionRow = [
  string,
  { badge: HelperBadge; accessibilityLabel: string; disabled: boolean; cost: number },
];

describe('stuckUndoOption (Table N)', () => {
  it.each<[{ canUndo: boolean; freeUndosUsed: number; coins: number }, ...OptionRow]>([
    [
      { canUndo: true, freeUndosUsed: 0, coins: 0 },
      'free undo with no coins',
      {
        badge: { text: '3 free', isPrice: false },
        accessibilityLabel: 'Undo, 3 free left',
        disabled: false,
        cost: 0,
      },
    ],
    [
      { canUndo: true, freeUndosUsed: 3, coins: 50 },
      'paid undo, affordable',
      {
        badge: { text: '50', isPrice: true },
        accessibilityLabel: 'Undo, 50 coins',
        disabled: false,
        cost: 50,
      },
    ],
    [
      { canUndo: true, freeUndosUsed: 3, coins: 49 },
      'paid undo, one coin short',
      {
        badge: { text: '50', isPrice: true },
        accessibilityLabel: 'Undo, 50 coins, not enough coins',
        disabled: true,
        cost: 50,
      },
    ],
    [
      { canUndo: false, freeUndosUsed: 0, coins: 500 },
      'nothing to undo',
      {
        badge: { text: '3 free', isPrice: false },
        accessibilityLabel: 'Undo, 3 free left',
        disabled: true,
        cost: 0,
      },
    ],
  ])('%o: %s', (input, _name, expected) => {
    expect(stuckUndoOption(input)).toEqual(expected);
  });
});

describe('stuckAddBottleOption (Table N): always an ad, never coins', () => {
  it.each<[{ canAddBottle: boolean; bottlesAdded: number }, ...OptionRow]>([
    [
      { canAddBottle: true, bottlesAdded: 0 },
      'not added yet',
      {
        badge: { text: 'Watch ad', isPrice: false },
        accessibilityLabel: 'Add Bottle, watch an ad',
        disabled: false,
        cost: 0,
      },
    ],
    [
      { canAddBottle: false, bottlesAdded: 1 },
      'already used',
      {
        badge: { text: 'Used', isPrice: false },
        accessibilityLabel: 'Add Bottle, used',
        disabled: true,
        cost: 0,
      },
    ],
  ])('%o: %s', (input, _name, expected) => {
    expect(stuckAddBottleOption(input)).toEqual(expected);
  });
});

describe('stuckUndoOption paid by a rewarded ad', () => {
  it('is enabled when short of coins, and costs none', () => {
    expect(stuckUndoOption({ canUndo: true, freeUndosUsed: 3, coins: 0, viaAd: true })).toEqual({
      badge: { text: 'Watch ad', isPrice: false },
      accessibilityLabel: 'Undo, watch an ad',
      disabled: false,
      cost: 0,
    });
  });
});

describe('level outcome strings (Table A)', () => {
  it.each<[string, string]>([
    [completedAnnouncement(3, 10), 'Level complete! 3 of 3 stars. You earned 10 coins.'],
    [completedAnnouncement(1, 1234), 'Level complete! 1 of 3 stars. You earned 1,234 coins.'],
    [completedAnnouncement(2, 0), 'Level complete! 2 of 3 stars.'],
    [failedAnnouncement('timeout'), "Time's up! Level failed. You lost 1 heart."],
    [failedAnnouncement('gaveUp'), 'Level failed. You lost 1 heart.'],
    [
      completedAnnouncement(3, 75, { winStreak: 5, coins: 50 }),
      'Level complete! 3 of 3 stars. You earned 75 coins. Win streak 5: 50 bonus coins.',
    ],
    [
      completedAnnouncement(3, 75, null, { kind: 'level', coins: 50, refillsHearts: false }),
      'Level complete! 3 of 3 stars. You earned 75 coins. Level chest: 50 coins.',
    ],
    [
      completedAnnouncement(
        3,
        125,
        { winStreak: 5, coins: 50 },
        { kind: 'level', coins: 50, refillsHearts: false },
      ),
      'Level complete! 3 of 3 stars. You earned 125 coins. Win streak 5: 50 bonus coins. Level chest: 50 coins.',
    ],
    [
      completedAnnouncement(2, 240, null, { kind: 'big', coins: 200, refillsHearts: true }),
      'Level complete! 2 of 3 stars. You earned 240 coins. Big chest: 200 coins and full hearts.',
    ],
    [
      failedAnnouncementWithOffer('timeout', { streak: 5, costCoins: 60 }),
      "Time's up! Level failed. You lost 1 heart. Keep your 5 win streak for 60 coins?",
    ],
    [failedAnnouncementWithOffer('gaveUp', null), 'Level failed. You lost 1 heart.'],
    [starsAccessibilityLabel(2), '2 of 3 stars'],
    [rewardAccessibilityLabel(25), 'You earned 25 coins'],
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });

  it('names the next level on CONTINUE, except on the last level', () => {
    expect(continueAccessibilityLabel(7)).toBe('Continue to level 8');
    expect(continueAccessibilityLabel(9998)).toBe('Continue to level 9999');
    expect(continueAccessibilityLabel(9999)).toBe('Continue');
  });
});
