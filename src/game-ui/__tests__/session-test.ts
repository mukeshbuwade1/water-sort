import { type Bottles, type Level } from '@/game';
import {
  createSessionState,
  getSessionStatus,
  type SessionAction,
  sessionReducer,
  type SessionState,
} from '@/game-ui/session';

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

function levelOf(bottles: number[][], capacity: number): Level {
  return {
    level: 1,
    tier: 'easy',
    isBonus: false,
    colours: 3,
    capacity,
    bottles,
    timeLimitSeconds: null,
  };
}

/** Fixture F (capacity 4). */
function fixtureF(): Level {
  return levelOf([[0, 0, 1, 1], [1, 1], [], [0, 0], [2, 2, 2, 2]], 4);
}

/** Fixture G (capacity 2). */
function fixtureG(): Level {
  return levelOf([[0, 1], [2, 3], [1]], 2);
}

/** Runs one action on a deep-frozen copy of the state, so the reducer must not mutate it. */
function step(state: SessionState, action: SessionAction): SessionState {
  return sessionReducer(deepFreeze(state), action);
}

function tap(state: SessionState, index: number, animate = true): SessionState {
  return step(state, { type: 'tap', index, animate });
}

function initialF(): SessionState {
  return deepFreeze(createSessionState(fixtureF()));
}

function afterT4(): SessionState {
  return tap(initialF(), 0);
}

function afterT8(): SessionState {
  return tap(afterT4(), 1, true);
}

function afterT10(): SessionState {
  const state = afterT8();
  return step(state, { type: 'pourFinished', id: state.activePour?.id ?? -1 });
}

function afterT13(): SessionState {
  return tap(tap(afterT10(), 0, false), 3, false);
}

describe('createSessionState', () => {
  it('starts from the level with nothing selected', () => {
    const level = fixtureF();
    const state = createSessionState(level);
    expect(state.bottles).toBe(level.bottles);
    expect(state.startBottles).toBe(level.bottles);
    expect(state).toEqual({
      capacity: 4,
      bottles: level.bottles,
      selected: null,
      history: [],
      status: 'playing',
      activePour: null,
      lastEvent: null,
      nextEventId: 1,
      startBottles: level.bottles,
      undosUsed: 0,
      bottlesAdded: 0,
      attempt: 1,
    });
  });
});

describe('getSessionStatus', () => {
  it('reports won, stuck and playing', () => {
    const solved: Bottles = [[0, 0], [], [1, 1]];
    const stuck: Bottles = [[0], [2, 3], [1, 1]];
    const playing: Bottles = [[0, 1], [2, 3], [1]];
    expect(getSessionStatus(solved, 2)).toBe('won');
    expect(getSessionStatus(stuck, 2)).toBe('stuck');
    expect(getSessionStatus(playing, 2)).toBe('playing');
  });
});

describe('sessionReducer taps and selection (Table T)', () => {
  it('T1: ignores a tap on an empty bottle with nothing selected', () => {
    const state = initialF();
    expect(tap(state, 2)).toBe(state);
  });

  it('T2: ignores a tap on a complete bottle with nothing selected', () => {
    const state = initialF();
    expect(tap(state, 4)).toBe(state);
  });

  it('T3: ignores out-of-range and non-integer indexes', () => {
    const state = initialF();
    for (const index of [-1, 5, 1.5, Number.NaN]) {
      expect(tap(state, index)).toBe(state);
    }
  });

  it('T4: selects a bottle with liquid', () => {
    const start = initialF();
    const state = tap(start, 0);
    expect(state.selected).toBe(0);
    expect(state.lastEvent).toEqual({ id: 1, kind: 'select', bottle: 0 });
    expect(state.bottles).toBe(start.bottles);
    expect(state.nextEventId).toBe(2);
  });

  it('T5: tapping the selected bottle puts it down', () => {
    const state = tap(afterT4(), 0);
    expect(state.selected).toBeNull();
    expect(state.lastEvent).toEqual({ id: 2, kind: 'deselect', bottle: 0 });
  });

  it('T6: an invalid pour keeps the selection and the board', () => {
    const start = afterT4();
    const state = tap(start, 3);
    expect(state.lastEvent).toEqual({ id: 2, kind: 'invalid', from: 0, bottle: 3 });
    expect(state.selected).toBe(0);
    expect(state.bottles).toBe(start.bottles);
    expect(state.history).toEqual([]);
  });

  it('T7: pouring into a full bottle is invalid', () => {
    const state = tap(afterT4(), 4);
    expect(state.lastEvent).toEqual({ id: 2, kind: 'invalid', from: 0, bottle: 4 });
    expect(state.selected).toBe(0);
  });
});

