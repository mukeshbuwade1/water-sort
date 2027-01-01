/**
 * The 35 remote settings (Table R): each Firebase Remote Config key, the `RemoteSettings` field it
 * sets, its in-code default (the matching `@/constants/economy` constant, or the reminders' own
 * constant for the two reminder keys) and the inclusive
 * range of whole numbers it accepts. The last 17, the reward settings, live in
 * `reward-definitions.ts`. Pure: constants and small builders only.
 */
import {
  BONUS_LEVEL_EXTRA_COINS,
  FIRST_INTERSTITIAL_LEVEL,
  FREE_UNDOS_PER_PLAYER,
  HINT_COST_COINS,
  INTERSTITIAL_EVERY_N_LEVELS,
  INTERSTITIAL_MIN_SECONDS,
  LEVEL_REWARD_COINS,
  RATE_PROMPT_DELAY_WINS,
  RATE_PROMPT_MAX_SHOWS,
  RATE_PROMPT_RETRY_WINS,
  REFILL_LIVES_COST_COINS,
  REWARDED_COIN_MULTIPLIER,
  UNDO_COST_COINS,
} from '@/constants/economy';
import { MAX_FREE_UNDOS } from '@/player/free-undos';
import { REMINDER_HOUR, REMINDERS_ON } from '@/reminders/reminder-times';
import {
  freezeDailyRewardCoins,
  REWARD_SETTING_DEFINITIONS,
  toRewardSettings,
} from '@/remote-settings/reward-definitions';
import { type RemoteSettingDefinition, type RemoteSettings } from '@/remote-settings/types';

export type {
  RemoteSettingDefinition,
  RemoteSettingField,
  RemoteSettings,
} from '@/remote-settings/types';

/** Table R, in order: the 18 game, ad, pop-up and reminder keys, then the 17 reward keys. */
export const REMOTE_SETTING_DEFINITIONS = [
  {
    key: 'free_undos_per_player',
    field: 'freeUndosPerPlayer',
    defaultValue: FREE_UNDOS_PER_PLAYER,
    min: 0,
    max: MAX_FREE_UNDOS,
  },
  {
    key: 'undo_cost_coins',
    field: 'undoCostCoins',
    defaultValue: UNDO_COST_COINS,
    min: 1,
    max: 1000,
  },
  {
    key: 'hint_cost_coins',
    field: 'hintCostCoins',
    defaultValue: HINT_COST_COINS,
    min: 1,
    max: 1000,
  },
  {
    key: 'refill_lives_cost_coins',
    field: 'refillLivesCostCoins',
    defaultValue: REFILL_LIVES_COST_COINS,
    min: 1,
    max: 10000,
  },
  {
    key: 'level_reward_easy',
    field: 'levelRewardCoins.easy',
    defaultValue: LEVEL_REWARD_COINS.easy,
    min: 0,
    max: 1000,
  },
  {
    key: 'level_reward_medium',
    field: 'levelRewardCoins.medium',
    defaultValue: LEVEL_REWARD_COINS.medium,
    min: 0,
    max: 1000,
  },
  {
    key: 'level_reward_hard',
    field: 'levelRewardCoins.hard',
    defaultValue: LEVEL_REWARD_COINS.hard,
    min: 0,
    max: 1000,
  },
  {
    key: 'level_reward_pro',
    field: 'levelRewardCoins.pro',
    defaultValue: LEVEL_REWARD_COINS.pro,
    min: 0,
    max: 1000,
  },
  {
    key: 'bonus_level_extra_coins',
    field: 'bonusLevelExtraCoins',
    defaultValue: BONUS_LEVEL_EXTRA_COINS,
    min: 0,
    max: 1000,
  },
  {
    key: 'interstitial_every_n_levels',
    field: 'interstitialEveryNLevels',
    defaultValue: INTERSTITIAL_EVERY_N_LEVELS,
    min: 1,
    max: 100,
  },
  {
    key: 'first_interstitial_level',
    field: 'firstInterstitialLevel',
    defaultValue: FIRST_INTERSTITIAL_LEVEL,
    min: 1,
    max: 9999,
  },
  {
    key: 'interstitial_min_seconds',
    field: 'interstitialMinSeconds',
    defaultValue: INTERSTITIAL_MIN_SECONDS,
    min: 0,
    max: 3600,
  },
  {
    key: 'rewarded_coin_multiplier',
    field: 'rewardedCoinMultiplier',
    defaultValue: REWARDED_COIN_MULTIPLIER,
    min: 1,
    max: 10,
  },
  {
    key: 'rate_prompt_delay_wins',
    field: 'ratePromptDelayWins',
    defaultValue: RATE_PROMPT_DELAY_WINS,
    min: 1,
    max: 1000,
  },
  {
    key: 'rate_prompt_retry_wins',
    field: 'ratePromptRetryWins',
    defaultValue: RATE_PROMPT_RETRY_WINS,
    min: 1,
    max: 1000,
  },
  {
    key: 'rate_prompt_max_shows',
    field: 'ratePromptMaxShows',
    defaultValue: RATE_PROMPT_MAX_SHOWS,
    min: 0,
    max: 10,
  },
  {
    key: 'reminders_on',
    field: 'remindersOn',
    defaultValue: REMINDERS_ON,
    min: 0,
    max: 1,
  },
  {
    key: 'reminder_hour',
    field: 'reminderHour',
    defaultValue: REMINDER_HOUR,
    min: 0,
    max: 23,
  },
  ...REWARD_SETTING_DEFINITIONS,
] as const satisfies readonly RemoteSettingDefinition[];

