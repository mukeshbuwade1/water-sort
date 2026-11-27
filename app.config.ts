import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

/** The Firebase Android config. The product owner supplies it; it stays gitignored. */
const GOOGLE_SERVICES_FILE = './google-services.json';

/**
 * Google's documented sample AdMob app ID. `react-native-google-mobile-ads` is autolinked into the
 * development build, and the Google Mobile Ads SDK crashes at launch without an Android app ID.
 * The AdMob feature finishes the setup: the real app ID and consent.
 */
const ADMOB_SAMPLE_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

/**
 * The whole app config. React Native Firebase is configured only when `google-services.json`
 * exists: its config plugin fails the prebuild without that file, so the development build builds
 * and runs before the file is supplied (with Firebase Analytics and Remote Config off).
 */
export function createAppConfig({
  hasGoogleServicesFile,
}: {
  hasGoogleServicesFile: boolean;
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
      package: 'com.water.sort.puzzle.game',
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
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
          backgroundColor: '#208AEF',
          image: './assets/images/splash-icon.png',
          imageWidth: 76,
        },
      ],
      ['react-native-google-mobile-ads', { androidAppId: ADMOB_SAMPLE_ANDROID_APP_ID }],
      ...(hasGoogleServicesFile ? ['@react-native-firebase/app'] : []),
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  };
}

export default ({ projectRoot }: ConfigContext): ExpoConfig =>
  createAppConfig({ hasGoogleServicesFile: existsSync(`${projectRoot}/google-services.json`) });
