/**
 * The analytics events (Table E) and their parameters. Every parameter is a number or one of a few
 * fixed strings: never a display name, a uid or other free-form text.
 */
import type { Tier } from '@/game';
import type { PaidHelper } from '@/game-ui/helper-bar-model';
import type { FailReason } from '@/game-ui/level-outcome';
import type { SettingKey, StarRating } from '@/player/types';

export type HelperKindParam = 'undo' | 'add_bottle' | 'reset';

export type CoinSpendItem = 'undo' | 'add_bottle' | 'refill';

export type FailReasonParam = 'gave_up' | 'timeout';

export type SettingValueParam = 'on' | 'off';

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
  setting_changed: { key: SettingKey; value: SettingValueParam };
};

export type AnalyticsEventName = keyof AnalyticsEvents;

/** `logEvent`'s arguments after the name: none for a no-parameter event, else its parameters. */
export type AnalyticsEventArgs<N extends AnalyticsEventName> = AnalyticsEvents[N] extends null
  ? []
  : [params: AnalyticsEvents[N]];

export type AnalyticsScreen = 'home' | 'shop' | 'leaderboard' | 'game';

const FAIL_REASON_PARAMS = { gaveUp: 'gave_up', timeout: 'timeout' } as const satisfies Record<
  FailReason,
  FailReasonParam
>;

const HELPER_KIND_PARAMS = {
  undo: 'undo',
  addBottle: 'add_bottle',
  reset: 'reset',
} as const satisfies Record<PaidHelper | 'reset', HelperKindParam>;

/** `gaveUp` is sent as `gave_up`; `timeout` stays `timeout`. */
export function failReasonParam(reason: FailReason): FailReasonParam {
  return FAIL_REASON_PARAMS[reason];
}

/** `addBottle` is sent as `add_bottle`; `undo` and `reset` stay as they are. */
export function helperKindParam<H extends PaidHelper | 'reset'>(
  helper: H,
): (typeof HELPER_KIND_PARAMS)[H] {
  return HELPER_KIND_PARAMS[helper];
}

/** A setting's new value. */
export function settingValueParam(isOn: boolean): SettingValueParam {
  return isOn ? 'on' : 'off';
}
