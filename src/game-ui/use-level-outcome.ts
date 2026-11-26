import { useEffect, useRef, useState } from 'react';

import { type Level } from '@/game';
import { announceAfterCurrentSpeech } from '@/game-ui/accessibility';
import { LEVEL_RESTARTED_ANNOUNCEMENT } from '@/game-ui/bottle-label';
import { WIN_REVEAL_DELAY_MS } from '@/game-ui/constants';
import { playHaptic } from '@/game-ui/haptics';
import { hasLifeToPlay } from '@/game-ui/hearts-model';
import {
  completedAnnouncement,
  failedAnnouncement,
  type FailReason,
  getStarRating,
  getWinCoins,
  stuckAddBottleOption,
  stuckUndoOption,
} from '@/game-ui/level-outcome';
import { type SessionStatus } from '@/game-ui/session';
import { type GameHelpers } from '@/game-ui/use-game-helpers';
import { type GameSession } from '@/game-ui/use-game-session';
import { useMountValue } from '@/hooks/use-mount-value';
import { addCoins, completeLevel, loseLife } from '@/player/actions';
import { hasCompletedLevel } from '@/player/progress';
import { getPlayerSnapshot } from '@/player/store';
import { type StarRating } from '@/player/types';

/** What the outcome layer shows, in priority order. */
export type OutcomeContent = 'outOfHearts' | 'failed' | 'completed' | 'stuck';

export type WinResult = { stars: StarRating; coins: number };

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
};

export type LevelOutcome = {
  /** The layer's content, or null when the layer is closed. */
  content: OutcomeContent | null;
  /** False while the layer blocks touches but its content waits for the pour (and sparkles). */
  isRevealed: boolean;
  won: WinResult | null;
  failReason: FailReason | null;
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
  closeOutOfHearts: () => void;
  continueAfterHearts: () => void;
  /** Android back and Escape, by content. */
  requestClose: () => void;
  /** Announces the result (and plays the failure haptic) the first time it is shown. */
  onResultShown: () => void;
};

type ContentInput = {
  showOutOfHearts: boolean;
  isFailed: boolean;
  status: SessionStatus;
  isStuckDismissed: boolean;
};

function pickContent({
  showOutOfHearts,
  isFailed,
  status,
  isStuckDismissed,
}: ContentInput): OutcomeContent | null {
  if (showOutOfHearts) {
    return 'outOfHearts';
  }
  if (isFailed) {
    return 'failed';
  }
  if (status === 'won') {
    return 'completed';
  }
  return status === 'stuck' && !isStuckDismissed ? 'stuck' : null;
}

/** Stuck waits for the last pour to land, a win also for the sparkles; the rest show at once. */
function isContentRevealed(
  content: OutcomeContent | null,
  isPourDone: boolean,
  isWinRevealed: boolean,
): boolean {
  switch (content) {
    case null:
      return false;
    case 'stuck':
      return isPourDone;
    case 'completed':
      return isWinRevealed;
    case 'failed':
    case 'outOfHearts':
      return true;
  }
}

/**
 * The NO MOVES LEFT option handlers. Each re-checks its option against the latest balance before
 * asking the helper, so the NEED COINS panel can never open from the outcome layer.
 */
function stuckOptionHandlers(
  session: GameSession,
  helpers: GameHelpers,
): Pick<LevelOutcome, 'stuckUndo' | 'stuckAddBottle'> {
  return {
    stuckUndo() {
      const option = stuckUndoOption({
        canUndo: session.canUndo,
        undosUsed: session.undosUsed,
        coins: getPlayerSnapshot().coins,
      });
      if (!option.disabled) {
        helpers.requestUndo();
      }
    },
    stuckAddBottle() {
      const option = stuckAddBottleOption({
        canAddBottle: session.canAddBottle,
        bottlesAdded: session.bottlesAdded,
        coins: getPlayerSnapshot().coins,
      });
      if (!option.disabled) {
        helpers.requestAddBottle();
      }
    },
  };
}

