import { useEffect, useRef } from 'react';

import {
  type FullScreenStatus,
  ensureFullScreenAdsLoaded,
  showRewarded,
  useRewardedStatus,
} from '@/ads';
import { type GameSession } from '@/game-ui/use-game-session';

/** The helpers a rewarded ad can pay for, by their ad placement. */
export type HelperAdPlacement = 'undo' | 'add_bottle' | 'hint';

export type HelperAdRequest = {
  placement: HelperAdPlacement;
  /** Whether the helper still applies to the latest session when the reward arrives. */
  canApply: (latest: GameSession) => boolean;
  /** Applies the helper, once, on the ad's reward. */
  onEarned: (latest: GameSession) => void;
};

export type HelperAd = {
  /** The rewarded ad's status: whether one can show, is loading, ready or on screen. */
  rewarded: FullScreenStatus;
  /**
   * Shows the rewarded ad and reports whether it opened. With none ready it starts loading one and
   * returns false. Presses while an ad is requested do nothing (and report true).
   */
  watch: (request: HelperAdRequest) => boolean;
};

/**
 * The rewarded ad for Undo, Add Bottle and Hint: the helper is granted only on the ad's reward, never for a
 * skipped or failed ad. The session is read through a ref, because the render that handled the
 * press is stale by the time the reward arrives.
 */
export function useHelperAd(session: GameSession): HelperAd {
  const rewarded = useRewardedStatus();
  const sessionRef = useRef(session);
  const isRequestedRef = useRef(false);

  useEffect(() => {
    sessionRef.current = session;
  });

  function watch({ placement, canApply, onEarned }: HelperAdRequest): boolean {
    if (isRequestedRef.current) {
      return true;
    }
    isRequestedRef.current = true;
    const isShown = showRewarded({
      placement,
      amount: 1,
      onEarned() {
        if (canApply(sessionRef.current)) {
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
    return isShown;
  }

  return { rewarded, watch };
}
