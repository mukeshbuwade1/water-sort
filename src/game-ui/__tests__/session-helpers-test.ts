import {
  FREE_UNDOS_PER_PLAYER,
  HINT_COST_COINS,
  MAX_ADDED_BOTTLES_PER_ATTEMPT,
  UNDO_COST_COINS,
} from '@/constants/economy';
import { type Level } from '@/game';
import {
  canAddBottle,
  canReset,
  canUndo,
  createSessionState,
  getFreeUndosLeft,
  getHelperUses,
  getUndoCost,
  needsResetConfirmation,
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

function tap(state: SessionState, index: number, animate: boolean): SessionState {
  return step(state, { type: 'tap', index, animate });
}

function undo(state: SessionState): SessionState {
  return step(state, { type: 'undo' });
}

function addBottle(state: SessionState): SessionState {
  return step(state, { type: 'addBottle' });
}

function reset(state: SessionState): SessionState {
  return step(state, { type: 'reset' });
}

function pourFinished(state: SessionState, id: number): SessionState {
  return step(state, { type: 'pourFinished', id });
}

function start(level: Level): SessionState {
  return deepFreeze(createSessionState(level));
}

/** P1: F, tap 0, tap 1, instant. */
function afterP1(): SessionState {
  return tap(tap(start(fixtureF()), 0, false), 1, false);
}

/** F, tap 0, tap 1, animated. */
function animatedPour(): SessionState {
  return tap(tap(start(fixtureF()), 0, false), 1, true);
}

/** The T13 win: P1, then tap 0 and tap 3, both instant. */
function won(): SessionState {
  return tap(tap(afterP1(), 0, false), 3, false);
}

/** G, tap 0, tap 2, instant: no moves left. */
function stuck(): SessionState {
  return tap(tap(start(fixtureG()), 0, false), 2, false);
}

const F_START = [[0, 0, 1, 1], [1, 1], [], [0, 0], [2, 2, 2, 2]];

describe('economy constants', () => {
  it('holds the helper prices and limits', () => {
    expect(FREE_UNDOS_PER_PLAYER).toBe(3);
    expect(UNDO_COST_COINS).toBe(50);
    expect(HINT_COST_COINS).toBe(90);
    expect(MAX_ADDED_BOTTLES_PER_ATTEMPT).toBe(1);
  });
});

describe('undo pricing (Table E): free undos per player, across every level', () => {
  it.each<[number, number, number]>([
    [0, 3, 0],
    [1, 2, 0],
    [2, 1, 0],
    [3, 0, UNDO_COST_COINS],
    [7, 0, UNDO_COST_COINS],
  ])('after %i free undos: %i free left, next costs %i', (freeUndosUsed, freeLeft, cost) => {
    expect(getFreeUndosLeft(freeUndosUsed)).toBe(freeLeft);
    expect(getUndoCost(freeUndosUsed)).toBe(cost);
  });
});

describe('sessionReducer undo (Table U)', () => {
  it('U1: ignores undo with an empty history', () => {
    const state = start(fixtureF());
    expect(canUndo(state)).toBe(false);
    expect(undo(state)).toBe(state);
  });

  it('U2: takes back the last pour', () => {
    const before = afterP1();
    expect(before.nextEventId).toBe(3);
    const state = undo(before);
    expect(state.bottles).toEqual(F_START);
    for (const index of [2, 3, 4]) {
      expect(state.bottles[index]).toBe(before.bottles[index]);
    }
    expect(state.history).toEqual([]);
    expect(state.selected).toBeNull();
    expect(state.undosUsed).toBe(1);
    expect(state.status).toBe('playing');
    expect(state.lastEvent).toEqual({
      id: 3,
      kind: 'undo',
      pour: { from: 0, to: 1, colour: 1, moved: 2 },
    });
    expect(state.nextEventId).toBe(4);
  });

  it('U3: drops a lifted bottle', () => {
    const lifted = tap(afterP1(), 3, false);
    expect(lifted.selected).toBe(3);
    const state = undo(lifted);
    expect(state.selected).toBeNull();
    expect(state.bottles).toEqual(F_START);
    expect(state.lastEvent?.id).toBe(4);
  });

  it('U4: ignores undo while a pour animates, then applies once it lands', () => {
    const animating = animatedPour();
    expect(undo(animating)).toBe(animating);
    const landed = pourFinished(animating, animating.activePour?.id ?? -1);
    const state = undo(landed);
    expect(state).not.toBe(landed);
    expect(state.bottles).toEqual(F_START);
  });

  it('U5: ignores every helper after a win', () => {
    const state = won();
    expect(state.status).toBe('won');
    expect(undo(state)).toBe(state);
    expect(addBottle(state)).toBe(state);
    expect(reset(state)).toBe(state);
    expect(canUndo(state)).toBe(false);
    expect(canAddBottle(state)).toBe(false);
    expect(canReset(state)).toBe(false);
  });

  it('U6: undo frees a stuck board', () => {
    const before = stuck();
    expect(before.status).toBe('stuck');
    const state = undo(before);
    expect(state.bottles).toEqual([[0, 1], [2, 3], [1]]);
    expect(state.status).toBe('playing');
  });
});

describe('sessionReducer addBottle (Table U)', () => {
  it('U7: appends an empty bottle', () => {
    const level = fixtureF();
    const before = start(level);
    const state = addBottle(before);
    expect(state.bottles).toHaveLength(6);
    expect(state.bottles[5]).toEqual([]);
    for (let index = 0; index < 5; index += 1) {
      expect(state.bottles[index]).toBe(before.bottles[index]);
    }
    expect(state.startBottles).toBe(level.bottles);
    expect(state.bottlesAdded).toBe(1);
    expect(state.selected).toBeNull();
    expect(state.lastEvent).toEqual({ id: 1, kind: 'addBottle', bottle: 5 });
  });

  it('U8: keeps a lifted bottle lifted, so it can pour into the new bottle', () => {
    const added = addBottle(tap(start(fixtureF()), 0, false));
    expect(added.selected).toBe(0);
    const state = tap(added, 5, false);
    expect(state.bottles[5]).toEqual([1, 1]);
    expect(state.bottles[0]).toEqual([0, 0]);
    expect(state.history[state.history.length - 1]).toEqual({
      from: 0,
      to: 5,
      colour: 1,
      moved: 2,
    });
  });

  it('U9: undo keeps the added bottle on the board', () => {
    const before = tap(addBottle(tap(start(fixtureF()), 0, false)), 5, false);
    const state = undo(before);
    expect(state.bottles[5]).toEqual([]);
    expect(state.bottles[0]).toEqual([0, 0, 1, 1]);
    expect(state.bottles).toHaveLength(6);
    expect(state.bottlesAdded).toBe(1);
  });

  it('U10: allows one added bottle per attempt', () => {
    const state = addBottle(start(fixtureF()));
    expect(canAddBottle(state)).toBe(false);
    expect(addBottle(state)).toBe(state);
  });

  it('U11: an added bottle frees a stuck board', () => {
    const state = addBottle(stuck());
    expect(state.bottles).toEqual([[0], [2, 3], [1, 1], []]);
    expect(state.status).toBe('playing');
    expect(state.lastEvent).toEqual({ id: 3, kind: 'addBottle', bottle: 3 });
  });

  it('U12: applies while a pour animates and lets the pour finish', () => {
    const animating = animatedPour();
    const state = addBottle(animating);
    expect(state.bottles).toHaveLength(6);
    expect(state.activePour).toBe(animating.activePour);
    const settled = pourFinished(state, animating.activePour?.id ?? -1);
    expect(settled.lastEvent?.kind).toBe('settled');
    expect(settled.activePour).toBeNull();
  });
});

describe('sessionReducer reset (Table U)', () => {
  it('U13: restores the start mid-pour and ignores the cancelled pour', () => {
    const level = fixtureF();
    let state = tap(start(level), 0, false);
    state = addBottle(state);
    state = tap(state, 5, false);
    state = undo(state);
    state = tap(tap(state, 0, false), 1, true);
    const cancelledId = state.activePour?.id ?? -1;
    expect(cancelledId).toBeGreaterThan(0);
    const previousNextId = state.nextEventId;

    const after = reset(state);
    expect(after.bottles).toEqual([...level.bottles, []]);
    expect(after.history).toEqual([]);
    expect(after.selected).toBeNull();
    expect(after.activePour).toBeNull();
    expect(after.undosUsed).toBe(0);
    expect(after.bottlesAdded).toBe(1);
    expect(after.status).toBe('playing');
    expect(after.attempt).toBe(2);
    expect(after.lastEvent).toEqual({ id: previousNextId, kind: 'reset' });
    expect(pourFinished(after, cancelledId)).toBe(after);
  });

  it('U14: applies with nothing changed, and every reset opens a new attempt', () => {
    const level = fixtureF();
    const initial = start(level);
    const first = reset(initial);
    expect(first).not.toBe(initial);
    expect(first.bottles).toBe(level.bottles);
    expect(first.attempt).toBe(2);
    expect(first.lastEvent).toEqual({ id: 1, kind: 'reset' });
    const second = reset(first);
    expect(second).not.toBe(first);
    expect(second.bottles).toBe(level.bottles);
    expect(second.attempt).toBe(3);
    expect(second.lastEvent).toEqual({ id: 2, kind: 'reset' });
  });

  it('U15: asks first only when the attempt has progress', () => {
    const initial = start(fixtureF());
    expect(needsResetConfirmation(initial)).toBe(false);
    expect(needsResetConfirmation(tap(initial, 0, false))).toBe(false);
    expect(needsResetConfirmation(afterP1())).toBe(true);
    expect(needsResetConfirmation(undo(afterP1()))).toBe(true);
    expect(needsResetConfirmation(addBottle(initial))).toBe(false);
    expect(needsResetConfirmation(reset(afterP1()))).toBe(false);
  });

  it('U16: counts every undo and added bottle, and a reset keeps only the bottle', () => {
    let state = undo(afterP1());
    expect(getHelperUses(state)).toBe(1);
    state = undo(tap(tap(state, 0, false), 1, false));
    expect(getHelperUses(state)).toBe(2);
    state = addBottle(state);
    expect(getHelperUses(state)).toBe(3);
    expect(getHelperUses(reset(state))).toBe(1);
  });

  it('keeps one added bottle through repeated resets and offers no second one', () => {
    const level = fixtureF();
    const state = reset(reset(addBottle(start(level))));
    expect(state.bottles).toEqual([...level.bottles, []]);
    expect(state.bottlesAdded).toBe(1);
    expect(canAddBottle(state)).toBe(false);
  });
});

describe('sessionReducer helper events', () => {
  it('keeps event ids rising across undo, addBottle and reset', () => {
    let state = afterP1();
    const ids: number[] = [];
    for (const next of [undo, addBottle, reset]) {
      state = next(state);
      ids.push(state.lastEvent?.id ?? -1);
    }
    expect(ids).toEqual([3, 4, 5]);
    expect(state.nextEventId).toBe(6);
  });

  it('ignores an undo whose record no longer matches the board', () => {
    const state = deepFreeze({
      ...afterP1(),
      history: [{ from: 0, to: 1, colour: 2, moved: 2 }],
    });
    expect(undo(state)).toBe(state);
  });
});
