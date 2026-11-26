import { useReducer } from 'react';

/** A reducer that never changes its state: the value set on mount stays. */
function keep<T>(state: T): T {
  return state;
}

/**
 * A value worked out once, when the component mounts, and kept for the component's life. Unlike
 * `useMemo`, React never recomputes it. `compute` runs as a lazy initialiser, outside the render
 * body, so it may read the clock or a store snapshot.
 */
export function useMountValue<T>(compute: () => T): T {
  const [value] = useReducer(keep<T>, undefined, compute);
  return value;
}
