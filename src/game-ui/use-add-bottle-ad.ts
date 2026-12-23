import { useEffect, useRef } from 'react';

import { ensureFullScreenAdsLoaded, showRewarded, useRewardedStatus } from '@/ads';
import { isAddBottleViaAd } from '@/game-ui/helper-bar-model';
import { type GameSession } from '@/game-ui/use-game-session';

export type AddBottleAd = {
  /** True while a rewarded ad pays for Add Bottle (otherwise it costs coins). */
  viaAd: boolean;
  /** True while that ad is on screen. */
  isShowing: boolean;
  /**
   * Shows the rewarded ad. `onEarned` runs once, on the ad's reward, with the latest session, and
   * only if a bottle can still be added then. Presses while an ad is requested do nothing.
   */
  watch: (onEarned: (latest: GameSession) => void) => void;
};

/**
 * Add Bottle's rewarded ad: the bottle is granted only on the ad's reward, never for a skipped or
 * failed ad. The session is read through a ref, because the render that handled the press is stale
 * by the time the reward arrives.
 */
export function useAddBottleAd(session: GameSession): AddBottleAd {
  const rewarded = useRewardedStatus();
  const sessionRef = useRef(session);
  const isRequestedRef = useRef(false);

  useEffect(() => {
    sessionRef.current = session;
  });

  function watch(onEarned: (latest: GameSession) => void) {
    if (isRequestedRef.current) {
      return;
    }
    isRequestedRef.current = true;
    const isShown = showRewarded({
      placement: 'add_bottle',
      amount: 1,
      onEarned() {
        if (sessionRef.current.canAddBottle) {
          onEarned(sessionRef.current);
        }
      },
      onClosed() {
        isRequestedRef.current = false;
      },
    });
    if (!isShown) {
      isRequestedRef.current = false;
      ensureFullScreenAdsLoaded();
    }
  }

  return { viaAd: isAddBottleViaAd(rewarded), isShowing: rewarded === 'showing', watch };
}
