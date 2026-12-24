/**
 * The game session: board, selection, move history, status and helper counts, driven by a pure
 * reducer. It holds no React, React Native or animation code, so every rule is unit-tested in Node.
 */
import { MAX_ADDED_BOTTLES_PER_ATTEMPT } from '@/constants/economy';
import {
  type Bottles,
  type ColourId,
  isBottleComplete,
  isSolved,
  isStuck,
  type Level,
  pour,
} from '@/game';
import { freeUndosLeft } from '@/player/free-undos';
import { getRemoteSettings } from '@/remote-settings';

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
    }
  | { id: number; kind: 'undo'; pour: PourRecord }
  | { id: number; kind: 'addBottle'; bottle: number }
  | { id: number; kind: 'reset' };

export type SessionState = {
  capacity: number;
  bottles: Bottles;
  selected: number | null;
  history: readonly PourRecord[];
  status: SessionStatus;
  activePour: ActivePour | null;
  lastEvent: SessionEvent | null;
  nextEventId: number;
  /** The level's starting layout (the same reference as `level.bottles`), restored by a reset. */
  startBottles: Bottles;
  /**
   * Undos in this attempt, free and paid, for the stars and the reset check. The free undos are
   * counted per player instead, in the player document (`freeUndosUsed`).
   */
  undosUsed: number;
  /** Bottles added to this board. A reset keeps them, so they carry into the next attempt. */
  bottlesAdded: number;
  /** Starts at 1 and goes up by 1 on every reset. */
  attempt: number;
};

export type SessionAction =
  | { type: 'tap'; index: number; animate: boolean }
  | { type: 'pourFinished'; id: number }
  | { type: 'undo' }
  | { type: 'addBottle' }
  | { type: 'reset' };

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
    startBottles: level.bottles,
    undosUsed: 0,
    bottlesAdded: 0,
    attempt: 1,
  };
}

/**
 * The player's free undos left, out of the free undos per player (remote settings). They are
 * counted across every level and attempt: `freeUndosUsed` is the player document's count.
 */
export function getFreeUndosLeft(freeUndosUsed: number): number {
  return freeUndosLeft(freeUndosUsed, getRemoteSettings().freeUndosPerPlayer);
}

/** Coins the next undo costs: nothing while the player has free undos left, then the undo price. */
export function getUndoCost(freeUndosUsed: number): number {
  return getFreeUndosLeft(freeUndosUsed) > 0 ? 0 : getRemoteSettings().undoCostCoins;
}

/** There is a pour to take back, the level is not won and no pour is animating. */
export function canUndo(state: SessionState): boolean {
  return state.history.length > 0 && state.status !== 'won' && state.activePour === null;
}

export function canAddBottle(state: SessionState): boolean {
  return state.bottlesAdded < MAX_ADDED_BOTTLES_PER_ATTEMPT && state.status !== 'won';
}

export function canReset(state: SessionState): boolean {
  return state.status !== 'won';
}

/** A reset would throw away a pour (even one since undone). Added bottles are kept. */
export function needsResetConfirmation(state: SessionState): boolean {
  return state.history.length > 0 || state.undosUsed > 0;
}

/** Helpers used in this attempt: every undo, free or paid, and every added bottle on the board. */
export function getHelperUses(state: SessionState): number {
  return state.undosUsed + state.bottlesAdded;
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

/** True when `record` can be taken back: its top `moved` units in `to` are `colour`, and they fit. */
function matchesBoard(bottles: Bottles, capacity: number, record: PourRecord): boolean {
  const { from, to, colour, moved } = record;
  if (!isBottleIndex(bottles, from) || !isBottleIndex(bottles, to) || from === to) {
    return false;
  }
  const target = bottles[to];
  if (!Number.isInteger(moved) || moved < 1 || moved > target.length) {
    return false;
  }
  if (bottles[from].length + moved > capacity) {
    return false;
  }
  return target.slice(target.length - moved).every((unit) => unit === colour);
}

/**
 * The board with `record` taken back: `moved` units of `colour` leave the top of `to` and return
 * to `from`. Only those two bottles are new arrays. Null when the record no longer fits the board.
 */
function revertPour(bottles: Bottles, capacity: number, record: PourRecord): Bottles | null {
  if (!matchesBoard(bottles, capacity, record)) {
    return null;
  }
  const { from, to, colour, moved } = record;
  const next = [...bottles];
  next[to] = bottles[to].slice(0, bottles[to].length - moved);
  next[from] = [...bottles[from], ...new Array<ColourId>(moved).fill(colour)];
  return next;
}

/** Takes back the last pour. Added bottles stay on the board. */
function reduceUndo(state: SessionState): SessionState {
  if (!canUndo(state)) {
    return state;
  }
  const record = state.history[state.history.length - 1];
  const bottles = revertPour(state.bottles, state.capacity, record);
  if (bottles === null) {
    return state;
  }
  return emit(
    state,
    {
      bottles,
      history: state.history.slice(0, -1),
      selected: null,
      undosUsed: state.undosUsed + 1,
      status: getSessionStatus(bottles, state.capacity),
    },
    { id: state.nextEventId, kind: 'undo', pour: record },
  );
}

/**
 * Appends one empty bottle. The selection, history and any animating pour are kept, so a lifted
 * bottle can pour straight into the new one.
 */
function reduceAddBottle(state: SessionState): SessionState {
  if (!canAddBottle(state)) {
    return state;
  }
  const bottles = [...state.bottles, []];
  return emit(
    state,
    {
      bottles,
      bottlesAdded: state.bottlesAdded + 1,
      status: getSessionStatus(bottles, state.capacity),
    },
    { id: state.nextEventId, kind: 'addBottle', bottle: state.bottles.length },
  );
}

/**
 * Restores the starting layout, followed by an empty bottle for each one added, and opens a new
 * attempt, even mid-pour or with nothing changed. The
 * cancelled pour's later `pourFinished` is ignored, because no pour is active any more.
 */
function reduceReset(state: SessionState): SessionState {
  if (!canReset(state)) {
    return state;
  }
  const added = Array.from({ length: state.bottlesAdded }, () => []);
  const bottles = added.length > 0 ? [...state.startBottles, ...added] : state.startBottles;
  return emit(
    state,
    {
      bottles,
      history: [],
      selected: null,
      activePour: null,
      undosUsed: 0,
      status: getSessionStatus(bottles, state.capacity),
      attempt: state.attempt + 1,
    },
    { id: state.nextEventId, kind: 'reset' },
  );
}

/**
 * The session reducer. Pure: it never changes its input, and an ignored action returns the same
 * state object. Taps are ignored after a win and while a pour animates; the status is recomputed
 * after a pour, an undo, an added bottle and a reset, so a stuck board still accepts taps.
 */
export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'tap':
      return reduceTap(state, action.index, action.animate);
    case 'pourFinished':
      return reducePourFinished(state, action.id);
    case 'undo':
      return reduceUndo(state);
    case 'addBottle':
      return reduceAddBottle(state);
    case 'reset':
      return reduceReset(state);
  }
}
