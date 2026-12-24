import { useEffect, useReducer } from 'react';

import { type Bottles, type Level } from '@/game';
import {
  type ActivePour,
  canAddBottle,
  canReset,
  canUndo,
  createSessionState,
  getHelperUses,
  needsResetConfirmation,
  type PourRecord,
  type SessionEvent,
  sessionReducer,
  type SessionStatus,
} from '@/game-ui/session';

export type GameSession = {
  level: Level;
  bottles: Bottles;
  capacity: number;
  selected: number | null;
  history: readonly PourRecord[];
  status: SessionStatus;
  activePour: ActivePour | null;
  /** True while a pour animates or after a win: bottle taps are ignored. */
  isInputLocked: boolean;
  lastEvent: SessionEvent | null;
  /** Starts at 1 and goes up by 1 on every reset. */
  attempt: number;
  /** Undos in this attempt, free and paid. */
  undosUsed: number;
  /** Bottles added to this board; a reset keeps them. */
  bottlesAdded: number;
  /** Undos plus added bottles; a reset clears the undos and keeps the bottles. */
  helperUses: number;
  canUndo: boolean;
  canAddBottle: boolean;
  canReset: boolean;
  needsResetConfirmation: boolean;
  tapBottle: (index: number) => void;
  /** Dispatch only: paying for a helper is the caller's job. */
  undo: () => void;
  addBottle: () => void;
  reset: () => void;
};

type GameSessionOptions = {
  /** Length of a pour animation. 0 applies pours instantly and never locks input. */
  pourDurationMs: number;
};

/**
 * One play session of a generated level. It wraps `sessionReducer` and owns the timer that
 * finishes an animated pour, so input always unlocks even if an animation callback is dropped.
 * The level is read once, on mount: remount (for example with a `key`) to start another level.
 */
export function useGameSession(level: Level, options: GameSessionOptions): GameSession {
  const { pourDurationMs } = options;
  const [state, dispatch] = useReducer(sessionReducer, level, createSessionState);
  const activePourId = state.activePour?.id ?? null;

  useEffect(() => {
    if (activePourId === null) {
      return undefined;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'pourFinished', id: activePourId });
    }, pourDurationMs);
    return () => clearTimeout(timer);
  }, [activePourId, pourDurationMs]);

  function tapBottle(index: number) {
    dispatch({ type: 'tap', index, animate: pourDurationMs > 0 });
  }

  return {
    level,
    bottles: state.bottles,
    capacity: state.capacity,
    selected: state.selected,
    history: state.history,
    status: state.status,
    activePour: state.activePour,
    isInputLocked: state.activePour !== null || state.status === 'won',
    lastEvent: state.lastEvent,
    attempt: state.attempt,
    undosUsed: state.undosUsed,
    bottlesAdded: state.bottlesAdded,
    helperUses: getHelperUses(state),
    canUndo: canUndo(state),
    canAddBottle: canAddBottle(state),
    canReset: canReset(state),
    needsResetConfirmation: needsResetConfirmation(state),
    tapBottle,
    undo: () => dispatch({ type: 'undo' }),
    addBottle: () => dispatch({ type: 'addBottle' }),
    reset: () => dispatch({ type: 'reset' }),
  };
}