describe('sessionReducer animated pours (Table T)', () => {
  it('T8: an animated pour moves the liquid and locks input', () => {
    const state = afterT8();
    expect(state.bottles).toEqual([[0, 0], [1, 1, 1, 1], [], [0, 0], [2, 2, 2, 2]]);
    expect(state.history).toEqual([{ from: 0, to: 1, colour: 1, moved: 2 }]);
    expect(state.selected).toBeNull();
    expect(state.status).toBe('playing');
    expect(state.lastEvent).toEqual({
      id: 2,
      kind: 'pour',
      pour: { from: 0, to: 1, colour: 1, moved: 2 },
      completesTarget: true,
      animated: true,
      status: 'playing',
    });
    expect(state.activePour).toEqual({
      from: 0,
      to: 1,
      colour: 1,
      moved: 2,
      id: 2,
      completesTarget: true,
    });
    expect(state.activePour?.id).toBe(state.lastEvent?.id);
  });

  it('T9: ignores every tap while a pour animates', () => {
    const state = afterT8();
    for (let index = 0; index < 5; index += 1) {
      expect(tap(state, index)).toBe(state);
    }
  });

  it('T10: finishing the active pour unlocks input and emits settled', () => {
    const before = afterT8();
    const state = step(before, { type: 'pourFinished', id: before.activePour?.id ?? -1 });
    expect(state.activePour).toBeNull();
    expect(state.lastEvent).toEqual({
      id: 3,
      kind: 'settled',
      pour: { from: 0, to: 1, colour: 1, moved: 2 },
      completesTarget: true,
      status: 'playing',
    });
    expect(state.bottles).toBe(before.bottles);
    expect(state.history).toBe(before.history);
  });

  it('T11: ignores pourFinished for another id', () => {
    const state = afterT8();
    const id = (state.activePour?.id ?? 0) + 1;
    expect(step(state, { type: 'pourFinished', id })).toBe(state);
  });

  it('ignores pourFinished when no pour is active', () => {
    const state = afterT4();
    expect(step(state, { type: 'pourFinished', id: 1 })).toBe(state);
  });
});

describe('sessionReducer instant pours, win and stuck (Table T)', () => {
  it('T12: a non-animated pour applies at once without locking', () => {
    const state = tap(afterT4(), 1, false);
    expect(state.bottles).toEqual([[0, 0], [1, 1, 1, 1], [], [0, 0], [2, 2, 2, 2]]);
    expect(state.history).toEqual([{ from: 0, to: 1, colour: 1, moved: 2 }]);
    expect(state.selected).toBeNull();
    expect(state.status).toBe('playing');
    expect(state.activePour).toBeNull();
    expect(state.lastEvent).toEqual({
      id: 2,
      kind: 'pour',
      pour: { from: 0, to: 1, colour: 1, moved: 2 },
      completesTarget: true,
      animated: false,
      status: 'playing',
    });
    const next = tap(state, 3);
    expect(next.selected).toBe(3);
    expect(next.lastEvent).toEqual({ id: 3, kind: 'select', bottle: 3 });
  });

  it('T13: the last pour wins the level', () => {
    const state = afterT13();
    expect(state.bottles).toEqual([[], [1, 1, 1, 1], [], [0, 0, 0, 0], [2, 2, 2, 2]]);
    expect(state.status).toBe('won');
    expect(state.lastEvent).toMatchObject({ kind: 'pour', status: 'won', completesTarget: true });
    expect(state.history).toHaveLength(2);
  });

  it('T14: ignores every tap after a win', () => {
    const state = afterT13();
    expect(tap(state, 1)).toBe(state);
    expect(tap(state, 3)).toBe(state);
  });

  it('T15: a pour can leave the board stuck, and a stuck board still accepts taps', () => {
    const start = deepFreeze(createSessionState(fixtureG()));
    expect(start.status).toBe('playing');
    const state = tap(tap(start, 0, false), 2, false);
    expect(state.bottles).toEqual([[0], [2, 3], [1, 1]]);
    expect(state.status).toBe('stuck');
    expect(state.lastEvent).toMatchObject({ kind: 'pour', completesTarget: true, status: 'stuck' });
    expect(tap(state, 1).selected).toBe(1);
  });

  it('never mutates the level it started from', () => {
    const level = deepFreeze(fixtureF());
    const state = tap(tap(createSessionState(level), 0), 1);
    expect(state.bottles[0]).toEqual([0, 0]);
    expect(level.bottles).toEqual([[0, 0, 1, 1], [1, 1], [], [0, 0], [2, 2, 2, 2]]);
  });
});
