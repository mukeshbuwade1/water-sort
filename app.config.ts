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
 * `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`. The consent form is looked up by this ID, and the classic
 * Google Mobile Ads SDK crashed at launch without one, so a missing or malformed value falls back to
 * this one.
 */
export const ADMOB_SAMPLE_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

/** An AdMob app ID: `ca-app-pub-`, 16 digits, `~`, 10 digits. */
const ADMOB_APP_ID_PATTERN = /^ca-app-pub-[0-9]{16}~[0-9]{10}$/;

/**
 * Permissions the game never uses. The prebuild template asks for drawing over other apps and for
 * shared storage (READ/WRITE_EXTERNAL_STORAGE); the game does neither.
 */
const ALWAYS_BLOCKED_PERMISSIONS = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
];

/**
 * The Advertising ID permission, which the Mobile Ads SDK and Firebase Analytics both merge in. A
 * build without ads blocks it, so Play's Advertising ID declaration can say the app doesn't use it
 * (`firebase.json` also turns off Firebase Analytics' own Advertising ID collection).
 */
export const AD_ID_PERMISSION = 'com.google.android.gms.permission.AD_ID';

/**
 * Android's Privacy Sandbox ad permissions (the AdServices ad ID, attribution reporting and
 * Topics), which the Mobile Ads SDK and Firebase Analytics also merge in. A build without ads blocks
 * them too, so nothing in it can reach an advertising ID or ad measurement through AdServices.
 */
export const AD_SERVICES_PERMISSIONS = [
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  'android.permission.ACCESS_ADSERVICES_TOPICS',
];

/** Path of the config plugin that keeps the game's data out of backups and device transfers. */
export const NO_DEVICE_TRANSFER_PLUGIN = './plugins/with-no-device-transfer';

/** Adds the Unity LevelPlay mediation adapters to the Android build (plugins/with-levelplay.js). */
export const LEVELPLAY_PLUGIN = './plugins/with-levelplay';

/** Turns off FCM's push token registration: the reminders are scheduled on the phone only. */
export const LOCAL_NOTIFICATIONS_ONLY_PLUGIN = './plugins/with-local-notifications-only';

/**
 * The comeback reminders' status bar icon and accent colour (the game's violet). The icon is
 * rendered by scripts/render-brand.mjs.
 */
export const NOTIFICATIONS_PLUGIN_OPTIONS = {
  icon: './assets/images/notification-icon.png',
  color: '#5B2FC4',
};

/**
 * Whether the build has ads: `EXPO_PUBLIC_ADS_ENABLED` is `true` (any case). The same rule as
 * `areAdsEnabled` in `src/ads/env.ts`, which the app reads at run time.
 */
export function isAdsBuild(raw: string | undefined): boolean {
  return raw?.trim().toLowerCase() === 'true';
}

/**
 * Whether the build has Sentry: `EXPO_PUBLIC_SENTRY_DSN` is a well-formed DSN. The same rule as
 * `isSentryBuild` in `src/monitoring/sentry-config.ts`, which the app reads at run time (this file
 * can't import from `src`).
 */
export function isSentryBuild(raw: string | undefined): boolean {
  return /^https:\/\/[^@\s/]+@[^\s/]+\/\d+$/.test(raw?.trim() ?? '');
}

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
 *
 * The Mobile Ads package (Google's consent form) and its plugin stay in every build, with the app ID
 * in the manifest. Ads are served by Unity LevelPlay, with Unity Ads and Google AdMob, whose
 * adapters plugin stays too. `adsEnabled` only decides the Advertising ID permission. It is part of
 * the native fingerprint, so an over-the-air update made with ads on never reaches a build without
 * them.
 */
export function createAppConfig({
  hasGoogleServicesFile,
  googleServicesFile = GOOGLE_SERVICES_FILE,
  admobAndroidAppId,
  adsEnabled = false,
  sentryEnabled = false,
}: {
  hasGoogleServicesFile: boolean;
  /** The file's path, when it is not `./google-services.json` (EAS builds). */
  googleServicesFile?: string;
  admobAndroidAppId: string;
  /** `EXPO_PUBLIC_ADS_ENABLED` at build time; off by default. */
  adsEnabled?: boolean;
  /** `EXPO_PUBLIC_SENTRY_DSN` is a valid DSN at build time; off by default. */
  sentryEnabled?: boolean;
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
      // No Android backup: it would copy the Firebase refresh token, the save and the granted
      // purchase tokens to Google Drive. On Android 12 and later this switch doesn't cover moving
      // to a new phone, so NO_DEVICE_TRANSFER_PLUGIN (below) excludes the data from that too.
      // Signed-in players get their save back from the cloud instead.
      allowBackup: false,
      blockedPermissions: adsEnabled
        ? ALWAYS_BLOCKED_PERMISSIONS
        : [...ALWAYS_BLOCKED_PERMISSIONS, AD_ID_PERMISSION, ...AD_SERVICES_PERMISSIONS],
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
        // Next Gen backend: LevelPlay's AdMob adapter brings Google's Next Gen SDK, which can't sit
        // beside the classic one (plugins/with-levelplay.js). The app uses this package only for
        // the consent form, which is the same on both.
        { androidAppId: admobAndroidAppId, delayAppMeasurementInit: true, androidSdk: 'nextgen' },
      ],
      LEVELPLAY_PLUGIN,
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
      // Local reminders (src/reminders). No exact-alarm permission: Play restricts it to alarm and
      // calendar apps, so a reminder can come a few minutes after its time.
      ['expo-notifications', NOTIFICATIONS_PLUGIN_OPTIONS],
      LOCAL_NOTIFICATIONS_ONLY_PLUGIN,
      NO_DEVICE_TRANSFER_PLUGIN,
      // Crashlytics' plugin adds its Gradle plugin, which needs the app plugin's google-services setup.
      ...(hasGoogleServicesFile
        ? ['@react-native-firebase/app', '@react-native-firebase/crashlytics']
        : []),
      // Sentry's plugin adds its Gradle plugin, which uploads source maps. It reads the account
      // from SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN, so only a build with a DSN has it
      // (it is part of the native fingerprint).
      ...(sentryEnabled ? ['@sentry/react-native/expo'] : []),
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
    adsEnabled: isAdsBuild(process.env.EXPO_PUBLIC_ADS_ENABLED),
    sentryEnabled: isSentryBuild(process.env.EXPO_PUBLIC_SENTRY_DSN),
  });
};
