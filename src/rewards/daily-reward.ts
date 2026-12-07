import { copyRewards, DAILY_REWARD_DAYS, type PlayerRewards } from '@/player/rewards';
import { type RemoteSettings } from '@/remote-settings/types';
import { isLocalDateString, nextLocalDate } from '@/utils/local-date';

/**
 * The daily reward track: seven days that pay more each day, claimed once per device-local date.
 * Pure: no React, React Native, Firebase, player store or remote settings store; settings are
 * passed in, and inputs are never mutated.
 */

export type DailyRewardSettings = Pick<RemoteSettings, 'dailyRewardCoins'>;

/** What a claim on `today` would pay: `dayIndex` 0 is Day 1 and 6 is Day 7. */
export type DailyRewardStatus = { canClaim: boolean; dayIndex: number; coins: number };

/** A claim: the new reward progress and what it pays. */
export type DailyRewardClaim = { rewards: PlayerRewards; dayIndex: number; coins: number };

/** The stored next-day index, or 0 (Day 1) for a value outside the track. */
function storedDayIndex(dailyNextDay: number): number {
  return Number.isInteger(dailyNextDay) && dailyNextDay >= 0 && dailyNextDay < DAILY_REWARD_DAYS
    ? dailyNextDay
    : 0;
}

/** The day a claim on `today` pays, or null when it cannot be claimed. Rules 1 to 6, in order. */
function claimableDayIndex(
  rewards: Pick<PlayerRewards, 'dailyNextDay' | 'dailyLastClaimDate'>,
  today: string,
): number | null {
  if (!isLocalDateString(today)) {
    return null;
  }
  const lastClaimDate = rewards.dailyLastClaimDate;
  if (lastClaimDate === null) {
    return 0;
  }
  // The same date never pays twice, and a clock moved backwards never pays again. Valid dates
  // compare correctly as strings.
  if (today <= lastClaimDate) {
    return null;
  }
  // The next date continues the track (after Day 7 the stored index is 0 again); a missed day
  // starts again at Day 1.
  return today === nextLocalDate(lastClaimDate) ? storedDayIndex(rewards.dailyNextDay) : 0;
}

/**
 * Whether the daily reward can be claimed on `today` (a device-local `YYYY-MM-DD` date). It needs no
 * settings, so the Home dot and the auto-open can ask without reading remote settings. Always the
 * same as `getDailyRewardStatus(rewards, today, settings).canClaim`.
 */
export function canClaimDailyReward(
  rewards: Pick<PlayerRewards, 'dailyNextDay' | 'dailyLastClaimDate'>,
  today: string,
): boolean {
  return claimableDayIndex(rewards, today) !== null;
}

/**
 * Whether the daily reward can be claimed on `today` (a device-local `YYYY-MM-DD` date), which day
 * it is and what it pays. When it cannot be claimed, `dayIndex` is the stored next day. An invalid
 * or pre-2000 `today` never claims.
 */
export function getDailyRewardStatus(
  rewards: Pick<PlayerRewards, 'dailyNextDay' | 'dailyLastClaimDate'>,
  today: string,
  settings: DailyRewardSettings,
): DailyRewardStatus {
  const claimIndex = claimableDayIndex(rewards, today);
  const dayIndex = claimIndex ?? storedDayIndex(rewards.dailyNextDay);
  return { canClaim: claimIndex !== null, dayIndex, coins: settings.dailyRewardCoins[dayIndex] };
}

/**
 * Claims the daily reward on `today`: new reward progress with the next day and `today` as the last
 * claim, every other key unchanged, and what it pays. Null when it cannot be claimed.
 */
export function applyDailyClaim(
  rewards: Readonly<PlayerRewards>,
  today: string,
  settings: DailyRewardSettings,
): DailyRewardClaim | null {
  const status = getDailyRewardStatus(rewards, today, settings);
  if (!status.canClaim) {
    return null;
  }
  return {
    rewards: {
      ...copyRewards(rewards),
      dailyNextDay: (status.dayIndex + 1) % DAILY_REWARD_DAYS,
      dailyLastClaimDate: today,
    },
    dayIndex: status.dayIndex,
    coins: status.coins,
  };
}
