import { useTheme } from '@mukeshbuwade1/game-ui';
import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';

/**
 * While a screen built on the kit has focus, the status bar's text suits the kit's light or dark
 * theme. The game's other screens are still dark, so the text goes back to light when focus
 * leaves. Once every screen is on the kit, the root layout sets it once instead.
 */
export function useKitStatusBar(): void {
  const { scheme } = useTheme();

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(scheme === 'dark' ? 'light' : 'dark');
      return () => setStatusBarStyle('light');
    }, [scheme]),
  );
}
