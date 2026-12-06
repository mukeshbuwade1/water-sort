import { completedAnnouncement, failedAnnouncementWithOffer } from '@/game-ui/level-outcome';
import {
  completedStreakSuffix,
  failedStreakOfferSuffix,
  isStreakShown,
  planStreakFailure,
  shouldCountStreakWin,
  streakBonusLabel,
  streakBonusText,
  streakCounterLabel,
  type StreakFailurePlan,
  streakKeptAnnouncement,
  type StreakSaverStatus,
  streakSaverView,
  streakValueText,
} from '@/game-ui/win-streak-model';
import { type StreakSaverSettings } from '@/rewards/streak-saver';

/** The default saver: offered from a streak of 3, for 60 coins. */
const DEFAULT_SAVER: StreakSaverSettings = { streakSaverMinStreak: 3, streakSaverCostCoins: 60 };

describe('shouldCountStreakWin (Table W)', () => {
  it.each<[string, boolean, boolean, boolean]>([
    ['W1', false, true, true],
    ['W2', true, true, false],
    ['W3', false, false, false],
    ['W4', true, false, false],
  ])('%s: isReplay %s, isAccepted %s gives %s', (_row, isReplay, isAccepted, expected) => {
    expect(shouldCountStreakWin({ isReplay, isAccepted })).toBe(expected);
  });
});

describe('planStreakFailure (Table F)', () => {
  /** The saver from a streak of 5, for 100 coins (F9, F10), and from a streak of 1 (F11). */
  const MIN_5: StreakSaverSettings = { streakSaverMinStreak: 5, streakSaverCostCoins: 100 };
  const MIN_1: StreakSaverSettings = { streakSaverMinStreak: 1, streakSaverCostCoins: 60 };

  type FailureRow = {
    row: string;
    isReplay: boolean;
    winStreak: number;
    coins: number;
    settings: StreakSaverSettings;
    plan: StreakFailurePlan;
  };

  it.each<FailureRow>([
    {
      row: 'F1',
      isReplay: false,
      winStreak: 0,
      coins: 500,
      settings: DEFAULT_SAVER,
      plan: { kind: 'none' },
    },
    {
      row: 'F2',
      isReplay: false,
      winStreak: 1,
      coins: 500,
      settings: DEFAULT_SAVER,
      plan: { kind: 'lose', streak: 1 },
    },
    {
      row: 'F3',
      isReplay: false,
      winStreak: 2,
      coins: 500,
      settings: DEFAULT_SAVER,
      plan: { kind: 'lose', streak: 2 },
    },
    {
      row: 'F4',
      isReplay: false,
      winStreak: 3,
      coins: 60,
      settings: DEFAULT_SAVER,
      plan: { kind: 'offer', streak: 3, costCoins: 60 },
    },
    {
      row: 'F5',
      isReplay: false,
      winStreak: 3,
      coins: 59,
      settings: DEFAULT_SAVER,
      plan: { kind: 'offer', streak: 3, costCoins: 60 },
    },
    {
      row: 'F6',
      isReplay: false,
      winStreak: 12,
      coins: 0,
      settings: DEFAULT_SAVER,
      plan: { kind: 'offer', streak: 12, costCoins: 60 },
    },
    {
      row: 'F7',
      isReplay: true,
      winStreak: 12,
      coins: 500,
      settings: DEFAULT_SAVER,
      plan: { kind: 'none' },
    },
    {
      row: 'F8',
      isReplay: true,
      winStreak: 0,
      coins: 500,
      settings: DEFAULT_SAVER,
      plan: { kind: 'none' },
    },
    {
      row: 'F9',
      isReplay: false,
      winStreak: 4,
      coins: 500,
      settings: MIN_5,
      plan: { kind: 'lose', streak: 4 },
    },
    {
      row: 'F10',
      isReplay: false,
      winStreak: 5,
      coins: 100,
      settings: MIN_5,
      plan: { kind: 'offer', streak: 5, costCoins: 100 },
    },
    {
      row: 'F11',
      isReplay: false,
      winStreak: 1,
      coins: 0,
      settings: MIN_1,
      plan: { kind: 'offer', streak: 1, costCoins: 60 },
    },
  ])('$row', ({ isReplay, winStreak, coins, settings, plan }) => {
    expect(planStreakFailure({ isReplay, winStreak, coins, settings })).toEqual(plan);
  });
});

