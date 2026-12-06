import * as economy from '@/constants/economy';
import { DAILY_REWARD_DAYS } from '@/player/rewards';
import {
  DEFAULT_REMOTE_SETTINGS,
  freezeRemoteSettings,
  mapRemoteSettingDefinitions,
  REMOTE_SETTING_DEFAULTS,
  REMOTE_SETTING_DEFINITIONS,
  REMOTE_SETTING_KEYS,
  type RemoteSettings,
  toRemoteSettings,
} from '@/remote-settings/definitions';

/** Table R: key, field, default and range. */
const TABLE_R = [
  ['free_undos_per_attempt', 'freeUndosPerAttempt', economy.FREE_UNDOS_PER_ATTEMPT, 0, 10],
  ['undo_cost_coins', 'undoCostCoins', economy.UNDO_COST_COINS, 1, 1000],
  ['add_bottle_cost_coins', 'addBottleCostCoins', economy.ADD_BOTTLE_COST_COINS, 1, 10000],
  ['refill_lives_cost_coins', 'refillLivesCostCoins', economy.REFILL_LIVES_COST_COINS, 1, 10000],
  ['level_reward_easy', 'levelRewardCoins.easy', economy.LEVEL_REWARD_COINS.easy, 0, 1000],
  ['level_reward_medium', 'levelRewardCoins.medium', economy.LEVEL_REWARD_COINS.medium, 0, 1000],
  ['level_reward_hard', 'levelRewardCoins.hard', economy.LEVEL_REWARD_COINS.hard, 0, 1000],
  ['level_reward_pro', 'levelRewardCoins.pro', economy.LEVEL_REWARD_COINS.pro, 0, 1000],
  ['bonus_level_extra_coins', 'bonusLevelExtraCoins', economy.BONUS_LEVEL_EXTRA_COINS, 0, 1000],
  [
    'interstitial_every_n_levels',
    'interstitialEveryNLevels',
    economy.INTERSTITIAL_EVERY_N_LEVELS,
    1,
    100,
  ],
  ['first_interstitial_level', 'firstInterstitialLevel', economy.FIRST_INTERSTITIAL_LEVEL, 1, 9999],
  ['interstitial_min_seconds', 'interstitialMinSeconds', economy.INTERSTITIAL_MIN_SECONDS, 0, 3600],
  ['rewarded_coin_multiplier', 'rewardedCoinMultiplier', economy.REWARDED_COIN_MULTIPLIER, 1, 10],
  [
    'sign_in_prompt_first_level',
    'signInPromptFirstLevel',
    economy.SIGN_IN_PROMPT_FIRST_LEVEL,
    1,
    9999,
  ],
  [
    'sign_in_prompt_every_levels',
    'signInPromptEveryLevels',
    economy.SIGN_IN_PROMPT_EVERY_LEVELS,
    1,
    1000,
  ],
  ['sign_in_prompt_max_shows', 'signInPromptMaxShows', economy.SIGN_IN_PROMPT_MAX_SHOWS, 0, 10],
  ['rate_prompt_delay_wins', 'ratePromptDelayWins', economy.RATE_PROMPT_DELAY_WINS, 1, 1000],
  ['rate_prompt_retry_wins', 'ratePromptRetryWins', economy.RATE_PROMPT_RETRY_WINS, 1, 1000],
  ['rate_prompt_max_shows', 'ratePromptMaxShows', economy.RATE_PROMPT_MAX_SHOWS, 0, 10],
  ['daily_reward_day_1', 'dailyRewardCoins.0', economy.DAILY_REWARD_COINS[0], 1, 10000],
  ['daily_reward_day_2', 'dailyRewardCoins.1', economy.DAILY_REWARD_COINS[1], 1, 10000],
  ['daily_reward_day_3', 'dailyRewardCoins.2', economy.DAILY_REWARD_COINS[2], 1, 10000],
  ['daily_reward_day_4', 'dailyRewardCoins.3', economy.DAILY_REWARD_COINS[3], 1, 10000],
  ['daily_reward_day_5', 'dailyRewardCoins.4', economy.DAILY_REWARD_COINS[4], 1, 10000],
  ['daily_reward_day_6', 'dailyRewardCoins.5', economy.DAILY_REWARD_COINS[5], 1, 10000],
  ['daily_reward_day_7', 'dailyRewardCoins.6', economy.DAILY_REWARD_COINS[6], 1, 10000],
  ['streak_bonus_3_wins', 'streakBonus3WinsCoins', economy.STREAK_BONUS_3_WINS_COINS, 0, 10000],
  ['streak_bonus_5_wins', 'streakBonus5WinsCoins', economy.STREAK_BONUS_5_WINS_COINS, 0, 10000],
  ['streak_bonus_10_wins', 'streakBonus10WinsCoins', economy.STREAK_BONUS_10_WINS_COINS, 0, 10000],
  [
    'streak_bonus_every_5_wins',
    'streakBonusEvery5WinsCoins',
    economy.STREAK_BONUS_EVERY_5_WINS_COINS,
    0,
    10000,
  ],
  ['level_chest_every_levels', 'levelChestEveryLevels', economy.LEVEL_CHEST_EVERY_LEVELS, 1, 1000],
  ['level_chest_coins', 'levelChestCoins', economy.LEVEL_CHEST_COINS, 1, 10000],
  ['big_chest_every_levels', 'bigChestEveryLevels', economy.BIG_CHEST_EVERY_LEVELS, 1, 9999],
  ['big_chest_coins', 'bigChestCoins', economy.BIG_CHEST_COINS, 1, 10000],
  ['streak_saver_cost_coins', 'streakSaverCostCoins', economy.STREAK_SAVER_COST_COINS, 1, 10000],
  ['streak_saver_min_streak', 'streakSaverMinStreak', economy.STREAK_SAVER_MIN_STREAK, 1, 1000],
] as const;

