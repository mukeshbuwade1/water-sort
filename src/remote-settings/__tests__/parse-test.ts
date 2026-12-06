import { type NativeRemoteValue, type RemoteValueSource } from '@/native-firebase/types';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { parseRemoteSettings } from '@/remote-settings/parse';

function remote(value: string, source: RemoteValueSource = 'remote'): NativeRemoteValue {
  return { value, source };
}

describe('parseRemoteSettings (T9)', () => {
  it('gives the defaults with no values', () => {
    expect(parseRemoteSettings({})).toEqual({
      settings: DEFAULT_REMOTE_SETTINGS,
      invalidKeys: [],
    });
  });
});

describe('parseRemoteSettings: every key (T9)', () => {
  it('applies valid remote values', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      free_undos_per_attempt: remote('0'),
      undo_cost_coins: remote('25'),
      add_bottle_cost_coins: remote('250'),
      refill_lives_cost_coins: remote('10000'),
      level_reward_easy: remote('0'),
      level_reward_medium: remote('20'),
      level_reward_hard: remote('30'),
      level_reward_pro: remote('1000'),
      bonus_level_extra_coins: remote('5'),
      interstitial_every_n_levels: remote('100'),
      first_interstitial_level: remote('9999'),
      interstitial_min_seconds: remote('0'),
      rewarded_coin_multiplier: remote('10'),
      sign_in_prompt_first_level: remote('9999'),
      sign_in_prompt_every_levels: remote('1000'),
      sign_in_prompt_max_shows: remote('0'),
      rate_prompt_delay_wins: remote('1'),
      rate_prompt_retry_wins: remote('1000'),
      rate_prompt_max_shows: remote('10'),
      daily_reward_day_1: remote('1'),
      daily_reward_day_2: remote('2'),
      daily_reward_day_3: remote('3'),
      daily_reward_day_4: remote('4'),
      daily_reward_day_5: remote('5'),
      daily_reward_day_6: remote('6'),
      daily_reward_day_7: remote('10000'),
      streak_bonus_3_wins: remote('0'),
      streak_bonus_5_wins: remote('55'),
      streak_bonus_10_wins: remote('10000'),
      streak_bonus_every_5_wins: remote('75'),
      level_chest_every_levels: remote('1000'),
      level_chest_coins: remote('1'),
      big_chest_every_levels: remote('9999'),
      big_chest_coins: remote('10000'),
      streak_saver_cost_coins: remote('1'),
      streak_saver_min_streak: remote('1000'),
    });
    expect(invalidKeys).toEqual([]);
    expect(settings).toEqual({
      freeUndosPerAttempt: 0,
      undoCostCoins: 25,
      addBottleCostCoins: 250,
      refillLivesCostCoins: 10000,
      levelRewardCoins: { easy: 0, medium: 20, hard: 30, pro: 1000 },
      bonusLevelExtraCoins: 5,
      interstitialEveryNLevels: 100,
      firstInterstitialLevel: 9999,
      interstitialMinSeconds: 0,
      rewardedCoinMultiplier: 10,
      signInPromptFirstLevel: 9999,
      signInPromptEveryLevels: 1000,
      signInPromptMaxShows: 0,
      ratePromptDelayWins: 1,
      ratePromptRetryWins: 1000,
      ratePromptMaxShows: 10,
      dailyRewardCoins: [1, 2, 3, 4, 5, 6, 10000],
      streakBonus3WinsCoins: 0,
      streakBonus5WinsCoins: 55,
      streakBonus10WinsCoins: 10000,
      streakBonusEvery5WinsCoins: 75,
      levelChestEveryLevels: 1000,
      levelChestCoins: 1,
      bigChestEveryLevels: 9999,
      bigChestCoins: 10000,
      streakSaverCostCoins: 1,
      streakSaverMinStreak: 1000,
    });
    expect(Object.isFrozen(settings)).toBe(true);
    expect(Object.isFrozen(settings.levelRewardCoins)).toBe(true);
    expect(Object.isFrozen(settings.dailyRewardCoins)).toBe(true);
  });

  it.each<RemoteValueSource>(['default', 'static'])(
    'ignores %s values, with no invalid key',
    (source) => {
      const { settings, invalidKeys } = parseRemoteSettings({
        undo_cost_coins: remote('25', source),
        free_undos_per_attempt: remote('abc', source),
      });
      expect(settings).toEqual(DEFAULT_REMOTE_SETTINGS);
      expect(invalidKeys).toEqual([]);
    },
  );

  it.each(['', '-1', '1.5', '1e3', 'abc', '1234567', '0x10', '12abc', '+5', '١٢'])(
    'falls back for %j and lists the key',
    (value) => {
      const { settings, invalidKeys } = parseRemoteSettings({
        undo_cost_coins: remote(value),
        add_bottle_cost_coins: remote('200'),
      });
      expect(settings.undoCostCoins).toBe(DEFAULT_REMOTE_SETTINGS.undoCostCoins);
      expect(settings.addBottleCostCoins).toBe(200);
      expect(invalidKeys).toEqual(['undo_cost_coins']);
    },
  );
});

