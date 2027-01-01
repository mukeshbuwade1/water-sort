/**
 * The analytics events (Table E) and their parameters. Every parameter is a number or one of a few
 * fixed strings: never a display name, an email, a uid, a token or other free-form text.
 */
import type { ShopProductId } from '@/constants/shop';
import type { Tier } from '@/game';
import type { PaidHelper } from '@/game-ui/helper-bar-model';
import type { FailReason } from '@/game-ui/level-outcome';
import type { SettingKey, StarRating } from '@/player/types';

export type HelperKindParam = 'undo' | 'add_bottle' | 'reset' | 'hint';

export type CoinSpendItem = 'undo' | 'add_bottle' | 'refill' | 'hint';

export type FailReasonParam = 'gave_up' | 'timeout';

export type SettingValueParam = 'on' | 'off';

export type AdFormatParam = 'banner' | 'interstitial' | 'rewarded';

export type AdPlacementParam =
  | 'app_banner'
  | 'level_complete'
  | 'double_coins'
  | 'free_heart'
  | 'shop_coins'
  | 'add_bottle'
  | 'undo'
  | 'hint';

export type RewardedPlacementParam =
  'double_coins' | 'free_heart' | 'shop_coins' | 'add_bottle' | 'undo' | 'hint';

export type AdStageParam = 'load' | 'show';

export type AdFailReasonParam = 'no_fill' | 'network' | 'other';

/** A Shop product: one of the fixed Google Play product ids. */
export type ShopProductParam = ShopProductId;

export type PurchaseFailReasonParam =
  'cancelled' | 'already_owned' | 'network' | 'unavailable' | 'verification' | 'other';

/** Where an account or rating action started: the pop-up, Settings or Profile. */
export type AccountPlacementParam = 'prompt' | 'settings' | 'profile';

/** The only sign-in method. */
export type SignInMethodParam = 'google';

/** `linked`: the guest kept its uid; `switched`: the Google account belonged to another user. */
export type SignInResultParam = 'linked' | 'switched';

export type SignInFailReasonParam =
  'cancelled' | 'no_account' | 'network' | 'unavailable' | 'other';

export type RatePromptResultParam = 'rate' | 'later';

/** Remind me or Not now on the reminders ask. */
export type ReminderPromptResultParam = 'allow' | 'later';

export type ReminderPermissionResultParam = 'granted' | 'denied';

/** Where Android's notification permission prompt opened from: the ask after a win, or Settings. */
export type ReminderPlacementParam = 'prompt' | 'settings';

/** A switch in Settings: Sound, Music and Vibration (kept with the player), or Reminders. */
export type SettingKeyParam = SettingKey | 'reminders';

