import { AppState } from 'react-native';

/**
 * Whether background work (guest sign-in, cloud save) counts the app as in the foreground. Only
 * `background` and `inactive` count as not active, so the launch-time `unknown` is active and the
 * first attempt never waits for an event. (`useIsAppActive` is stricter: it needs `active`.)
 */
function isActiveState(state: string | null | undefined): boolean {
  return state !== 'background' && state !== 'inactive';
}

export function getIsAppActive(): boolean {
  return isActiveState(AppState.currentState);
}

/** Calls `listener` with the new value after every AppState change. */
export function subscribeAppActive(listener: (isActive: boolean) => void): () => void {
  const subscription = AppState.addEventListener('change', (state) =>
    listener(isActiveState(state)),
  );
  return () => subscription.remove();
}
