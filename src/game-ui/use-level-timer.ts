import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { TIMER_RESUME_GRACE_MS, TIMER_TICK_MS, TIMER_URGENT_SECONDS } from '@/game-ui/constants';
import {
  createLevelTimer,
  getRemainingSeconds,
  isTimerExpired,
  isTimerUrgent,
  type LevelTimerState,
  pauseTimer,
  resumeTimer,
  shouldTimerRun,
  tickTimer,
  TIMER_URGENT_ANNOUNCEMENT,
  type TimerDisplay,
} from '@/game-ui/level-timer';
import { useIsAppActive } from '@/hooks/use-is-app-active';

type LevelTimerInput = {
  /** The level's time limit, or null for an untimed level. */
  limitSeconds: number | null;
  /** The level is won or failed: the countdown stops for good. */
  isDecided: boolean;
  /** A panel or the outcome layer is open or showing. */
  isPanelOpen: boolean;
  /** The session's attempt; a change (a Reset) restarts the countdown at the full limit. */
  attempt: number;
  /** Called once when the countdown reaches 0 while running. */
  onExpire: () => void;
};

/** The countdown for one attempt, plus what it has already done. */
type AttemptTimer = {
  attempt: number;
  timer: LevelTimerState;
  hasAnnouncedUrgent: boolean;
  hasExpired: boolean;
};

/** `current` when it belongs to `attempt`, else a fresh, paused countdown at the full limit. */
function timerForAttempt(
  current: AttemptTimer | null,
  attempt: number,
  limit: number,
): AttemptTimer {
  if (current !== null && current.attempt === attempt) {
    return current;
  }
  return {
    attempt,
    timer: createLevelTimer(limit),
    hasAnnouncedUrgent: false,
    hasExpired: false,
  };
}

/**
 * True for `TIMER_RESUME_GRACE_MS` after a hold ends (the app returning to the foreground, or the
 * last open panel closing). The countdown waits out this grace, which also keeps an iOS modal from
 * presenting while another is still closing.
 */
function useResumeGrace(isHeld: boolean): boolean {
  const [wasHeld, setWasHeld] = useState(isHeld);
  const [graceStarted, setGraceStarted] = useState(0);
  const [graceEnded, setGraceEnded] = useState(0);
  if (isHeld !== wasHeld) {
    setWasHeld(isHeld);
    if (!isHeld) {
      setGraceStarted(graceStarted + 1);
    }
  }

  useEffect(() => {
    if (graceStarted === 0) {
      return undefined;
    }
    const timeout = setTimeout(() => setGraceEnded(graceStarted), TIMER_RESUME_GRACE_MS);
    return () => clearTimeout(timeout);
  }, [graceStarted]);

  return graceStarted !== graceEnded;
}

/**
 * The Hard and Pro level countdown. It ticks every `TIMER_TICK_MS` only while `shouldTimerRun`
 * holds, keeps the model in a ref and re-renders only when the whole-second value changes. A new
 * attempt shows the full limit at once (state adjusted during render, not in an effect), and its
 * model starts fresh, with the urgent announcement re-armed. Returns null for an untimed level.
 */
export function useLevelTimer({
  limitSeconds,
  isDecided,
  isPanelOpen,
  attempt,
  onExpire,
}: LevelTimerInput): TimerDisplay | null {
  const fullSeconds = limitSeconds ?? 0;
  const isAppActive = useIsAppActive();
  const isInGrace = useResumeGrace(!isAppActive || isPanelOpen);
  const [shownAttempt, setShownAttempt] = useState(attempt);
  const [seconds, setSeconds] = useState(fullSeconds);
  if (attempt !== shownAttempt) {
    setShownAttempt(attempt);
    setSeconds(fullSeconds);
  }
  const attemptTimerRef = useRef<AttemptTimer | null>(null);

  const isRunning =
    limitSeconds !== null &&
    shouldTimerRun({
      isDecided,
      isAppActive,
      isPanelOpen,
      msSincePauseEnded: isInGrace ? 0 : null,
    });

  // An effect event always sees the latest committed attempt, so a tick still queued from the
  // previous attempt (between a Reset's commit and the interval's cleanup) is dropped.
  const tick = useEffectEvent((tickAttempt: number) => {
    const current = attemptTimerRef.current;
    if (tickAttempt !== attempt || current === null || current.attempt !== tickAttempt) {
      return;
    }
    const before = getRemainingSeconds(current.timer);
    const timer = tickTimer(current.timer, Date.now());
    const after = getRemainingSeconds(timer);
    const turnsUrgent =
      !current.hasAnnouncedUrgent && before > TIMER_URGENT_SECONDS && isTimerUrgent(after);
    const expires = !current.hasExpired && isTimerExpired(timer);
    attemptTimerRef.current = {
      ...current,
      timer,
      hasAnnouncedUrgent: current.hasAnnouncedUrgent || turnsUrgent,
      hasExpired: current.hasExpired || expires,
    };
    if (after !== before) {
      setSeconds(after);
    }
    if (turnsUrgent) {
      AccessibilityInfo.announceForAccessibility(TIMER_URGENT_ANNOUNCEMENT);
    }
    if (expires) {
      onExpire();
    }
  });

  useEffect(() => {
    if (!isRunning || limitSeconds === null) {
      return undefined;
    }
    const started = timerForAttempt(attemptTimerRef.current, attempt, limitSeconds);
    attemptTimerRef.current = { ...started, timer: resumeTimer(started.timer, Date.now()) };
    const interval = setInterval(() => tick(attempt), TIMER_TICK_MS);
    return () => {
      clearInterval(interval);
      const current = attemptTimerRef.current;
      if (current !== null) {
        attemptTimerRef.current = { ...current, timer: pauseTimer(current.timer, Date.now()) };
      }
    };
  }, [isRunning, attempt, limitSeconds]);

  if (limitSeconds === null) {
    return null;
  }
  return { seconds, isUrgent: isTimerUrgent(seconds) };
}
