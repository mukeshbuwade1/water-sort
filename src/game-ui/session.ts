/**
 * The game session: board, selection, move history and status, driven by a pure reducer. It holds
 * no React, React Native or animation code, so every rule is unit-tested in Node.
 */
import {
  type Bottles,
  type ColourId,
  isBottleComplete,
  isSolved,
  isStuck,
  type Level,
  pour,
} from '@/game';

export type SessionStatus = 'playing' | 'won' | 'stuck';

/** One completed pour: which bottles, which colour and how many units moved. */
export type PourRecord = { from: number; to: number; colour: ColourId; moved: number };

/** The pour currently animating. Input is locked until it is finished. */
export type ActivePour = PourRecord & { id: number; completesTarget: boolean };

/** The latest thing that happened, for haptics, announcements and animations. */
export type SessionEvent =
  | { id: number; kind: 'select'; bottle: number }
  | { id: number; kind: 'deselect'; bottle: number }
  | { id: number; kind: 'invalid'; from: number; bottle: number }
  | {
      id: number;
      kind: 'pour';
      pour: PourRecord;
      completesTarget: boolean;
      animated: boolean;
      status: SessionStatus;
    }
  | {
      id: number;
      kind: 'settled';
      pour: PourRecord;
      completesTarget: boolean;
      status: SessionStatus;
    };

export type SessionState = {
  capacity: number;
  bottles: Bottles;
  selected: number | null;
  history: readonly PourRecord[];
  status: SessionStatus;
  activePour: ActivePour | null;
  lastEvent: SessionEvent | null;
  nextEventId: number;
};

export type SessionAction =
  { type: 'tap'; index: number; animate: boolean } | { type: 'pourFinished'; id: number };

export function getSessionStatus(bottles: Bottles, capacity: number): SessionStatus {
  if (isSolved(bottles, capacity)) {
    return 'won';
  }
  return isStuck(bottles, capacity) ? 'stuck' : 'playing';
}

export function createSessionState(level: Level): SessionState {
  return {
    capacity: level.capacity,
    bottles: level.bottles,
    selected: null,
    history: [],
    status: getSessionStatus(level.bottles, level.capacity),
    activePour: null,
    lastEvent: null,
    nextEventId: 1,
  };
}

/** Applies `changes` and records `event`, whose id must be `state.nextEventId`. */
function emit(
  state: SessionState,
  changes: Partial<SessionState>,
  event: SessionEvent,
): SessionState {
  return { ...state, ...changes, lastEvent: event, nextEventId: event.id + 1 };
}

function isBottleIndex(bottles: Bottles, index: number): boolean {
  return Number.isInteger(index) && index >= 0 && index < bottles.length;
}

/** Pours the selected bottle into `to`, or emits `invalid` when the rules forbid it. */
function pourSelected(
  state: SessionState,
  from: number,
  to: number,
  animate: boolean,
): SessionState {
  const id = state.nextEventId;
  // `pour` returns null exactly when `canPour` is false.
  const result = pour(state.bottles, from, to, state.capacity);
  if (result === null) {
    return emit(state, {}, { id, kind: 'invalid', from, bottle: to });
  }
  const source = state.bottles[from];
  const record: PourRecord = { from, to, colour: source[source.length - 1], moved: result.moved };
  const status = getSessionStatus(result.bottles, state.capacity);
  const completesTarget = isBottleComplete(result.bottles[to], state.capacity);
  return emit(
    state,
    {
      bottles: result.bottles,
      selected: null,
      history: [...state.history, record],
      status,
      activePour: animate ? { ...record, id, completesTarget } : null,
    },
    { id, kind: 'pour', pour: record, completesTarget, animated: animate, status },
  );
}

function reduceTap(state: SessionState, index: number, animate: boolean): SessionState {
  if (state.status === 'won' || state.activePour !== null) {
    return state;
  }
  if (!isBottleIndex(state.bottles, index)) {
    return state;
  }
  const id = state.nextEventId;
  const { selected } = state;
  if (selected === null) {
    const bottle = state.bottles[index];
    if (bottle.length === 0 || isBottleComplete(bottle, state.capacity)) {
      return state;
    }
    return emit(state, { selected: index }, { id, kind: 'select', bottle: index });
  }
  if (selected === index) {
    return emit(state, { selected: null }, { id, kind: 'deselect', bottle: index });
  }
  return pourSelected(state, selected, index, animate);
}

function reducePourFinished(state: SessionState, id: number): SessionState {
  const { activePour } = state;
  if (activePour === null || activePour.id !== id) {
    return state;
  }
  const { from, to, colour, moved, completesTarget } = activePour;
  return emit(
    state,
    { activePour: null },
    {
      id: state.nextEventId,
      kind: 'settled',
      pour: { from, to, colour, moved },
      completesTarget,
      status: state.status,
    },
  );
}

/**
 * The session reducer. Pure: it never changes its input, and an ignored action returns the same
 * state object. Taps are ignored after a win and while a pour animates; the status is recomputed
 * only after a pour, so a stuck board still accepts taps.
 */
export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  if (action.type === 'tap') {
    return reduceTap(state, action.index, action.animate);
  }
  return reducePourFinished(state, action.id);
}