describe('streakSaverView (Table B)', () => {
  const SHARED = {
    promptText: 'KEEP YOUR 5 WIN STREAK?',
    promptLabel: 'Keep your 5 win streak for 60 coins?',
    priceText: '60',
    keptText: 'STREAK KEPT!',
    keptLabel: 'Win streak kept: 5 wins',
  };
  const KEEP = {
    kind: 'keep',
    variant: 'green',
    icon: 'fire',
    label: 'KEEP STREAK',
    accessibilityLabel: 'Keep streak for 60 coins',
  };
  const GET_COINS = {
    kind: 'getCoins',
    variant: 'violet',
    icon: 'storefront',
    label: 'GET COINS',
    accessibilityLabel: 'Get coins in the Shop. Keeping your streak costs 60 coins.',
  };

  it.each<[string, StreakSaverStatus, number, object | null]>([
    ['B1', 'offered', 60, KEEP],
    ['B2', 'offered', 1000, KEEP],
    ['B3', 'offered', 59, GET_COINS],
    ['B4', 'offered', 0, GET_COINS],
    ['B5', 'kept', 0, null],
  ])('%s: %s with %i coins', (_row, status, coins, button) => {
    expect(streakSaverView({ streak: 5, costCoins: 60, status, coins })).toEqual({
      ...SHARED,
      button,
    });
  });

  it('B6: says coin and win for 1', () => {
    expect(streakSaverView({ streak: 1, costCoins: 1, status: 'offered', coins: 1 })).toEqual({
      promptText: 'KEEP YOUR 1 WIN STREAK?',
      promptLabel: 'Keep your 1 win streak for 1 coin?',
      priceText: '1',
      button: { ...KEEP, accessibilityLabel: 'Keep streak for 1 coin' },
      keptText: 'STREAK KEPT!',
      keptLabel: 'Win streak kept: 1 win',
    });
  });

  it('groups a long streak and abbreviates a big price', () => {
    const view = streakSaverView({ streak: 1000, costCoins: 10000, status: 'offered', coins: 0 });
    expect(view.promptText).toBe('KEEP YOUR 1,000 WIN STREAK?');
    expect(view.promptLabel).toBe('Keep your 1,000 win streak for 10,000 coins?');
    expect(view.priceText).toBe('10K');
    expect(view.button?.accessibilityLabel).toBe(
      'Get coins in the Shop. Keeping your streak costs 10,000 coins.',
    );
  });
});

describe('streak strings (Table L)', () => {
  it.each<[string, string]>([
    [streakValueText(5), '5'],
    [streakValueText(9999), '9,999'],
    [streakValueText(12345), '12K'],
    [streakCounterLabel(1), 'Win streak: 1 win'],
    [streakCounterLabel(5), 'Win streak: 5 wins'],
    [streakCounterLabel(12345), 'Win streak: 12,345 wins'],
    [streakBonusText({ winStreak: 5, coins: 50 }), 'WIN STREAK x5! +50'],
    [streakBonusText({ winStreak: 1000, coins: 10000 }), 'WIN STREAK x1,000! +10,000'],
    [streakBonusLabel({ winStreak: 5, coins: 50 }), 'Win streak 5: 50 bonus coins'],
    [streakBonusLabel({ winStreak: 15, coins: 1 }), 'Win streak 15: 1 bonus coin'],
    [
      streakKeptAnnouncement({ streak: 5, costCoins: 60 }),
      'Win streak kept: 5 wins. 60 coins spent.',
    ],
    [streakKeptAnnouncement({ streak: 1, costCoins: 1 }), 'Win streak kept: 1 win. 1 coin spent.'],
    [completedStreakSuffix({ winStreak: 5, coins: 50 }), ' Win streak 5: 50 bonus coins.'],
    [
      failedStreakOfferSuffix({ streak: 5, costCoins: 60 }),
      ' Keep your 5 win streak for 60 coins?',
    ],
  ])('%s', (actual, expected) => {
    expect(actual).toBe(expected);
  });

  it.each<[number, boolean]>([
    [0, false],
    [1, true],
    [12345, true],
    [-1, false],
    [1.5, false],
    [Number.NaN, false],
  ])('isStreakShown(%d) is %s', (winStreak, expected) => {
    expect(isStreakShown(winStreak)).toBe(expected);
  });
});

describe('result announcements with the streak (AC-5)', () => {
  it('adds the bonus to a completed announcement, with the total paid', () => {
    expect(completedAnnouncement(3, 75, { winStreak: 5, coins: 50 })).toBe(
      'Level complete! 3 of 3 stars. You earned 75 coins. Win streak 5: 50 bonus coins.',
    );
  });

  it('keeps the completed announcement as it was without a bonus', () => {
    expect(completedAnnouncement(3, 25, null)).toBe(
      'Level complete! 3 of 3 stars. You earned 25 coins.',
    );
    expect(completedAnnouncement(3, 25)).toBe('Level complete! 3 of 3 stars. You earned 25 coins.');
  });

  it('adds a pending saver offer to the failed announcement', () => {
    expect(failedAnnouncementWithOffer('timeout', { streak: 5, costCoins: 60 })).toBe(
      "Time's up! Level failed. You lost 1 heart. Keep your 5 win streak for 60 coins?",
    );
  });

  it('keeps the failed announcement as it was without an offer', () => {
    expect(failedAnnouncementWithOffer('gaveUp', null)).toBe('Level failed. You lost 1 heart.');
    expect(failedAnnouncementWithOffer('timeout', null)).toBe(
      "Time's up! Level failed. You lost 1 heart.",
    );
  });
});
