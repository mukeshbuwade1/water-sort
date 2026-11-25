import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import { useFonts } from 'expo-font';
import { DarkTheme, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { GameColors } from '@/constants/theme';

SplashScreen.preventAutoHideAsync().catch((error: unknown) =>
  console.warn('Could not keep the splash screen visible', error),
);

/** The game draws the same in light and dark mode, so navigation always uses one dark theme. */
const NAVIGATION_THEME: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: GameColors.backgroundTop,
    card: GameColors.backgroundTop,
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({ LilitaOne_400Regular, ...MaterialCommunityIcons.font });

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hide();
    }
  }, [loaded, error]);

  useEffect(() => {
    if (error) {
      console.warn('Could not load the game fonts; using the system font', error);
    }
  }, [error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <ThemeProvider value={NAVIGATION_THEME}>
      <StatusBar style="light" />
      <AppTabs />
    </ThemeProvider>
  );
}
