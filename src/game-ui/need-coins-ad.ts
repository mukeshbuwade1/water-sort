import { type RewardedAvailability } from '@/ads';

/** What NEED COINS offers besides its message: an ad on its way, a loaded ad, or nothing. */
export type NeedCoinsAdMode = 'loading' | 'ready' | 'none';

/**
 * NEED COINS opens for a player short of coins; it starts loading a rewarded ad, shows it loading,
 * and offers it the moment it is ready. With no ad to be had (no fill, ads blocked, a build without
 * ads, or one already on screen) it offers none: coins and the always-free Reset remain. Pure.
 */
export function needCoinsAdMode(availability: RewardedAvailability): NeedCoinsAdMode {
  switch (availability) {
    case 'ready':
      return 'ready';
    case 'loading':
    case 'idle':
      return 'loading';
    case 'noFill':
    case 'unreachable':
    case 'off':
    case 'showing':
      return 'none';
  }
}

/** NEED COINS' line while its ad loads. */
export const NEED_COINS_AD_LOADING_TEXT = 'Getting an ad you can watch instead…';

/** NEED COINS' line once its ad is ready. */
export const NEED_COINS_AD_READY_TEXT = 'Or watch a short ad instead.';
