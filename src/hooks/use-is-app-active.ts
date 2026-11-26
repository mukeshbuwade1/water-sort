import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

function subscribe(onChange: () => void): () => void {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

function getIsActive(): boolean {
  return AppState.currentState === 'active';
}

/**
 * True while the app is in the foreground. iOS `inactive` and `background`, Android `background`
 * and a hidden web tab all count as not active. It reads `AppState.currentState` first, then
 * follows its change events until unmount.
 */
export function useIsAppActive(): boolean {
  return useSyncExternalStore(subscribe, getIsActive, getIsActive);
}
