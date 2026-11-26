/**
 * The Hard and Pro level countdown, modelled by adding up capped ticks rather than comparing clock
 * readings, so a suspended JS thread or a clock jump can never eat the player's time. Pure: no
 * React or React Native, and no function changes its input.
 */
import {
  TIMER_MAX_STEP_MS,
  TIMER_RESUME_GRACE_MS,
  TIMER_URGENT_SECONDS,
} from '@/game-ui/constants';
import { formatDurationWords } from '@/utils/format';

/** The countdown. `lastTickAt` is the time of the last tick, or null while paused. */
export type LevelTimerState = {
  limitMs: number;
  elapsedMs: number;
  lastTickAt: number | null;
};

/** What the timer pill shows. */
export type TimerDisplay = { seconds: number; isUrgent: boolean };

const MS_PER_SECOND = 1000;

/** A paused countdown with the whole limit left. */
export function createLevelTimer(limitSeconds: number): LevelTimerState {
  return { limitMs: limitSeconds * MS_PER_SECOND, elapsedMs: 0, lastTickAt: null };
}

/** Elapsed time after counting the step since `lastTickAt`: never negative, never above the cap. */
function elapsedAt(state: LevelTimerState, lastTickAt: number, now: number): number {
  const step = Math.min(Math.max(now - lastTickAt, 0), TIMER_MAX_STEP_MS);
  return Math.min(state.elapsedMs + step, state.limitMs);
}

/** Starts counting from `now`. A running timer is returned as is. */
export function resumeTimer(state: LevelTimerState, now: number): LevelTimerState {
  return state.lastTickAt === null ? { ...state, lastTickAt: now } : state;
}

/** Counts the capped step since the last tick. A paused timer is returned as is. */
export function tickTimer(state: LevelTimerState, now: number): LevelTimerState {
  if (state.lastTickAt === null) {
    return state;
  }
  return { ...state, elapsedMs: elapsedAt(state, state.lastTickAt, now), lastTickAt: now };
}

/** Counts the capped step since the last tick, then stops. A paused timer is returned as is. */
export function pauseTimer(state: LevelTimerState, now: number): LevelTimerState {
  if (state.lastTickAt === null) {
    return state;
  }
  return { ...state, elapsedMs: elapsedAt(state, state.lastTickAt, now), lastTickAt: null };
}

export function getRemainingMs(state: LevelTimerState): number {
  return Math.max(0, state.limitMs - state.elapsedMs);
}

/** Whole seconds left, rounded up, so the pill reads 00:00 only once time has run out. */
export function getRemainingSeconds(state: LevelTimerState): number {
  return Math.ceil(getRemainingMs(state) / MS_PER_SECOND);
}

export function isTimerExpired(state: LevelTimerState): boolean {
  return getRemainingMs(state) === 0;
}

/** The last seconds, when the pill turns red and shows the alert icon. */
export function isTimerUrgent(seconds: number): boolean {
  return seconds <= TIMER_URGENT_SECONDS;
}

/** "Time left: 1 minute 5 seconds" */
export function timerAccessibilityLabel(seconds: number): string {
  return `Time left: ${formatDurationWords(seconds)}`;
}

/** Announced once per attempt, when the countdown turns urgent. */
export const TIMER_URGENT_ANNOUNCEMENT = '10 seconds left.';

type TimerRunInput = {
  /** The level is won or failed. */
  isDecided: boolean;
  isAppActive: boolean;
  /** A panel or the outcome layer is open. */
  isPanelOpen: boolean;
  /** Time since the app last became active or a panel last closed; null if neither happened. */
  msSincePauseEnded: number | null;
};

/**
 * The countdown runs only while the level is undecided, the app is in the foreground, no panel is
 * open and the grace after the last pause has passed (Table P).
 */
export function shouldTimerRun({
  isDecided,
  isAppActive,
  isPanelOpen,
  msSincePauseEnded,
}: TimerRunInput): boolean {
  const isPastGrace = msSincePauseEnded === null || msSincePauseEnded >= TIMER_RESUME_GRACE_MS;
  return !isDecided && isAppActive && !isPanelOpen && isPastGrace;
}
