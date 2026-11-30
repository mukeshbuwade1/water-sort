/**
 * The 19 remote settings (Table R): each Firebase Remote Config key, the `RemoteSettings` field it
 * sets, its in-code default (always the matching `@/constants/economy` constant) and the inclusive
 * range of whole numbers it accepts. Pure: constants and small builders only.
 */
import {
  ADD_BOTTLE_COST_COINS,
  BONUS_LEVEL_EXTRA_COINS,
  FIRST_INTERSTITIAL_LEVEL,
  FREE_UNDOS_PER_ATTEMPT,
  INTERSTITIAL_EVERY_N_LEVELS,
  INTERSTITIAL_MIN_SECONDS,
  LEVEL_REWARD_COINS,
  RATE_PROMPT_DELAY_WINS,
  RATE_PROMPT_MAX_SHOWS,
  RATE_PROMPT_RETRY_WINS,
  REFILL_LIVES_COST_COINS,
  REWARDED_COIN_MULTIPLIER,
  SIGN_IN_PROMPT_EVERY_LEVELS,
  SIGN_IN_PROMPT_FIRST_LEVEL,
  SIGN_IN_PROMPT_MAX_SHOWS,
  UNDO_COST_COINS,
} from '@/constants/economy';
import type { Tier } from '@/game';

/** The game, ad and pop-up values the Firebase console can tune. Fixed for an app session. */
export type RemoteSettings = Readonly<{
  freeUndosPerAttempt: number;
  undoCostCoins: number;
  addBottleCostCoins: number;
  refillLivesCostCoins: number;
  levelRewardCoins: Readonly<Record<Tier, number>>;
  bonusLevelExtraCoins: number;
  interstitialEveryNLevels: number;
  firstInterstitialLevel: number;
  interstitialMinSeconds: number;
  rewardedCoinMultiplier: number;
  signInPromptFirstLevel: number;
  signInPromptEveryLevels: number;
  /** 0 turns the sign-in pop-up off. */
  signInPromptMaxShows: number;
  ratePromptDelayWins: number;
  ratePromptRetryWins: number;
  /** 0 turns the rate pop-up off. */
  ratePromptMaxShows: number;
}>;

/** A `RemoteSettings` field, or one tier of `levelRewardCoins`. */
export type RemoteSettingField =
  Exclude<keyof RemoteSettings, 'levelRewardCoins'> | `levelRewardCoins.${Tier}`;

export type RemoteSettingDefinition = Readonly<{
  /** The Remote Config parameter key. */
  key: string;
  field: RemoteSettingField;
  defaultValue: number;
  /** Smallest accepted value, inclusive. */
  min: number;
  /** Largest accepted value, inclusive. */
  max: number;
}>;

/** Table R, in order. */
export const REMOTE_SETTING_DEFINITIONS = [
  {
    key: 'free_undos_per_attempt',
    field: 'freeUndosPerAttempt',
    defaultValue: FREE_UNDOS_PER_ATTEMPT,
    min: 0,
    max: 10,
  },
  {
    key: 'undo_cost_coins',
    field: 'undoCostCoins',
    defaultValue: UNDO_COST_COINS,
    min: 1,
    max: 1000,
  },
  {
    key: 'add_bottle_cost_coins',
    field: 'addBottleCostCoins',
    defaultValue: ADD_BOTTLE_COST_COINS,
    min: 1,
    max: 10000,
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
    key: 'sign_in_prompt_first_level',
    field: 'signInPromptFirstLevel',
    defaultValue: SIGN_IN_PROMPT_FIRST_LEVEL,
    min: 1,
    max: 9999,
  },
  {
    key: 'sign_in_prompt_every_levels',
    field: 'signInPromptEveryLevels',
    defaultValue: SIGN_IN_PROMPT_EVERY_LEVELS,
    min: 1,
    max: 1000,
  },
  {
    key: 'sign_in_prompt_max_shows',
    field: 'signInPromptMaxShows',
    defaultValue: SIGN_IN_PROMPT_MAX_SHOWS,
    min: 0,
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
    freeUndosPerAttempt: values.free_undos_per_attempt,
    undoCostCoins: values.undo_cost_coins,
    addBottleCostCoins: values.add_bottle_cost_coins,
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
    signInPromptFirstLevel: values.sign_in_prompt_first_level,
    signInPromptEveryLevels: values.sign_in_prompt_every_levels,
    signInPromptMaxShows: values.sign_in_prompt_max_shows,
    ratePromptDelayWins: values.rate_prompt_delay_wins,
    ratePromptRetryWins: values.rate_prompt_retry_wins,
    ratePromptMaxShows: values.rate_prompt_max_shows,
  });
}

/** A deeply frozen copy of `settings`. */
export function freezeRemoteSettings(settings: RemoteSettings): RemoteSettings {
  return Object.freeze({
    ...settings,
    levelRewardCoins: Object.freeze({ ...settings.levelRewardCoins }),
  });
}

/** The settings when nothing remote applies: every economy default. Deeply frozen. */
export const DEFAULT_REMOTE_SETTINGS: RemoteSettings = toRemoteSettings(REMOTE_SETTING_DEFAULTS);