/** Reads a dotted field path such as `levelRewardCoins.easy`. */
function readField(settings: RemoteSettings, field: string): unknown {
  return field.split('.').reduce<unknown>((value, part) => {
    return typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)[part]
      : undefined;
  }, settings);
}

describe('remote setting definitions (T8)', () => {
  it('match Table R, in order', () => {
    expect(
      REMOTE_SETTING_DEFINITIONS.map(({ key, field, defaultValue, min, max }) => [
        key,
        field,
        defaultValue,
        min,
        max,
      ]),
    ).toEqual(TABLE_R);
  });

  it('keep the economy defaults', () => {
    expect(REMOTE_SETTING_DEFAULTS).toEqual({
      free_undos_per_attempt: 3,
      undo_cost_coins: 10,
      add_bottle_cost_coins: 100,
      refill_lives_cost_coins: 150,
      level_reward_easy: 10,
      level_reward_medium: 15,
      level_reward_hard: 25,
      level_reward_pro: 40,
      bonus_level_extra_coins: 10,
      interstitial_every_n_levels: 3,
      first_interstitial_level: 6,
      interstitial_min_seconds: 180,
      rewarded_coin_multiplier: 2,
      sign_in_prompt_first_level: 5,
      sign_in_prompt_every_levels: 10,
      sign_in_prompt_max_shows: 3,
      rate_prompt_delay_wins: 3,
      rate_prompt_retry_wins: 10,
      rate_prompt_max_shows: 2,
      daily_reward_day_1: 20,
      daily_reward_day_2: 30,
      daily_reward_day_3: 40,
      daily_reward_day_4: 50,
      daily_reward_day_5: 60,
      daily_reward_day_6: 80,
      daily_reward_day_7: 150,
      streak_bonus_3_wins: 20,
      streak_bonus_5_wins: 50,
      streak_bonus_10_wins: 120,
      streak_bonus_every_5_wins: 50,
      level_chest_every_levels: 10,
      level_chest_coins: 50,
      big_chest_every_levels: 50,
      big_chest_coins: 200,
      streak_saver_cost_coins: 60,
      streak_saver_min_streak: 3,
    });
    expect(economy.INTERSTITIAL_EVERY_N_LEVELS).toBe(3);
    expect(economy.FIRST_INTERSTITIAL_LEVEL).toBe(6);
    expect(economy.INTERSTITIAL_MIN_SECONDS).toBe(180);
    expect(economy.REWARDED_COIN_MULTIPLIER).toBe(2);
  });

  it('have 36 unique keys', () => {
    expect(REMOTE_SETTING_KEYS).toHaveLength(36);
    expect(new Set(REMOTE_SETTING_KEYS).size).toBe(36);
    expect(Object.keys(REMOTE_SETTING_DEFAULTS)).toEqual(REMOTE_SETTING_KEYS);
  });

  it('have every default within its whole-number range', () => {
    for (const { defaultValue, min, max } of REMOTE_SETTING_DEFINITIONS) {
      expect(Number.isInteger(defaultValue)).toBe(true);
      expect(defaultValue).toBeGreaterThanOrEqual(min);
      expect(defaultValue).toBeLessThanOrEqual(max);
    }
  });

  it('put each key into its field', () => {
    const values = mapRemoteSettingDefinitions((definition) =>
      REMOTE_SETTING_DEFINITIONS.indexOf(definition),
    );
    const settings = toRemoteSettings(values);
    REMOTE_SETTING_DEFINITIONS.forEach((definition, index) => {
      expect(readField(settings, definition.field)).toBe(index);
    });
  });
});

