import { useRef } from 'react';

/**
 * Guards a component's action buttons so they act at most once while it stays mounted, even when
 * repeated presses arrive before React re-renders. `actOnce(action)` runs `action` unless an
 * earlier one already acted; an action that returns false did not act, and leaves the guard open.
 * Remounting the component (showing it again) opens the guard again.
 */
export function useActOnce(): (action: () => boolean | void) => void {
  const hasActedRef = useRef(false);

  return function actOnce(action: () => boolean | void) {
    if (hasActedRef.current) {
      return;
    }
    hasActedRef.current = true;
    if (action() === false) {
      hasActedRef.current = false;
    }
  };
}
