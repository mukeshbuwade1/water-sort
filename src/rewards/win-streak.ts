import { copyRewards, MAX_WIN_STREAK, type PlayerRewards } from '@/player/rewards';
import { type RemoteSettings } from '@/remote-settings/types';

/**
 * The win streak and its coin bonuses. The milestones are fixed here (3, 5, 10, then every 5 after
 * 10); only their coin amounts are remote. Pure: settings are passed in, and inputs are never
 * mutated.
 */

export type StreakBonusSettings = Pick<
  RemoteSettings,
  | 'streakBonus3WinsCoins'
  | 'streakBonus5WinsCoins'
  | 'streakBonus10WinsCoins'
  | 'streakBonusEvery5WinsCoins'
>;

/**
 * The coins a win streak of `winStreak` pays when it is reached: the 3, 5 and 10 win bonuses, the
 * repeating bonus at 15, 20, 25 and so on (every 5 after 10), and 0 otherwise, including any
 * non-integer or a streak below 1. A bonus set to 0 pays nothing.
 */
export function getStreakBonus(winStreak: number, settings: StreakBonusSettings): number {
  if (!Number.isInteger(winStreak) || winStreak < 1) {
    return 0;
  }
  if (winStreak === 3) {
    return settings.streakBonus3WinsCoins;
  }
  if (winStreak === 5) {
    return settings.streakBonus5WinsCoins;
  }
  if (winStreak === 10) {
    return settings.streakBonus10WinsCoins;
  }
  return winStreak > 10 && (winStreak - 10) % 5 === 0 ? settings.streakBonusEvery5WinsCoins : 0;
}

/** One more win: `winStreak` up by 1 (capped at `MAX_WIN_STREAK`), and `bestWinStreak` raised to it. */
export function addWinToStreak(rewards: Readonly<PlayerRewards>): PlayerRewards {
  const winStreak = Math.min(rewards.winStreak + 1, MAX_WIN_STREAK);
  return {
    ...copyRewards(rewards),
    winStreak,
    bestWinStreak: Math.max(rewards.bestWinStreak, winStreak),
  };
}

/** The streak is broken: `winStreak` goes back to 0 and `bestWinStreak` is kept. */
export function resetWinStreak(rewards: Readonly<PlayerRewards>): PlayerRewards {
  return { ...copyRewards(rewards), winStreak: 0 };
}