describe('parseRemoteSettings: invalid values (T9)', () => {
  it('falls back below the minimum and above the maximum, per key', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      undo_cost_coins: remote('0'),
      refill_lives_cost_coins: remote('10001'),
      free_undos_per_attempt: remote('11'),
      level_reward_hard: remote('1001'),
      rewarded_coin_multiplier: remote('3'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, rewardedCoinMultiplier: 3 });
    expect(invalidKeys).toEqual([
      'free_undos_per_attempt',
      'undo_cost_coins',
      'refill_lives_cost_coins',
      'level_reward_hard',
    ]);
  });

  it('accepts surrounding spaces', () => {
    const { settings, invalidKeys } = parseRemoteSettings({ undo_cost_coins: remote(' 12 ') });
    expect(settings.undoCostCoins).toBe(12);
    expect(invalidKeys).toEqual([]);
  });

  it('ignores keys outside Table R', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      unknown_key: remote('abc'),
      max_lives: remote('99'),
      undo_cost_coins: remote('11'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, undoCostCoins: 11 });
    expect(invalidKeys).toEqual([]);
  });
});

describe('parseRemoteSettings: the pop-up keys (AC-34)', () => {
  it("checks the pop-up keys' ranges, where 0 shows is allowed", () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      sign_in_prompt_first_level: remote('0'),
      sign_in_prompt_every_levels: remote('1001'),
      sign_in_prompt_max_shows: remote('11'),
      rate_prompt_delay_wins: remote('0'),
      rate_prompt_retry_wins: remote('1001'),
      rate_prompt_max_shows: remote('0'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, ratePromptMaxShows: 0 });
    expect(invalidKeys).toEqual([
      'sign_in_prompt_first_level',
      'sign_in_prompt_every_levels',
      'sign_in_prompt_max_shows',
      'rate_prompt_delay_wins',
      'rate_prompt_retry_wins',
    ]);
  });
});

describe('parseRemoteSettings: the reward keys (AC-10)', () => {
  it('falls back for an out-of-range reward value and lists that key', () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      big_chest_coins: remote('0'),
      level_chest_coins: remote('75'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, levelChestCoins: 75 });
    expect(settings.bigChestCoins).toBe(DEFAULT_REMOTE_SETTINGS.bigChestCoins);
    expect(invalidKeys).toEqual(['big_chest_coins']);
  });

  it("checks every reward key's range, where a streak bonus of 0 is allowed", () => {
    const { settings, invalidKeys } = parseRemoteSettings({
      daily_reward_day_1: remote('0'),
      daily_reward_day_7: remote('10001'),
      streak_bonus_3_wins: remote('0'),
      streak_bonus_every_5_wins: remote('10001'),
      level_chest_every_levels: remote('1001'),
      big_chest_every_levels: remote('0'),
      streak_saver_cost_coins: remote('0'),
      streak_saver_min_streak: remote('1001'),
      level_chest_coins: remote('1.5'),
    });
    expect(settings).toEqual({ ...DEFAULT_REMOTE_SETTINGS, streakBonus3WinsCoins: 0 });
    expect(invalidKeys).toEqual([
      'daily_reward_day_1',
      'daily_reward_day_7',
      'streak_bonus_every_5_wins',
      'level_chest_every_levels',
      'level_chest_coins',
      'big_chest_every_levels',
      'streak_saver_cost_coins',
      'streak_saver_min_streak',
    ]);
  });

  it('sets one day of the daily reward track on its own', () => {
    const { settings, invalidKeys } = parseRemoteSettings({ daily_reward_day_4: remote('999') });
    expect(settings.dailyRewardCoins).toEqual([20, 30, 40, 999, 60, 80, 150]);
    expect(invalidKeys).toEqual([]);
  });
});