/**
 * Announces the decided result once per outcome, the first time its overlay has focus, and plays
 * the failure haptic with it when Vibration is on.
 */
function useResultAnnouncement(
  won: WinResult | null,
  failure: { reason: FailReason } | null,
  vibration: boolean,
): () => void {
  const hasAnnouncedRef = useRef(false);

  return function onResultShown() {
    if (hasAnnouncedRef.current) {
      return;
    }
    if (won !== null) {
      hasAnnouncedRef.current = true;
      announceAfterCurrentSpeech(completedAnnouncement(won.stars, won.coins));
    } else if (failure !== null) {
      hasAnnouncedRef.current = true;
      announceAfterCurrentSpeech(failedAnnouncement(failure.reason));
      if (vibration) {
        playHaptic('invalid');
      }
    }
  };
}

/**
 * How the level ends, for one session instance: the outcome layer's content and reveal, the win
 * reward, the failure (one heart), the hearts check before a retry, and the handlers behind every
 * result button. A win and a failure are mutually exclusive: the first decided outcome stands, and
 * a ref set before the store calls makes each of `addCoins`, `completeLevel` and `loseLife` run at
 * most once, whatever re-renders or repeated effects happen. Effects only call store actions or
 * start timers; state changes come from timer callbacks and handlers.
 */
export function useLevelOutcome({
  session,
  helpers,
  level,
  vibration,
  onRetry,
  onHome,
  onContinue,
}: LevelOutcomeInput): LevelOutcome {
  const [failure, setFailure] = useState<{ reason: FailReason } | null>(null);
  const [showOutOfHearts, setShowOutOfHearts] = useState(false);
  const [isStuckDismissed, setIsStuckDismissed] = useState(false);
  const [isWinRevealed, setIsWinRevealed] = useState(false);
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
  const winCoins = getWinCoins(level, wasCompletedBefore);
  const won: WinResult | null =
    isWon && failure === null ? { stars: getStarRating(helperUses), coins: winCoins } : null;
  const content = pickContent({
    showOutOfHearts,
    isFailed: failure !== null,
    status,
    isStuckDismissed,
  });
  const onResultShown = useResultAnnouncement(won, failure, vibration);

  useEffect(() => {
    if (!isWon || decidedRef.current !== null) {
      return;
    }
    decidedRef.current = 'won';
    if (winCoins > 0) {
      addCoins(winCoins);
    }
    completeLevel(level.level, getStarRating(helperUses));
  }, [helperUses, isWon, level, winCoins]);

  const isWinSettled = isWon && isPourDone;
  useEffect(() => {
    if (!isWinSettled) {
      return undefined;
    }
    const timeout = setTimeout(() => setIsWinRevealed(true), WIN_REVEAL_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [isWinSettled]);

  function fail(reason: FailReason) {
    if (decidedRef.current !== null || isWon) {
      return;
    }
    decidedRef.current = 'failed';
    setFailure({ reason });
    loseLife();
  }

  function restart() {
    announceAfterCurrentSpeech(LEVEL_RESTARTED_ANNOUNCEMENT);
    onRetry();
  }

  function tryAgain() {
    if (hasLifeToPlay(getPlayerSnapshot(), Date.now())) {
      restart();
    } else {
      setShowOutOfHearts(true);
    }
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
      onHome();
    }
  }

  return {
    content,
    isRevealed: isContentRevealed(content, isPourDone, isWinRevealed),
    won,
    failReason: failure?.reason ?? null,
    isDecided: failure !== null || isWon,
    isLayerOpen: content !== null,
    fail,
    dismissStuck,
    ...stuckOptionHandlers(session, helpers),
    continueToNext: onContinue,
    tryAgain,
    goHome: onHome,
    closeOutOfHearts,
    continueAfterHearts: restart,
    requestClose,
    onResultShown,
  };
}
