import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * The Firebase Android config. The product owner supplies it; it stays gitignored. EAS builds get
 * it from the `GOOGLE_SERVICES_JSON` file environment variable, whose value is the file's path.
 */
const GOOGLE_SERVICES_FILE = './google-services.json';

/** Keeps Room databases' constructors through R8; see the expo-build-properties plugin below. */
export const ROOM_KEEP_RULE = '-keep class * extends androidx.room.RoomDatabase { <init>(); }';

/** The game's EAS project (`eas init`), owned by the Expo account below. */
export const EAS_PROJECT_ID = '0fe26bc4-da12-4361-b4fd-cbf774db9bff';
export const EXPO_OWNER = 'mukeshbuwade2017s-team';

/** Where the app checks for EAS Update (over-the-air) updates: the EAS project's update URL. */
export const EAS_UPDATE_URL = `https://u.expo.dev/${EAS_PROJECT_ID}`;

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
 * and runs before the file is supplied (with Firebase Analytics, Remote Config and Crashlytics off).
 */
export function createAppConfig({
  hasGoogleServicesFile,
  googleServicesFile = GOOGLE_SERVICES_FILE,
  admobAndroidAppId,
}: {
  hasGoogleServicesFile: boolean;
  /** The file's path, when it is not `./google-services.json` (EAS builds). */
  googleServicesFile?: string;
  admobAndroidAppId: string;
}): ExpoConfig {
  return {
    name: 'Water Sort: Liquid Color',
    slug: 'water-sort',
    owner: EXPO_OWNER,
    version: '1.0.0',
    // A build only takes updates with its own runtime version. The fingerprint is a hash of the
    // native project (native modules, config plugins, the native parts of this config), so an
    // update never reaches a build whose native code it does not match. Any native change needs a
    // new build; JavaScript and asset changes can ship with `eas update`.
    runtimeVersion: { policy: 'fingerprint' },
    updates: {
      url: EAS_UPDATE_URL,
    },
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
      ...(hasGoogleServicesFile ? { googleServicesFile } : {}),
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
      [
        'expo-build-properties',
        {
          android: {
            // Google Mobile Ads brings WorkManager 2.7, which creates its Room database by class
            // name. R8 (on in release builds) drops that constructor without this rule, and the
            // release app crashes at launch.
            extraProguardRules: ROOM_KEEP_RULE,
          },
        },
      ],
      // Crashlytics' plugin adds its Gradle plugin, which needs the app plugin's google-services setup.
      ...(hasGoogleServicesFile
        ? ['@react-native-firebase/app', '@react-native-firebase/crashlytics']
        : []),
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
    extra: {
      eas: { projectId: EAS_PROJECT_ID },
    },
  };
}

export default ({ projectRoot }: ConfigContext): ExpoConfig => {
  const rawAdmobAppId = process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID;
  const trimmedAdmobAppId = rawAdmobAppId?.trim() ?? '';
  if (trimmedAdmobAppId !== '' && !ADMOB_APP_ID_PATTERN.test(trimmedAdmobAppId)) {
    console.warn(INVALID_ADMOB_APP_ID_WARNING);
  }
  const easGoogleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim() || undefined;
  return createAppConfig({
    hasGoogleServicesFile: existsSync(
      easGoogleServicesFile ?? `${projectRoot}/google-services.json`,
    ),
    googleServicesFile: easGoogleServicesFile,
    admobAndroidAppId: resolveAdmobAndroidAppId(rawAdmobAppId),
  });
};
