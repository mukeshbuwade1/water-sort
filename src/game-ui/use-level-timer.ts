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
  /** Called once when the countdown reaches 0 while running. */
  onExpire: () => void;
};

/** The countdown, plus what it has already done. */
type RunTimer = {
  timer: LevelTimerState;
  hasAnnouncedUrgent: boolean;
  hasExpired: boolean;
};

/** A fresh, paused countdown at the full limit. */
function createRunTimer(limit: number): RunTimer {
  return { timer: createLevelTimer(limit), hasAnnouncedUrgent: false, hasExpired: false };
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
 * holds, keeps the model in a ref and re-renders only when the whole-second value changes. One
 * countdown covers the whole time the play area is mounted: Reset does not restart it, so a reset
 * cannot dodge a timeout. TRY AGAIN remounts the play area, which starts a fresh countdown. Returns
 * null for an untimed level.
 */
export function useLevelTimer({
  limitSeconds,
  isDecided,
  isPanelOpen,
  onExpire,
}: LevelTimerInput): TimerDisplay | null {
  const isAppActive = useIsAppActive();
  const isInGrace = useResumeGrace(!isAppActive || isPanelOpen);
  const [seconds, setSeconds] = useState(limitSeconds ?? 0);
  const runTimerRef = useRef<RunTimer | null>(null);

  const isRunning =
    limitSeconds !== null &&
    shouldTimerRun({
      isDecided,
      isAppActive,
      isPanelOpen,
      msSincePauseEnded: isInGrace ? 0 : null,
    });

  const tick = useEffectEvent(() => {
    const current = runTimerRef.current;
    if (current === null) {
      return;
    }
    const before = getRemainingSeconds(current.timer);
    const timer = tickTimer(current.timer, Date.now());
    const after = getRemainingSeconds(timer);
    const turnsUrgent =
      !current.hasAnnouncedUrgent && before > TIMER_URGENT_SECONDS && isTimerUrgent(after);
    const expires = !current.hasExpired && isTimerExpired(timer);
    runTimerRef.current = {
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
    const started = runTimerRef.current ?? createRunTimer(limitSeconds);
    runTimerRef.current = { ...started, timer: resumeTimer(started.timer, Date.now()) };
    const interval = setInterval(() => tick(), TIMER_TICK_MS);
    return () => {
      clearInterval(interval);
      const current = runTimerRef.current;
      if (current !== null) {
        runTimerRef.current = { ...current, timer: pauseTimer(current.timer, Date.now()) };
      }
    };
  }, [isRunning, limitSeconds]);

  if (limitSeconds === null) {
    return null;
  }
  return { seconds, isUrgent: isTimerUrgent(seconds) };
}
