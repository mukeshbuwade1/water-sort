import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { logEvent } from '@/analytics';
import { playSound } from '@/audio';
import { DAILY_REWARD_CELEBRATION_MS } from '@/game-ui/constants';
import { dailyRewardClaimedAnnouncement } from '@/game-ui/daily-reward-model';
import { useActOnce } from '@/hooks/use-act-once';
import { claimDailyReward } from '@/player/reward-actions';

type DailyRewardClaim = {
  /** CLAIM's press handler. */
  claim: () => void;
  /** The day this open paid, whose tick pops in; null before a claim. */
  claimedDayIndex: number | null;
};

/**
 * DAILY REWARD's CLAIM, at most once per open. A payout plays the coin sound, announces the claim,
 * logs `daily_reward_claimed` and closes the panel `DAILY_REWARD_CELEBRATION_MS` later (at once
 * under Reduce Motion), while the store update ticks the day and both coin counters count up. When
 * nothing can be claimed, nothing is paid, played, announced, logged or closed, and CLAIM stays
 * usable. The close timer is cleared on unmount, so Close, back and OK still close early.
 */
export function useDailyRewardClaim(onClose: () => void): DailyRewardClaim {
  const reduceMotion = useReducedMotion();
  const actOnce = useActOnce();
  const [claimedDayIndex, setClaimedDayIndex] = useState<number | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
    },
    [],
  );

  function claim() {
    actOnce(() => {
      const payout = claimDailyReward();
      if (payout === null) {
        return false;
      }
      setClaimedDayIndex(payout.dayIndex);
      playSound('coin');
      AccessibilityInfo.announceForAccessibility(dailyRewardClaimedAnnouncement(payout));
      logEvent('daily_reward_claimed', { day: payout.dayIndex + 1, coins: payout.coins });
      if (reduceMotion) {
        onClose();
      } else {
        closeTimerRef.current = setTimeout(onClose, DAILY_REWARD_CELEBRATION_MS);
      }
      return true;
    });
  }

  return { claim, claimedDayIndex };
}
