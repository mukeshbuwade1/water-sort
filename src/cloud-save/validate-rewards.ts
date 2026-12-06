import { type CloudFields, isFieldExpected, readCount } from '@/cloud-save/cloud-fields';
import { isPlainObject } from '@/player/migrate';
import { DAILY_REWARD_DAYS, MAX_WIN_STREAK, type PlayerRewards } from '@/player/rewards';
import { MAX_LEVEL } from '@/utils/level';
import { isLocalDateString } from '@/utils/local-date';

/**
 * Reads `rewards` from the untrusted cloud copy (schema 3). Pure: no Firebase, React or React
 * Native. As with the other cloud fields, nothing is clamped: an invalid value takes local's value
 * and the field is listed. The daily and streak values are pairs, so a half-valid state is never
 * mixed with local's.
 */

/** The first schema whose documents carry `rewards`. */
const REWARDS_SCHEMA_VERSION = 3;

/** `rewards` as read, and whether any of it was invalid or missing (so local's value was used). */
export type CloudRewardsRead = { rewards: Readonly<PlayerRewards>; isIgnored: boolean };

type DailyPair = Pick<PlayerRewards, 'dailyNextDay' | 'dailyLastClaimDate'>;
type StreakPair = Pick<PlayerRewards, 'winStreak' | 'bestWinStreak'>;

/** `dailyNextDay` and `dailyLastClaimDate` together, or null when either is invalid or missing. */
function readDailyPair(value: CloudFields): DailyPair | null {
  const dailyNextDay = readCount(value.dailyNextDay, 0, DAILY_REWARD_DAYS - 1);
  const date = value.dailyLastClaimDate;
  if (dailyNextDay === null || !(date === null || isLocalDateString(date))) {
    return null;
  }
  return { dailyNextDay, dailyLastClaimDate: date };
}

/** Both streaks together, with `bestWinStreak >= winStreak`, or null otherwise. */
function readStreakPair(value: CloudFields): StreakPair | null {
  const winStreak = readCount(value.winStreak, 0, MAX_WIN_STREAK);
  const bestWinStreak = readCount(value.bestWinStreak, 0, MAX_WIN_STREAK);
  if (winStreak === null || bestWinStreak === null || bestWinStreak < winStreak) {
    return null;
  }
  return { winStreak, bestWinStreak };
}

/**
 * The cloud `rewards` against local's. Each pair, and `chestLevel`, takes local's value when it is
 * invalid, and then `isIgnored` is true. A non-object `rewards` takes local's whole value and is
 * ignored; so is a missing one, except on a copy from before schema 3, where that is expected and
 * not ignored. Unknown keys are dropped without counting as ignored. A valid read is a new object in
 * canonical key order.
 */
export function readCloudRewards(
  raw: CloudFields,
  local: Readonly<PlayerRewards>,
): CloudRewardsRead {
  if (!isFieldExpected(raw, 'rewards', REWARDS_SCHEMA_VERSION)) {
    return { rewards: local, isIgnored: false };
  }
  const value = raw.rewards;
  if (!isPlainObject(value)) {
    return { rewards: local, isIgnored: true };
  }
  const daily = readDailyPair(value);
  const streak = readStreakPair(value);
  const chestLevel = readCount(value.chestLevel, 0, MAX_LEVEL);
  // A pair is taken whole: a valid null `dailyLastClaimDate` must not fall back to local's date.
  const dailySource = daily ?? local;
  const streakSource = streak ?? local;
  const rewards: PlayerRewards = {
    dailyNextDay: dailySource.dailyNextDay,
    dailyLastClaimDate: dailySource.dailyLastClaimDate,
    winStreak: streakSource.winStreak,
    bestWinStreak: streakSource.bestWinStreak,
    chestLevel: chestLevel ?? local.chestLevel,
  };
  return { rewards, isIgnored: daily === null || streak === null || chestLevel === null };
}
