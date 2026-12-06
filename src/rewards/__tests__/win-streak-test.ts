import { DEFAULT_REWARDS, MAX_WIN_STREAK, type PlayerRewards } from '@/player/rewards';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import {
  addWinToStreak,
  getStreakBonus,
  resetWinStreak,
  type StreakBonusSettings,
} from '@/rewards/win-streak';

/** AC-13: the win streak and its bonuses (Table S). */

const SETTINGS: StreakBonusSettings = DEFAULT_REMOTE_SETTINGS;

/** Table S: streaks and the bonus each pays with the default settings. */
const TABLE_S: [number[], number][] = [
  [[0, 1, 2, 4], 0],
  [[3], 20],
  [[5], 50],
  [[6, 9], 0],
  [[10], 120],
  [[11, 14, 16, 99], 0],
  [[15, 20, 25, 100, 1000], 50],
  [[-1, 1.5, NaN], 0],
];

describe('getStreakBonus (Table S)', () => {
  it.each(TABLE_S.flatMap(([streaks, bonus]) => streaks.map((streak) => [streak, bonus])))(
    'a streak of %p pays %p',
    (streak, bonus) => {
      expect(getStreakBonus(streak, SETTINGS)).toBe(bonus);
    },
  );

  it('follows non-default settings, where 0 pays no bonus', () => {
    const settings: StreakBonusSettings = {
      streakBonus3WinsCoins: 0,
      streakBonus5WinsCoins: 7,
      streakBonus10WinsCoins: 11,
      streakBonusEvery5WinsCoins: 13,
    };
    expect(getStreakBonus(3, settings)).toBe(0);
    expect(getStreakBonus(5, settings)).toBe(7);
    expect(getStreakBonus(10, settings)).toBe(11);
    expect(getStreakBonus(15, settings)).toBe(13);
    expect(getStreakBonus(35, settings)).toBe(13);
    expect(getStreakBonus(36, settings)).toBe(0);
  });

  it('handles the largest streak', () => {
    expect(getStreakBonus(MAX_WIN_STREAK, SETTINGS)).toBe(0);
    expect(getStreakBonus(999_999_995, SETTINGS)).toBe(50);
  });
});

describe('addWinToStreak and resetWinStreak', () => {
  const BASE: PlayerRewards = {
    dailyNextDay: 2,
    dailyLastClaimDate: '2026-12-05',
    winStreak: 4,
    bestWinStreak: 9,
    chestLevel: 10,
  };

  it('adds a win and keeps a higher best streak', () => {
    const frozen = Object.freeze({ ...BASE });
    expect(addWinToStreak(frozen)).toEqual({ ...BASE, winStreak: 5, bestWinStreak: 9 });
    expect(frozen).toEqual(BASE);
  });

  it('raises the best streak with the streak', () => {
    expect(addWinToStreak({ ...BASE, winStreak: 9 })).toEqual({
      ...BASE,
      winStreak: 10,
      bestWinStreak: 10,
    });
    expect(addWinToStreak(DEFAULT_REWARDS)).toEqual({
      ...DEFAULT_REWARDS,
      winStreak: 1,
      bestWinStreak: 1,
    });
  });

  it('caps the streak at MAX_WIN_STREAK', () => {
    const atCap = { ...BASE, winStreak: MAX_WIN_STREAK, bestWinStreak: MAX_WIN_STREAK };
    expect(addWinToStreak(atCap)).toEqual(atCap);
    expect(addWinToStreak({ ...BASE, winStreak: MAX_WIN_STREAK - 1, bestWinStreak: 5 })).toEqual({
      ...BASE,
      winStreak: MAX_WIN_STREAK,
      bestWinStreak: MAX_WIN_STREAK,
    });
  });

  it('resets the streak and keeps the best one', () => {
    const frozen = Object.freeze({ ...BASE });
    const result = resetWinStreak(frozen);
    expect(result).toEqual({ ...BASE, winStreak: 0, bestWinStreak: 9 });
    expect(Object.keys(result)).toEqual(Object.keys(BASE));
    expect(frozen).toEqual(BASE);
  });
});