/** A Remote Config key from Table R. */
export type RemoteSettingKey = (typeof REMOTE_SETTING_DEFINITIONS)[number]['key'];

/** One whole number for each remote setting, by Firebase key. */
export type RemoteSettingValues = Readonly<Record<RemoteSettingKey, number>>;

/** Every Table R key, in order. */
export const REMOTE_SETTING_KEYS: readonly RemoteSettingKey[] = Object.freeze(
  REMOTE_SETTING_DEFINITIONS.map((definition) => definition.key),
);

/** Works out one value per definition, as a frozen map by Firebase key. */
export function mapRemoteSettingDefinitions(
  valueOf: (definition: (typeof REMOTE_SETTING_DEFINITIONS)[number]) => number,
): RemoteSettingValues {
  const entries = REMOTE_SETTING_DEFINITIONS.map((definition) => [
    definition.key,
    valueOf(definition),
  ]);
  // `Object.fromEntries` drops the key type; the entries cover every key exactly once.
  return Object.freeze(Object.fromEntries(entries) as Record<RemoteSettingKey, number>);
}

/** The in-code default of every key, by Firebase key. */
export const REMOTE_SETTING_DEFAULTS: RemoteSettingValues = mapRemoteSettingDefinitions(
  (definition) => definition.defaultValue,
);

/** The settings for one value per key, deeply frozen. */
export function toRemoteSettings(values: RemoteSettingValues): RemoteSettings {
  return Object.freeze({
    freeUndosPerPlayer: values.free_undos_per_player,
    undoCostCoins: values.undo_cost_coins,
    hintCostCoins: values.hint_cost_coins,
    refillLivesCostCoins: values.refill_lives_cost_coins,
    levelRewardCoins: Object.freeze({
      easy: values.level_reward_easy,
      medium: values.level_reward_medium,
      hard: values.level_reward_hard,
      pro: values.level_reward_pro,
    }),
    bonusLevelExtraCoins: values.bonus_level_extra_coins,
    interstitialEveryNLevels: values.interstitial_every_n_levels,
    firstInterstitialLevel: values.first_interstitial_level,
    interstitialMinSeconds: values.interstitial_min_seconds,
    rewardedCoinMultiplier: values.rewarded_coin_multiplier,
    ratePromptDelayWins: values.rate_prompt_delay_wins,
    ratePromptRetryWins: values.rate_prompt_retry_wins,
    ratePromptMaxShows: values.rate_prompt_max_shows,
    remindersOn: values.reminders_on,
    reminderHour: values.reminder_hour,
    ...toRewardSettings(values),
  });
}

/** A deeply frozen copy of `settings`. */
export function freezeRemoteSettings(settings: RemoteSettings): RemoteSettings {
  return Object.freeze({
    ...settings,
    levelRewardCoins: Object.freeze({ ...settings.levelRewardCoins }),
    dailyRewardCoins: freezeDailyRewardCoins(settings.dailyRewardCoins),
  });
}

/** The settings when nothing remote applies: every economy default. Deeply frozen. */
export const DEFAULT_REMOTE_SETTINGS: RemoteSettings = toRemoteSettings(REMOTE_SETTING_DEFAULTS);
