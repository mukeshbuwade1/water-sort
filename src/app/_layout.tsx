import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
import {
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_600SemiBold,
  Rubik_700Bold,
} from '@expo-google-fonts/rubik';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { startAccount } from '@/account';
import { startAds } from '@/ads';
import { useGameAudio } from '@/audio';
import { startCloudSave } from '@/cloud-save';
import { GameColors } from '@/constants/theme';
import { startGuestAuth } from '@/firebase';
import { useIsPlayerReady } from '@/hooks/use-player';
import { KitProviders } from '@/kit/kit-providers';
import { KitStatusBar } from '@/kit/use-kit-status-bar';
import { startNativeFirebase } from '@/native-firebase';
import { startPlayerHydration } from '@/player/store';
import { startRemoteSettings } from '@/remote-settings/start';

/** The tabs sit below every other screen, so a cold deep link into the game can go back to Home. */
export const unstable_settings = { anchor: '(tabs)' };

// First, so Crashlytics (when this build has it) catches errors from here on.
startNativeFirebase();
SplashScreen.preventAutoHideAsync().catch((error: unknown) =>
  console.warn('Could not keep the splash screen visible', error),
);
startPlayerHydration();
// Remote settings load in the background; nothing waits on them.
startRemoteSettings();

/** The game draws the same in light and dark mode, so navigation always uses one dark theme. */
const NAVIGATION_THEME: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: GameColors.backgroundTop,
    card: GameColors.backgroundTop,
  },
};

/** No screen shows a native header; each game screen draws its own top row. */
const SCREEN_OPTIONS = { headerShown: false };

export default function RootLayout() {
  // Mounted here, once, so the music keeps playing across every screen; the splash never waits on it.
  useGameAudio();
  const [loaded, error] = useFonts({
    LilitaOne_400Regular,
    Rubik_400Regular,
    Rubik_500Medium,
    Rubik_600SemiBold,
    Rubik_700Bold,
    ...MaterialCommunityIcons.font,
  });
  const isPlayerReady = useIsPlayerReady();
  // The splash stays up until the fonts have settled and the stored player document has loaded.
  const isReady = (loaded || error !== null) && isPlayerReady;

  useEffect(() => {
    if (isReady) {
      SplashScreen.hide();
    }
  }, [isReady]);

  // Ads start once Home can show (the consent form, when required, appears over it). Nothing waits
  // on them, and in Expo Go, on iOS and on web they stay off.
  useEffect(() => {
    if (isReady) {
      startAds();
    }
  }, [isReady]);

  // Guest sign-in, cloud save and the account state run in the background once player data has
  // loaded; nothing waits on them. There is no sign-in at launch.
  useEffect(() => {
    if (isPlayerReady) {
      startGuestAuth();
      startCloudSave();
      startAccount();
    }
  }, [isPlayerReady]);

  useEffect(() => {
    if (error) {
      console.warn('Could not load the game fonts; using the system font', error);
    }
  }, [error]);

  if (!isReady) {
    return null;
  }

  return (
    <KitProviders>
      <ThemeProvider value={NAVIGATION_THEME}>
        <KitStatusBar />
        <Stack screenOptions={SCREEN_OPTIONS} />
      </ThemeProvider>
    </KitProviders>
  );
}
