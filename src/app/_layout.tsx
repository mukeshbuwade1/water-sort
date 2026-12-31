import { LilitaOne_400Regular } from '@expo-google-fonts/lilita-one';
// One import per weight: the package's main entry requires all 14 Rubik files, and Metro would
// put every one of them in the app.
import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_600SemiBold } from '@expo-google-fonts/rubik/600SemiBold';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, type ErrorBoundaryProps, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { startAccount } from '@/account';
import { startAds } from '@/ads';
import { useGameAudio } from '@/audio';
import { startCloudSave } from '@/cloud-save';
import { AppBannerLayout } from '@/components/ads/app-banner';
import { ErrorFallback } from '@/components/error/error-fallback';
import { GameColors } from '@/constants/theme';
import { startGuestAuth } from '@/firebase';
import { startDailyRewardSession } from '@/game-ui/daily-reward-session';
import { useIsPlayerReady } from '@/hooks/use-player';
import { KitProviders } from '@/kit/kit-providers';
import { reportWarning, startSentry } from '@/monitoring';
import { startNativeFirebase } from '@/native-firebase';
import { startPlayerHydration } from '@/player/store';
import { startRemoteSettings } from '@/remote-settings/start';

/** Home sits below every other screen, so a cold deep link into the game can go back to Home. */
export const unstable_settings = { anchor: 'index' };

// First, so Crashlytics and Sentry (when this build has them) catch errors from here on.
startNativeFirebase();
startSentry();
SplashScreen.preventAutoHideAsync().catch((error: unknown) =>
  reportWarning('Could not keep the splash screen visible', error),
);
startPlayerHydration();
// The date the daily reward last opened by itself, so it opens on the first launch of each day only.
void startDailyRewardSession();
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

/**
 * Expo Router draws this instead of the layout and its screens when one throws while drawing, so
 * the player gets a way to try again rather than a blank screen.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  // `retry` returns a promise that never rejects; the catch only satisfies the promise rules.
  return <ErrorFallback error={error} retry={() => void retry().catch(() => undefined)} />;
}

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
      reportWarning('Could not load the game fonts; using the system font', error);
    }
  }, [error]);

  if (!isReady) {
    return null;
  }

  return (
    <KitProviders>
      <ThemeProvider value={NAVIGATION_THEME}>
        {/* Every screen is violet, so the status bar is always light. */}
        <StatusBar style="light" />
        {/* The banner sits under every screen, so it stays put while the screens change. */}
        <AppBannerLayout>
          <Stack screenOptions={SCREEN_OPTIONS} />
        </AppBannerLayout>
      </ThemeProvider>
    </KitProviders>
  );
}
