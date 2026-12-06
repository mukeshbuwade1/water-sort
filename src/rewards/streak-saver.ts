import { type RemoteSettings } from '@/remote-settings/types';

/**
 * The streak saver: after a failed level, a player with a long enough win streak may pay coins to
 * keep it. Coins only; there is no rewarded-ad path. Pure: settings are passed in.
 */

export type StreakSaverSettings = Pick<
  RemoteSettings,
  'streakSaverCostCoins' | 'streakSaverMinStreak'
>;

/** Whether the saver is offered for this streak, whether the player can pay, and its price. */
export type StreakSaverOffer = { isOffered: boolean; isAffordable: boolean; costCoins: number };

/**
 * The saver is offered for a whole-number `winStreak` of at least `streakSaverMinStreak`, and
 * affordable when it is offered and `coins` covers `streakSaverCostCoins`.
 */
export function getStreakSaverOffer(
  winStreak: number,
  coins: number,
  settings: StreakSaverSettings,
): StreakSaverOffer {
  const costCoins = settings.streakSaverCostCoins;
  const isOffered = Number.isInteger(winStreak) && winStreak >= settings.streakSaverMinStreak;
  return { isOffered, isAffordable: isOffered && coins >= costCoins, costCoins };
}
