import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';

import { useIsGatheringAdsConsent } from '@/ads';
import { HOME_PANEL_DELAY_MS } from '@/game-ui/constants';
import { shouldAutoOpenDailyReward } from '@/game-ui/daily-reward-model';
import { useDailyRewardShownOn } from '@/game-ui/daily-reward-session';
import { hasWonFirstLevel } from '@/game-ui/first-level-hint';
import { useIsAppActive } from '@/hooks/use-is-app-active';
import { useLocalToday } from '@/hooks/use-local-today';
import { useCurrentLevel, useRewards } from '@/hooks/use-player';
import { canClaimDailyReward } from '@/rewards/daily-reward';

type DailyRewardAutoOpenOptions = {
  /** Any Home panel is open. */
  isPanelOpen: boolean;
  /** OUT OF HEARTS was requested and is about to open; it goes first. */
  isOutOfHeartsPending: boolean;
  /**
   * Opens DAILY REWARD if no Home panel is open (one functional update). Must be stable, or the
   * wait restarts on every render.
   */
  onAutoOpen: () => void;
};

/**
 * Home's DAILY REWARD auto-open. While Home is focused, in the foreground and free (no panel, no
 * pending OUT OF HEARTS, no consent form), the first level is won, today's reward is claimable and
 * the panel has not opened yet today (on this device, across launches), it calls `onAutoOpen` `HOME_PANEL_DELAY_MS` later. Any change first
 * cancels the wait, and it starts again once Home is free, so the panel never covers anything and
 * never animates over a closing panel. Returns whether today's reward is claimable, for the dot.
 * It reads no remote settings.
 */
export function useDailyRewardAutoOpen({
  isPanelOpen,
  isOutOfHeartsPending,
  onAutoOpen,
}: DailyRewardAutoOpenOptions): { canClaim: boolean } {
  const isFocused = useIsFocused();
  const isAppActive = useIsAppActive();
  const isGatheringConsent = useIsGatheringAdsConsent();
  const rewards = useRewards();
  const today = useLocalToday();
  const canClaim = canClaimDailyReward(rewards, today);
  const isPastFirstLevel = hasWonFirstLevel(useCurrentLevel());
  const { isLoaded, shownOn } = useDailyRewardShownOn();

  useEffect(() => {
    // Waits for the stored date, so a second launch on the same day doesn't open it again.
    if (!isLoaded) {
      return undefined;
    }
    const shouldOpen = shouldAutoOpenDailyReward({
      isFocused,
      isAppActive,
      isPanelOpen,
      isOutOfHeartsPending,
      isGatheringConsent,
      canClaim,
      today,
      shownOn,
      hasWonFirstLevel: isPastFirstLevel,
    });
    if (!shouldOpen) {
      return undefined;
    }
    const timeout = setTimeout(onAutoOpen, HOME_PANEL_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [
    canClaim,
    isAppActive,
    isFocused,
    isGatheringConsent,
    isOutOfHeartsPending,
    isPanelOpen,
    isLoaded,
    isPastFirstLevel,
    onAutoOpen,
    shownOn,
    today,
  ]);

  return { canClaim };
}
