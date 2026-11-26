import { useEffect, useReducer } from 'react';

import { type Bottles, type Level } from '@/game';
import {
  type ActivePour,
  createSessionState,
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
  tapBottle: (index: number) => void;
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
    tapBottle,
  };
}
