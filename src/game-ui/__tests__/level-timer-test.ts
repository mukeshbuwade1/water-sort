import { TIMER_MAX_STEP_MS } from '@/game-ui/constants';
import {
  createLevelTimer,
  getRemainingMs,
  getRemainingSeconds,
  isTimerExpired,
  isTimerUrgent,
  type LevelTimerState,
  pauseTimer,
  resumeTimer,
  shouldTimerRun,
  tickTimer,
  TIMER_URGENT_ANNOUNCEMENT,
  timerAccessibilityLabel,
} from '@/game-ui/level-timer';
import { formatDurationWords } from '@/utils/format';

/** Freezes a value and everything reachable from it, so a mutation throws in strict mode. */
function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) {
      deepFreeze(child);
    }
  }
  return value;
}

type Step = (state: LevelTimerState, now: number) => LevelTimerState;

/** Runs one step on a deep-frozen state, so the model must not mutate its input. */
function run(step: Step, state: LevelTimerState, now: number): LevelTimerState {
  return step(deepFreeze(state), now);
}

/** A running 60 s timer with the given elapsed time and last tick. */
function running(elapsedMs: number, lastTickAt: number): LevelTimerState {
  return deepFreeze({ limitMs: 60_000, elapsedMs, lastTickAt });
}

function t1(): LevelTimerState {
  return deepFreeze(createLevelTimer(60));
}

function t2(): LevelTimerState {
  return run(tickTimer, run(resumeTimer, t1(), 1000), 1250);
}

function t3(): LevelTimerState {
  return [1500, 1750, 2000].reduce((state, now) => run(tickTimer, state, now), t2());
}

function t4(): LevelTimerState {
  return run(pauseTimer, t3(), 2100);
}

describe('level timer model (Table T)', () => {
  it('T1: starts paused with the whole limit left', () => {
    const state = t1();
    expect(state).toEqual({ limitMs: 60_000, elapsedMs: 0, lastTickAt: null });
    expect(getRemainingMs(state)).toBe(60_000);
    expect(getRemainingSeconds(state)).toBe(60);
    expect(isTimerExpired(state)).toBe(false);
  });

  it('T2: counts the first tick and rounds the seconds up', () => {
    const state = t2();
    expect(state.elapsedMs).toBe(250);
    expect(getRemainingSeconds(state)).toBe(60);
  });

  it('T3: adds up later ticks', () => {
    const state = t3();
    expect(state.elapsedMs).toBe(1000);
    expect(getRemainingSeconds(state)).toBe(59);
  });

  it('T4: a pause counts the last step, then ignores ticks', () => {
    const state = t4();
    expect(state.elapsedMs).toBe(1100);
    expect(state.lastTickAt).toBeNull();
    expect(run(tickTimer, state, 50_000)).toBe(state);
  });

  it('T5: time spent paused is not counted', () => {
    const state = run(tickTimer, run(resumeTimer, t4(), 50_000), 50_250);
    expect(state.elapsedMs).toBe(1350);
  });

  it('T6: resuming a running timer and pausing a paused one change nothing', () => {
    const active = running(500, 1000);
    expect(run(resumeTimer, active, 2000)).toBe(active);
    const paused = t1();
    expect(run(pauseTimer, paused, 2000)).toBe(paused);
  });

  it('T7: one tick counts at most TIMER_MAX_STEP_MS', () => {
    const state = run(tickTimer, running(0, 0), 600_000);
    expect(TIMER_MAX_STEP_MS).toBe(1000);
    expect(state.elapsedMs).toBe(TIMER_MAX_STEP_MS);
  });

  it('T8: a clock that goes backwards counts nothing', () => {
    const state = run(tickTimer, running(0, 5000), 4000);
    expect(state.elapsedMs).toBe(0);
    expect(state.lastTickAt).toBe(4000);
  });

  it('T9: elapsed time is capped at the limit', () => {
    const state = run(tickTimer, running(59_900, 10_000), 11_000);
    expect(state.elapsedMs).toBe(60_000);
    expect(getRemainingMs(state)).toBe(0);
    expect(getRemainingSeconds(state)).toBe(0);
    expect(isTimerExpired(state)).toBe(true);
  });

  it('T10: the last 10 seconds are urgent', () => {
    expect([11, 10, 1, 0].map(isTimerUrgent)).toEqual([false, true, true, true]);
    expect(
      getRemainingSeconds({ limitMs: 60_000, elapsedMs: 60_000 - 10_001, lastTickAt: null }),
    ).toBe(11);
    expect(getRemainingSeconds({ limitMs: 60_000, elapsedMs: 50_000, lastTickAt: null })).toBe(10);
  });
});

type RunRow = {
  isDecided: boolean;
  isAppActive: boolean;
  isPanelOpen: boolean;
  msSincePauseEnded: number | null;
  expected: boolean;
};

describe('shouldTimerRun (Table P)', () => {
  it.each<RunRow>([
    {
      isDecided: false,
      isAppActive: true,
      isPanelOpen: false,
      msSincePauseEnded: null,
      expected: true,
    },
    {
      isDecided: false,
      isAppActive: true,
      isPanelOpen: false,
      msSincePauseEnded: 400,
      expected: true,
    },
    {
      isDecided: false,
      isAppActive: true,
      isPanelOpen: false,
      msSincePauseEnded: 399,
      expected: false,
    },
    {
      isDecided: false,
      isAppActive: false,
      isPanelOpen: false,
      msSincePauseEnded: null,
      expected: false,
    },
    {
      isDecided: false,
      isAppActive: true,
      isPanelOpen: true,
      msSincePauseEnded: null,
      expected: false,
    },
    {
      isDecided: true,
      isAppActive: true,
      isPanelOpen: false,
      msSincePauseEnded: null,
      expected: false,
    },
  ])(
    'decided $isDecided, active $isAppActive, panel open $isPanelOpen, $msSincePauseEnded ms since a pause ended: $expected',
    ({ expected, ...input }) => {
      expect(shouldTimerRun(input)).toBe(expected);
    },
  );
});

describe('timer strings (Table A)', () => {
  it.each<[number, string]>([
    [65, '1 minute 5 seconds'],
    [600, '10 minutes 0 seconds'],
    [1, '0 minutes 1 second'],
  ])('formatDurationWords(%i)', (seconds, expected) => {
    expect(formatDurationWords(seconds)).toBe(expected);
  });

  it('labels the timer pill and the urgent announcement', () => {
    expect(timerAccessibilityLabel(65)).toBe('Time left: 1 minute 5 seconds');
    expect(TIMER_URGENT_ANNOUNCEMENT).toBe('10 seconds left.');
  });
});
