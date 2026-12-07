/**
 * The 17 reward settings of Table R (Table R2 in the reward spec): the daily reward days, the
 * win-streak bonuses, the level chests and the streak saver, each with its in-code default (the
 * matching `@/constants/economy` constant) and range. `definitions.ts` appends them after the other
 * 19 keys. Pure: constants and a small builder only.
 */
import {
  BIG_CHEST_COINS,
  BIG_CHEST_EVERY_LEVELS,
  DAILY_REWARD_COINS,
  type DailyRewardCoins,
  LEVEL_CHEST_COINS,
  LEVEL_CHEST_EVERY_LEVELS,
  STREAK_BONUS_10_WINS_COINS,
  STREAK_BONUS_3_WINS_COINS,
  STREAK_BONUS_5_WINS_COINS,
  STREAK_BONUS_EVERY_5_WINS_COINS,
  STREAK_SAVER_COST_COINS,
  STREAK_SAVER_MIN_STREAK,
} from '@/constants/economy';
import { type RemoteSettingDefinition, type RemoteSettings } from '@/remote-settings/types';

/**
 * The reward rows of Table R, in order. A daily reward always pays something (1 or more), while a
 * streak bonus of 0 pays no bonus at that streak.
 */
export const REWARD_SETTING_DEFINITIONS = [
  {
    key: 'daily_reward_day_1',
    field: 'dailyRewardCoins.0',
    defaultValue: DAILY_REWARD_COINS[0],
    min: 1,
    max: 10000,
  },
  {
    key: 'daily_reward_day_2',
    field: 'dailyRewardCoins.1',
    defaultValue: DAILY_REWARD_COINS[1],
    min: 1,
    max: 10000,
  },
  {
    key: 'daily_reward_day_3',
    field: 'dailyRewardCoins.2',
    defaultValue: DAILY_REWARD_COINS[2],
    min: 1,
    max: 10000,
  },
  {
    key: 'daily_reward_day_4',
    field: 'dailyRewardCoins.3',
    defaultValue: DAILY_REWARD_COINS[3],
    min: 1,
    max: 10000,
  },
  {
    key: 'daily_reward_day_5',
    field: 'dailyRewardCoins.4',
    defaultValue: DAILY_REWARD_COINS[4],
    min: 1,
    max: 10000,
  },
  {
    key: 'daily_reward_day_6',
    field: 'dailyRewardCoins.5',
    defaultValue: DAILY_REWARD_COINS[5],
    min: 1,
    max: 10000,
  },
  {
    key: 'daily_reward_day_7',
    field: 'dailyRewardCoins.6',
    defaultValue: DAILY_REWARD_COINS[6],
    min: 1,
    max: 10000,
  },
  {
    key: 'streak_bonus_3_wins',
    field: 'streakBonus3WinsCoins',
    defaultValue: STREAK_BONUS_3_WINS_COINS,
    min: 0,
    max: 10000,
  },
  {
    key: 'streak_bonus_5_wins',
    field: 'streakBonus5WinsCoins',
    defaultValue: STREAK_BONUS_5_WINS_COINS,
    min: 0,
    max: 10000,
  },
  {
    key: 'streak_bonus_10_wins',
    field: 'streakBonus10WinsCoins',
    defaultValue: STREAK_BONUS_10_WINS_COINS,
    min: 0,
    max: 10000,
  },
  {
    key: 'streak_bonus_every_5_wins',
    field: 'streakBonusEvery5WinsCoins',
    defaultValue: STREAK_BONUS_EVERY_5_WINS_COINS,
    min: 0,
    max: 10000,
  },
  {
    key: 'level_chest_every_levels',
    field: 'levelChestEveryLevels',
    defaultValue: LEVEL_CHEST_EVERY_LEVELS,
    min: 1,
    max: 1000,
  },
  {
    key: 'level_chest_coins',
    field: 'levelChestCoins',
    defaultValue: LEVEL_CHEST_COINS,
    min: 1,
    max: 10000,
  },
  {
    key: 'big_chest_every_levels',
    field: 'bigChestEveryLevels',
    defaultValue: BIG_CHEST_EVERY_LEVELS,
    min: 1,
    max: 9999,
  },
  {
    key: 'big_chest_coins',
    field: 'bigChestCoins',
    defaultValue: BIG_CHEST_COINS,
    min: 1,
    max: 10000,
  },
  {
    key: 'streak_saver_cost_coins',
    field: 'streakSaverCostCoins',
    defaultValue: STREAK_SAVER_COST_COINS,
    min: 1,
    max: 10000,
  },
  {
    key: 'streak_saver_min_streak',
    field: 'streakSaverMinStreak',
    defaultValue: STREAK_SAVER_MIN_STREAK,
    min: 1,
    max: 1000,
  },
] as const satisfies readonly RemoteSettingDefinition[];

/** A reward key of Table R. */
export type RewardSettingKey = (typeof REWARD_SETTING_DEFINITIONS)[number]['key'];

/** The reward fields of `RemoteSettings`. */
export type RewardSettings = Pick<
  RemoteSettings,
  | 'dailyRewardCoins'
  | 'streakBonus3WinsCoins'
  | 'streakBonus5WinsCoins'
  | 'streakBonus10WinsCoins'
  | 'streakBonusEvery5WinsCoins'
  | 'levelChestEveryLevels'
  | 'levelChestCoins'
  | 'bigChestEveryLevels'
  | 'bigChestCoins'
  | 'streakSaverCostCoins'
  | 'streakSaverMinStreak'
>;

/** A new, frozen copy of the seven daily reward amounts. */
export function freezeDailyRewardCoins(coins: DailyRewardCoins): DailyRewardCoins {
  return Object.freeze([coins[0], coins[1], coins[2], coins[3], coins[4], coins[5], coins[6]]);
}

/** The reward fields for one value per reward key, with `dailyRewardCoins` a new frozen array. */
export function toRewardSettings(
  values: Readonly<Record<RewardSettingKey, number>>,
): RewardSettings {
  return {
    dailyRewardCoins: freezeDailyRewardCoins([
      values.daily_reward_day_1,
      values.daily_reward_day_2,
      values.daily_reward_day_3,
      values.daily_reward_day_4,
      values.daily_reward_day_5,
      values.daily_reward_day_6,
      values.daily_reward_day_7,
    ]),
    streakBonus3WinsCoins: values.streak_bonus_3_wins,
    streakBonus5WinsCoins: values.streak_bonus_5_wins,
    streakBonus10WinsCoins: values.streak_bonus_10_wins,
    streakBonusEvery5WinsCoins: values.streak_bonus_every_5_wins,
    levelChestEveryLevels: values.level_chest_every_levels,
    levelChestCoins: values.level_chest_coins,
    bigChestEveryLevels: values.big_chest_every_levels,
    bigChestCoins: values.big_chest_coins,
    streakSaverCostCoins: values.streak_saver_cost_coins,
    streakSaverMinStreak: values.streak_saver_min_streak,
  };
}
