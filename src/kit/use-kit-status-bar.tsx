import { useTheme } from '@mukeshbuwade1/game-ui';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useSyncExternalStore } from 'react';

// How many screens built on the kit have focus now. A count, not a flag, so it is right whichever
// runs first when focus moves between two kit screens: the old one's blur or the new one's focus.
let focusedKitScreens = 0;
const listeners = new Set<() => void>();

function changeFocusedKitScreens(delta: 1 | -1) {
  focusedKitScreens += delta;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function isKitScreenFocused() {
  return focusedKitScreens > 0;
}

/** Marks a screen built on the kit while it has focus, for `KitStatusBar`. */
export function useKitStatusBar(): void {
  useFocusEffect(
    useCallback(() => {
      changeFocusedKitScreens(1);
      return () => changeFocusedKitScreens(-1);
    }, []),
  );
}

/**
 * The app's one status bar, mounted by the root layout. While a kit screen has focus its text suits
 * the kit's light or dark theme; the game's other screens are still dark, so it is light there.
 * Setting the style from the screens instead loses to this component, which React Native applies
 * again after them on a cold start. Once every screen is on the kit, drop `useKitStatusBar`.
 */
export function KitStatusBar() {
  const { scheme } = useTheme();
  const isKit = useSyncExternalStore(subscribe, isKitScreenFocused);
  return <StatusBar style={isKit && scheme !== 'dark' ? 'dark' : 'light'} />;
}
