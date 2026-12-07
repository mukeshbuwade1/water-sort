import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { getStreakSaverOffer, type StreakSaverSettings } from '@/rewards/streak-saver';

/** AC-15: the streak saver offer (Table V). */

const DEFAULTS: StreakSaverSettings = DEFAULT_REMOTE_SETTINGS;
const MIN_5_COST_100: StreakSaverSettings = { streakSaverCostCoins: 100, streakSaverMinStreak: 5 };

/** Table V: win streak, coins, settings, isOffered, isAffordable. */
const TABLE_V: [number, number, StreakSaverSettings, boolean, boolean][] = [
  [0, 1000, DEFAULTS, false, false],
  [2, 1000, DEFAULTS, false, false],
  [3, 60, DEFAULTS, true, true],
  [3, 59, DEFAULTS, true, false],
  [10, 0, DEFAULTS, true, false],
  [2.5, 1000, DEFAULTS, false, false],
  [4, 500, MIN_5_COST_100, false, false],
  [5, 100, MIN_5_COST_100, true, true],
];

const TABLE_V_CASES = TABLE_V.map(([winStreak, coins, settings, isOffered, isAffordable]) => ({
  winStreak,
  coins,
  settings,
  isOffered,
  isAffordable,
}));

describe('getStreakSaverOffer (Table V)', () => {
  it.each(TABLE_V_CASES)(
    'a streak of $winStreak with $coins coins: offered $isOffered, affordable $isAffordable',
    ({ winStreak, coins, settings, isOffered, isAffordable }) => {
      expect(getStreakSaverOffer(winStreak, coins, settings)).toEqual({
        isOffered,
        isAffordable,
        costCoins: settings.streakSaverCostCoins,
      });
    },
  );

  it('uses the default price of 60 from a streak of 3', () => {
    expect(DEFAULTS.streakSaverCostCoins).toBe(60);
    expect(DEFAULTS.streakSaverMinStreak).toBe(3);
  });

  it('is never offered for NaN', () => {
    expect(getStreakSaverOffer(NaN, 1000, DEFAULTS)).toEqual({
      isOffered: false,
      isAffordable: false,
      costCoins: 60,
    });
  });
});
