import { useCallback, useEffect, useRef, useState } from 'react';

import { type Level } from '@/game';
import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';
import { LEVEL_RESTARTED_ANNOUNCEMENT } from '@/game-ui/bottle-label';
import { WIN_REVEAL_DELAY_MS } from '@/game-ui/constants';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import { type FailReason, getStarRating, getWinCoins } from '@/game-ui/level-outcome';
import {
  type Failure,
  isContentRevealed,
  type OutcomeContent,
  pickContent,
  stuckOptionHandlers,
  type WinResult,
} from '@/game-ui/level-outcome-helpers';
import { payLevelWin } from '@/game-ui/level-win';
import { type GameHelpers } from '@/game-ui/use-game-helpers';
import { type GameSession } from '@/game-ui/use-game-session';
import { useLevelChestOutcome } from '@/game-ui/use-level-chest-outcome';
import { useResultAnnouncement } from '@/game-ui/use-result-announcement';
import { useWinStreakOutcome } from '@/game-ui/use-win-streak-outcome';
import { type StreakSaverState } from '@/game-ui/win-streak-model';
import { useMountValue } from '@/hooks/use-mount-value';
import { loseLife } from '@/player/actions';
import { hasCompletedLevel } from '@/player/progress';
import { getPlayerSnapshot } from '@/player/store';

export type { OutcomeContent, WinResult } from '@/game-ui/level-outcome-helpers';

type LevelOutcomeInput = {
  session: GameSession;
  helpers: GameHelpers;
  level: Level;
  /** The live Vibration setting, for the failure haptic. */
  vibration: boolean;
  /** Mounts a fresh session of the same generated level. */
  onRetry: () => void;
  onHome: () => void;
  /** Opens the next level (or Home after the last one). */
  onContinue: () => void;
  /** Opens the Shop over the level, which stays mounted underneath. */
  onGetCoins: () => void;
};

export type LevelOutcome = {
  /** The layer's content, or null when the layer is closed. */
  content: OutcomeContent | null;
  /** False while the layer blocks touches but its content waits for the pour (and sparkles). */
  isRevealed: boolean;
  won: WinResult | null;
  failReason: FailReason | null;
  /** The streak saver on FAILED! for this attempt, or null for none. */
  saver: StreakSaverState | null;
  /** Won or failed: the countdown stops for good. */
  isDecided: boolean;
  isLayerOpen: boolean;
  fail: (reason: FailReason) => void;
  dismissStuck: () => void;
  stuckUndo: () => void;
  stuckAddBottle: () => void;
  continueToNext: () => void;
  tryAgain: () => void;
  goHome: () => void;
  /** KEEP STREAK. False, changing nothing, when the saver is not offered or not affordable. */
  keepStreak: () => boolean;
  /** GET COINS: the Shop over the level. */
  getCoins: () => void;
  closeOutOfHearts: () => void;
  continueAfterHearts: () => void;
  /** Android back and Escape, by content. */
  requestClose: () => void;
  /** Announces the result (and plays the failure haptic) the first time it is shown. */
  onResultShown: () => void;
};

/**
 * True once COMPLETED! may show: `WIN_REVEAL_DELAY_MS` after the winning pour has landed, so the
 * sparkles play out. The same timer callback first reveals the win streak bonus and the level chest
 * (`revealExtras`), so the card, its streak line and its chest appear in the same render.
 */