describe('remote setting defaults (T8)', () => {
  it('give deeply frozen defaults with the economy values', () => {
    expect(DEFAULT_REMOTE_SETTINGS).toEqual({
      freeUndosPerAttempt: economy.FREE_UNDOS_PER_ATTEMPT,
      undoCostCoins: economy.UNDO_COST_COINS,
      addBottleCostCoins: economy.ADD_BOTTLE_COST_COINS,
      refillLivesCostCoins: economy.REFILL_LIVES_COST_COINS,
      levelRewardCoins: economy.LEVEL_REWARD_COINS,
      bonusLevelExtraCoins: economy.BONUS_LEVEL_EXTRA_COINS,
      interstitialEveryNLevels: economy.INTERSTITIAL_EVERY_N_LEVELS,
      firstInterstitialLevel: economy.FIRST_INTERSTITIAL_LEVEL,
      interstitialMinSeconds: economy.INTERSTITIAL_MIN_SECONDS,
      rewardedCoinMultiplier: economy.REWARDED_COIN_MULTIPLIER,
      signInPromptFirstLevel: economy.SIGN_IN_PROMPT_FIRST_LEVEL,
      signInPromptEveryLevels: economy.SIGN_IN_PROMPT_EVERY_LEVELS,
      signInPromptMaxShows: economy.SIGN_IN_PROMPT_MAX_SHOWS,
      ratePromptDelayWins: economy.RATE_PROMPT_DELAY_WINS,
      ratePromptRetryWins: economy.RATE_PROMPT_RETRY_WINS,
      ratePromptMaxShows: economy.RATE_PROMPT_MAX_SHOWS,
      dailyRewardCoins: economy.DAILY_REWARD_COINS,
      streakBonus3WinsCoins: economy.STREAK_BONUS_3_WINS_COINS,
      streakBonus5WinsCoins: economy.STREAK_BONUS_5_WINS_COINS,
      streakBonus10WinsCoins: economy.STREAK_BONUS_10_WINS_COINS,
      streakBonusEvery5WinsCoins: economy.STREAK_BONUS_EVERY_5_WINS_COINS,
      levelChestEveryLevels: economy.LEVEL_CHEST_EVERY_LEVELS,
      levelChestCoins: economy.LEVEL_CHEST_COINS,
      bigChestEveryLevels: economy.BIG_CHEST_EVERY_LEVELS,
      bigChestCoins: economy.BIG_CHEST_COINS,
      streakSaverCostCoins: economy.STREAK_SAVER_COST_COINS,
      streakSaverMinStreak: economy.STREAK_SAVER_MIN_STREAK,
    });
    expect(Object.isFrozen(DEFAULT_REMOTE_SETTINGS)).toBe(true);
    expect(Object.isFrozen(DEFAULT_REMOTE_SETTINGS.levelRewardCoins)).toBe(true);
    expect(DEFAULT_REMOTE_SETTINGS.levelRewardCoins).not.toBe(economy.LEVEL_REWARD_COINS);
    expect(Object.isFrozen(DEFAULT_REMOTE_SETTINGS.dailyRewardCoins)).toBe(true);
    expect(DEFAULT_REMOTE_SETTINGS.dailyRewardCoins).not.toBe(economy.DAILY_REWARD_COINS);
    expect(Object.isFrozen(REMOTE_SETTING_DEFAULTS)).toBe(true);
  });

  it('freeze a copy of the daily reward amounts, leaving the input alone', () => {
    const settings: RemoteSettings = {
      ...DEFAULT_REMOTE_SETTINGS,
      dailyRewardCoins: [1, 2, 3, 4, 5, 6, 7],
    };
    const frozen = freezeRemoteSettings(settings);
    expect(frozen.dailyRewardCoins).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(frozen.dailyRewardCoins).not.toBe(settings.dailyRewardCoins);
    expect(Object.isFrozen(frozen.dailyRewardCoins)).toBe(true);
    expect(Object.isFrozen(settings.dailyRewardCoins)).toBe(false);
  });
});

describe('reward economy constants (AC-11)', () => {
  it('have one frozen daily reward amount per day of the track', () => {
    expect(economy.DAILY_REWARD_COINS).toEqual([20, 30, 40, 50, 60, 80, 150]);
    expect(economy.DAILY_REWARD_COINS.length).toBe(DAILY_REWARD_DAYS);
    expect(Object.isFrozen(economy.DAILY_REWARD_COINS)).toBe(true);
  });
});
