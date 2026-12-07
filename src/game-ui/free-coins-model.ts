/**
 * What the Shop's FREE COINS card shows for the rewarded ad's status. Pure, so it is unit-tested.
 */
import type { FullScreenStatus } from '@/ads/types';
import { FREE_COINS_REWARD } from '@/constants/shop';
import { type PriceButtonView } from '@/game-ui/shop-model';

export const FREE_COINS_TITLE = 'FREE COINS';
export const FREE_COINS_DESCRIPTION = `Watch a video to get ${FREE_COINS_REWARD} coins.`;
export const FREE_COINS_AMOUNT_TEXT = `+${FREE_COINS_REWARD}`;
export const FREE_COINS_ANNOUNCEMENT = `${FREE_COINS_REWARD} coins added.`;

export type FreeCoinsView = Readonly<{ button: PriceButtonView }>;

/**
 * The FREE COINS card for the rewarded ad's status, or null when this build has no rewarded ads
 * (Expo Go, web, iOS, or ads off). WATCH works while an ad is loaded; it is disabled while the ad is
 * on screen, and shows Loading... until one is loaded.
 */
export function freeCoinsView(status: FullScreenStatus): FreeCoinsView | null {
  if (status === 'unavailable') {
    return null;
  }
  if (status === 'idle' || status === 'loading') {
    return {
      button: {
        label: 'Loading...',
        disabled: true,
        accessibilityLabel: `Free coins, loading the video`,
        tone: 'off',
      },
    };
  }
  return {
    button: {
      label: 'WATCH',
      disabled: status === 'showing',
      accessibilityLabel: `Watch a video to get ${FREE_COINS_REWARD} free coins`,
      tone: 'ready',
    },
  };
}