function useWinReveal(isWinSettled: boolean, revealExtras: () => void): boolean {
  const [isWinRevealed, setIsWinRevealed] = useState(false);

  useEffect(() => {
    if (!isWinSettled) {
      return undefined;
    }
    const timeout = setTimeout(() => {
      revealExtras();
      setIsWinRevealed(true);
    }, WIN_REVEAL_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [isWinSettled, revealExtras]);

  return isWinRevealed;
}

/**
 * How the level ends, for one session instance: the outcome layer's content and reveal, the win
 * reward and level chest, the failure (one heart), the win streak and its saver, the hearts check
 * before a retry, and the handlers behind every result button. A win and a failure are mutually
 * exclusive: the first decided outcome stands, and a ref set before the store calls makes each of
 * `payLevelWin`, `recordStreakWin` and `loseLife` run at most once, whatever re-renders or
 * repeated effects happen. Effects only call store actions or start timers; state changes come
 * from timer callbacks and handlers. While the saver is offered, TRY AGAIN, Home and back decline
 * it before doing what they do.
 */
export function useLevelOutcome({
  session,
  helpers,
  level,
  vibration,
  onRetry,
  onHome,
  onContinue,
  onGetCoins,
}: LevelOutcomeInput): LevelOutcome {
  const [failure, setFailure] = useState<Failure | null>(null);
  const [showOutOfHearts, setShowOutOfHearts] = useState(false);
  const [isStuckDismissed, setIsStuckDismissed] = useState(false);
  const decidedRef = useRef<'won' | 'failed' | null>(null);

  const { status, helperUses } = session;
  const isWon = status === 'won';
  const isPourDone = session.activePour === null;
  // The dismissal lasts only while the board stays stuck.
  if (isStuckDismissed && status !== 'stuck') {
    setIsStuckDismissed(false);
  }

  // Read once on mount: the win itself records the level, which must not turn it into a replay.
  const wasCompletedBefore = useMountValue(() =>
    hasCompletedLevel(getPlayerSnapshot(), level.level),
  );
  const streak = useWinStreakOutcome({ isReplay: wasCompletedBefore });
  const { recordWin, revealWin, saver } = streak;
  const { recordChest, revealChest, chest } = useLevelChestOutcome();
  const revealExtras = useCallback(() => {
    revealWin();
    revealChest();
  }, [revealChest, revealWin]);
  const winCoins = getWinCoins(level, wasCompletedBefore);
  const stars = getStarRating(helperUses);
  const won: WinResult | null =
    isWon && failure === null
      ? { stars, coins: winCoins, streakBonus: streak.streakBonus, chest }
      : null;
  const content = pickContent({
    showOutOfHearts,
    isFailed: failure !== null,
    status,
    isStuckDismissed,
  });
  const onResultShown = useResultAnnouncement({
    won,
    failure,
    offer: saver?.status === 'offered' ? saver : null,
    vibration,
  });

  useEffect(() => {
    if (!isWon || decidedRef.current !== null) {
      return;
    }
    decidedRef.current = 'won';
    const result = payLevelWin({ level: level.level, stars, winCoins });
    recordChest(result.chest);
    recordWin(result.accepted);
  }, [isWon, level, recordChest, recordWin, stars, winCoins]);

  const isWinRevealed = useWinReveal(isWon && isPourDone, revealExtras);

  function fail(reason: FailReason) {
    if (decidedRef.current !== null || isWon) {
      return;
    }
    decidedRef.current = 'failed';
    setFailure({ reason });
    loseLife();
    streak.recordFailure();
  }

  function restart() {
    announceAfterCurrentSpeech(LEVEL_RESTARTED_ANNOUNCEMENT);
    onRetry();
  }

  function tryAgain() {
    streak.declineSaver();
    if (hasLifeToPlay(getPlayerSnapshot(), Date.now())) {
      restart();
    } else {
      setShowOutOfHearts(true);
    }
  }

  function goHome() {
    streak.declineSaver();
    onHome();
  }

  function dismissStuck() {
    setIsStuckDismissed(true);
  }

  function closeOutOfHearts() {
    setShowOutOfHearts(false);
  }

  function requestClose() {
    if (content === 'stuck') {
      dismissStuck();
    } else if (content === 'outOfHearts') {
      closeOutOfHearts();
    } else if (content !== null) {
      goHome();
    }
  }

  return {
    content,
    isRevealed: isContentRevealed(content, isPourDone, isWinRevealed),
    won,
    failReason: failure?.reason ?? null,
    saver,
    isDecided: failure !== null || isWon,
    isLayerOpen: content !== null,
    fail,
    dismissStuck,
    ...stuckOptionHandlers(session, helpers),
    continueToNext: onContinue,
    tryAgain,
    goHome,
    keepStreak: streak.keepStreak,
    getCoins: onGetCoins,
    closeOutOfHearts,
    continueAfterHearts: restart,
    requestClose,
    onResultShown,
  };
}