/** Each event's parameters, all required; `null` for an event that takes none. */
export type AnalyticsEvents = {
  level_start: { level: number; tier: Tier };
  level_complete: {
    level: number;
    stars: StarRating;
    coins: number;
    helper_uses: number;
    seconds: number;
  };
  level_fail: { level: number; reason: FailReasonParam };
  helper_used: { kind: HelperKindParam; cost: number };
  out_of_hearts: null;
  hearts_refill: null;
  coin_spend: { item: CoinSpendItem; amount: number };
  setting_changed: { key: SettingKeyParam; value: SettingValueParam };
  ad_shown: { format: AdFormatParam; placement: AdPlacementParam };
  ad_failed: { format: AdFormatParam; stage: AdStageParam; reason: AdFailReasonParam };
  /** A full-screen ad opened after the game had stopped waiting for it, over whatever came next. */
  ad_opened_late: { format: AdFormatParam; placement: AdPlacementParam };
  /** `amount`: the coins for `double_coins` and `shop_coins`, 1 heart for `free_heart`, 1 bottle for `add_bottle`, 1 undo for `undo`, 1 hint for `hint`. */
  ad_reward_earned: { placement: RewardedPlacementParam; amount: number };
  purchase_started: { product: ShopProductParam };
  purchase_completed: { product: ShopProductParam };
  purchase_failed: { product: ShopProductParam; reason: PurchaseFailReasonParam };
  sign_in_success: {
    method: SignInMethodParam;
    result: SignInResultParam;
    placement: AccountPlacementParam;
  };
  sign_in_failed: {
    method: SignInMethodParam;
    reason: SignInFailReasonParam;
    placement: AccountPlacementParam;
  };
  sign_out: null;
  account_deleted: null;
  rate_prompt_shown: { level: number };
  rate_prompt_result: { result: RatePromptResultParam };
  /** `level`: the level whose win brought the reminders ask. */
  reminder_prompt_shown: { level: number };
  reminder_prompt_result: { result: ReminderPromptResultParam };
  reminder_permission: { result: ReminderPermissionResultParam; placement: ReminderPlacementParam };
  /** `day`: the reminder the player tapped: 1, 3 or 7. */
  reminder_opened: { day: number };
  play_store_opened: { placement: AccountPlacementParam };
  /** `day`: the claimable day, 1 to 7. */
  daily_reward_shown: { day: number };
  /** `day`: 1 to 7; `coins`: the day's Remote Config amount, even when the coin cap trims it. */
  daily_reward_claimed: { day: number; coins: number };
  /** `streak`: the streak a first-time win reached; `coins`: its Remote Config bonus, even when capped. */
  streak_bonus: { streak: number; coins: number };
  /** `streak`: the streak KEEP STREAK kept; `cost`: the coins it cost. */
  streak_saved: { streak: number; cost: number };
  /** `streak`: the streak that was reset. */
  streak_lost: { streak: number };
  /**
   * Each chest paid. `level`: the level completed; `coins`: the chest's Remote Config amount, even
   * when the coin cap trims it; `hearts`: 5 for a big chest (full hearts, even when they were
   * already full), 0 for a level chest.
   */
  level_chest_opened: { level: number; coins: number; hearts: number };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

/** `logEvent`'s arguments after the name: none for a no-parameter event, else its parameters. */
export type AnalyticsEventArgs<N extends AnalyticsEventName> = AnalyticsEvents[N] extends null
  ? []
  : [params: AnalyticsEvents[N]];

export type AnalyticsScreen = 'home' | 'shop' | 'me' | 'settings' | 'leaderboard' | 'game';

const FAIL_REASON_PARAMS = { gaveUp: 'gave_up', timeout: 'timeout' } as const satisfies Record<
  FailReason,
  FailReasonParam
>;

const HELPER_KIND_PARAMS = {
  undo: 'undo',
  addBottle: 'add_bottle',
  reset: 'reset',
  hint: 'hint',
} as const satisfies Record<PaidHelper | 'reset', HelperKindParam>;

/** The ad error reasons that are not `other` (Table E). */
const AD_FAIL_REASON_PARAMS: ReadonlyMap<string, AdFailReasonParam> = new Map([
  ['no-fill', 'no_fill'],
  ['mediation-no-fill', 'no_fill'],
  ['network-error', 'network'],
  ['timeout', 'network'],
]);

/** `gaveUp` is sent as `gave_up`; `timeout` stays `timeout`. */
export function failReasonParam(reason: FailReason): FailReasonParam {
  return FAIL_REASON_PARAMS[reason];
}

/** `addBottle` is sent as `add_bottle`; `undo`, `reset` and `hint` stay as they are. */
export function helperKindParam<H extends PaidHelper | 'reset'>(
  helper: H,
): (typeof HELPER_KIND_PARAMS)[H] {
  return HELPER_KIND_PARAMS[helper];
}

/** A setting's new value. */
export function settingValueParam(isOn: boolean): SettingValueParam {
  return isOn ? 'on' : 'off';
}

/**
 * The ads package's error `reason` as a fixed parameter: no fill, a network problem, or `other` for
 * anything else (or no reason). Never the error's message.
 */
export function adFailReasonParam(reason: string | undefined): AdFailReasonParam {
  return (reason === undefined ? undefined : AD_FAIL_REASON_PARAMS.get(reason)) ?? 'other';
}
