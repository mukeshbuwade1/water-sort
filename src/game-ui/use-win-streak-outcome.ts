import { useCallback, useEffect, useRef, useState } from 'react';

import { logEvent } from '@/analytics';
import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';
import {
  planStreakFailure,
  shouldCountStreakWin,
  type StreakBonus,
  streakKeptAnnouncement,
  type StreakSaverState,
} from '@/game-ui/win-streak-model';
import { breakWinStreak, buyStreakSaver, recordStreakWin } from '@/player/reward-actions';
import { getPlayerSnapshot } from '@/player/store';
import { getRemoteSettings } from '@/remote-settings';

type WinStreakOutcomeInput = {
  /** The level already had a best-stars record when this attempt started. */
  isReplay: boolean;
};

export type WinStreakOutcome = {
  /** From the win effect, once, with `completeLevel`'s result: counts the win and logs a bonus. */
  recordWin: (isAccepted: boolean) => void;
  /** From the COMPLETED! reveal timer: shows the bonus the win paid, if any. */
  revealWin: () => void;
  /** The bonus the win paid, once revealed; null for none. */
  streakBonus: StreakBonus | null;
  /** From `fail`, once: resets the streak or offers the saver, as `planStreakFailure` decides. */
  recordFailure: () => void;
  /** The saver on FAILED! for this attempt; null when none is offered or it was declined. */
  saver: StreakSaverState | null;
  /**
   * KEEP STREAK: pays the saver and gives the streak back. False, changing nothing, when it is not
   * offered or affordable.
   */
  keepStreak: () => boolean;
  /** TRY AGAIN, Home or back on FAILED!: declines the saver while it is still offered. */
  declineSaver: () => void;
};

/** Resets the stored streak and, when it actually reset, logs `streak_lost`. */
function loseStreak(streak: number): void {
  if (breakWinStreak()) {
    logEvent('streak_lost', { streak });
  }
}

/**
 * The win streak for one play area (one attempt): a first-time win counts towards it (and may pay
 * a bonus); a failed new level resets it, and offers the streak saver when the streak was long
 * enough. The stored streak is reset as soon as the saver is offered, so closing the app on
 * FAILED! never keeps it for free; KEEP STREAK pays and gives it back. The offer is held here, in
 * memory, until the player keeps it, declines it (TRY AGAIN, Home or back) or leaves the level,
 * which also declines; `streak_lost` is logged then. A win and a failure are mutually exclusive and
 * each is recorded at most once, through a ref. State changes only in handlers and timer
 * callbacks; analytics go through `logEvent`.
 */
export function useWinStreakOutcome({ isReplay }: WinStreakOutcomeInput): WinStreakOutcome {
  const [streakBonus, setStreakBonus] = useState<StreakBonus | null>(null);
  const [saver, setSaver] = useState<StreakSaverState | null>(null);
  const hasRecordedRef = useRef(false);
  const pendingBonusRef = useRef<StreakBonus | null>(null);
  // The live saver, for the handlers' guards and the unmount cleanup.
  const saverRef = useRef<StreakSaverState | null>(null);

  const recordWin = useCallback(
    (isAccepted: boolean) => {
      if (hasRecordedRef.current) {
        return;
      }
      hasRecordedRef.current = true;
      if (!shouldCountStreakWin({ isReplay, isAccepted })) {
        return;
      }
      const result = recordStreakWin();
      if (result === null || result.bonusCoins <= 0) {
        return;
      }
      pendingBonusRef.current = { winStreak: result.winStreak, coins: result.bonusCoins };
      logEvent('streak_bonus', { streak: result.winStreak, coins: result.bonusCoins });
    },
    [isReplay],
  );

  const revealWin = useCallback(() => {
    setStreakBonus(pendingBonusRef.current);
  }, []);

  function updateSaver(next: StreakSaverState | null) {
    saverRef.current = next;
    setSaver(next);
  }

  function recordFailure() {
    if (hasRecordedRef.current) {
      return;
    }
    hasRecordedRef.current = true;
    const { rewards, coins } = getPlayerSnapshot();
    const plan = planStreakFailure({
      isReplay,
      winStreak: rewards.winStreak,
      coins,
      settings: getRemoteSettings(),
    });
    if (plan.kind === 'lose') {
      loseStreak(plan.streak);
    } else if (plan.kind === 'offer') {
      // Reset now, not on decline: a killed app never runs the decline or the unmount cleanup.
      breakWinStreak();
      updateSaver({ streak: plan.streak, costCoins: plan.costCoins, status: 'offered' });
    }
  }

  function keepStreak(): boolean {
    const current = saverRef.current;
    if (current?.status !== 'offered' || !buyStreakSaver(current.streak)) {
      return false;
    }
    updateSaver({ ...current, status: 'kept' });
    logEvent('streak_saved', { streak: current.streak, cost: current.costCoins });
    announceAfterCurrentSpeech(streakKeptAnnouncement(current));
    return true;
  }

  function declineSaver() {
    const current = saverRef.current;
    if (current?.status !== 'offered') {
      return;
    }
    updateSaver(null);
    logEvent('streak_lost', { streak: current.streak });
  }

  // Leaving the level by any other route while the saver is still offered declines it. The stored
  // streak was already reset when the saver was offered, so only the loss is logged.
  useEffect(
    () => () => {
      const current = saverRef.current;
      if (current?.status === 'offered') {
        saverRef.current = null;
        logEvent('streak_lost', { streak: current.streak });
      }
    },
    [],
  );

  return {
    recordWin,
    revealWin,
    streakBonus,
    recordFailure,
    saver,
    keepStreak,
    declineSaver,
  };
}
