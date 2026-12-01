import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

/** The Firebase Android config. The product owner supplies it; it stays gitignored. */
const GOOGLE_SERVICES_FILE = './google-services.json';

/**
 * Google's documented sample AdMob app ID, used until the real app ID is supplied in
 * `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`. The Google Mobile Ads SDK crashes at launch without an Android
 * app ID, so a missing or malformed value falls back to this one.
 */
export const ADMOB_SAMPLE_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

/** An AdMob app ID: `ca-app-pub-`, 16 digits, `~`, 10 digits. */
const ADMOB_APP_ID_PATTERN = /^ca-app-pub-[0-9]{16}~[0-9]{10}$/;

const INVALID_ADMOB_APP_ID_WARNING =
  "EXPO_PUBLIC_ADMOB_ANDROID_APP_ID is not a valid AdMob app ID (ca-app-pub-<16 digits>~<10 digits>); using Google's sample app ID.";

/**
 * The AdMob Android app ID for the build: `raw`, trimmed, when it is a valid AdMob app ID, and
 * Google's sample app ID otherwise (undefined, empty, whitespace or malformed).
 */
export function resolveAdmobAndroidAppId(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? '';
  return ADMOB_APP_ID_PATTERN.test(trimmed) ? trimmed : ADMOB_SAMPLE_ANDROID_APP_ID;
}

/**
 * The whole app config. React Native Firebase is configured only when `google-services.json`
 * exists: its config plugin fails the prebuild without that file, so the development build builds
 * and runs before the file is supplied (with Firebase Analytics and Remote Config off).
 */
export function createAppConfig({
  hasGoogleServicesFile,
  admobAndroidAppId,
}: {
  hasGoogleServicesFile: boolean;
  admobAndroidAppId: string;
}): ExpoConfig {
  return {
    name: 'Water Sort: Liquid Color',
    slug: 'water-sort',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'watersort',
    userInterfaceStyle: 'automatic',
    ios: {
      icon: './assets/expo.icon',
    },
    android: {
      package: 'com.water.sort.game.puzzle',
      // The images are rendered from assets/brand by scripts/render-brand.mjs.
      adaptiveIcon: {
        backgroundColor: '#2A1170',
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
      // The prebuild template asks for drawing over other apps; the game never does.
      blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
      ...(hasGoogleServicesFile ? { googleServicesFile: GOOGLE_SERVICES_FILE } : {}),
    },
    web: {
      output: 'single',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          backgroundColor: '#2A1170',
          image: './assets/images/splash-icon.png',
          imageWidth: 160,
        },
      ],
      [
        'react-native-google-mobile-ads',
        // App measurement waits for `initialize()`, which the app calls only once consent allows ads.
        { androidAppId: admobAndroidAppId, delayAppMeasurementInit: true },
      ],
      ...(hasGoogleServicesFile ? ['@react-native-firebase/app'] : []),
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  };
}

export default ({ projectRoot }: ConfigContext): ExpoConfig => {
  const rawAdmobAppId = process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID;
  const trimmedAdmobAppId = rawAdmobAppId?.trim() ?? '';
  if (trimmedAdmobAppId !== '' && !ADMOB_APP_ID_PATTERN.test(trimmedAdmobAppId)) {
    console.warn(INVALID_ADMOB_APP_ID_WARNING);
  }
  return createAppConfig({
    hasGoogleServicesFile: existsSync(`${projectRoot}/google-services.json`),
    admobAndroidAppId: resolveAdmobAndroidAppId(rawAdmobAppId),
  });
};
