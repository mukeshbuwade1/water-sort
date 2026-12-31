import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * The Firebase Android config. The product owner supplies it; it stays gitignored. EAS builds get
 * it from the `GOOGLE_SERVICES_JSON` file environment variable, whose value is the file's path.
 */
const GOOGLE_SERVICES_FILE = './google-services.json';

/** Keeps Room databases' constructors through R8; see the expo-build-properties plugin below. */
export const ROOM_KEEP_RULE = '-keep class * extends androidx.room.RoomDatabase { <init>(); }';

/**
 * Android build properties that keep the release app small. R8 is on (the template's default, set
 * here so resource shrinking never runs without it), and `shrinkResources` drops the resources
 * nothing references. React Native's `<Image>` shows no GIFs or WebP in this game, so Fresco's GIF
 * and WebP decoders (about 0.8 MB of native code per ABI) stay out; Android 7 and later still
 * decode still WebP images on their own.
 */
export const RELEASE_SIZE_PROPERTIES = {
  enableMinifyInReleaseBuilds: true,
  enableShrinkResourcesInReleaseBuilds: true,
  gifEnabled: false,
  webpEnabled: false,
} as const;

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

/**
 * What Sentry may collect. The same values as `SENTRY_COLLECTION_OPTIONS` in
 * `src/monitoring/sentry-config.ts`, which the app passes to `Sentry.init` (a test keeps the two
 * equal, since this file can't import from `src`).
 */
export const SENTRY_COLLECTION_OPTIONS = {
  sendDefaultPii: false,
  tracesSampleRate: 0,
  attachScreenshot: false,
  attachViewHierarchy: false,
  maxBreadcrumbs: 50,
} as const;

/**
 * The Sentry environment for a build: its EAS build profile (`preview`, `production`), so issues
 * from testers' preview builds stay apart from players' ones. A local build counts as production.
 */
export function sentryEnvironment(buildProfile: string | undefined): string {
  return buildProfile?.trim() || 'production';
}

/** A build's Sentry setup: its DSN and environment. */
export type SentryBuild = Readonly<{ dsn: string; environment: string }>;

/**
 * Sentry's config plugin for a build that has it. `useNativeInit` starts Sentry's native SDK in
 * `MainApplication.onCreate`, from the `sentry.options.json` the plugin writes at prebuild, so a
 * crash before the JavaScript has loaded is reported too. The JavaScript `Sentry.init` then joins
 * that SDK and takes its environment from the same file.
 */
export function sentryPlugin({ dsn, environment }: SentryBuild): [string, Record<string, unknown>] {
  return [
    '@sentry/react-native/expo',
    { useNativeInit: true, options: { dsn, environment, ...SENTRY_COLLECTION_OPTIONS } },
  ];
}

/** The build's Sentry setup from its environment variables, or null when it has no valid DSN. */
export function resolveSentryBuild(
  rawDsn: string | undefined,
  buildProfile: string | undefined,
): SentryBuild | null {
  if (!isSentryBuild(rawDsn)) {
    return null;
  }
  return { dsn: rawDsn?.trim() ?? '', environment: sentryEnvironment(buildProfile) };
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
 * The Mobile Ads package (Google's consent form, and AdMob later) and its plugin stay in every build
 * (the SDK needs an app ID in the manifest or it crashes at launch). Ads are served by Unity
 * LevelPlay, whose adapters plugin stays too. `adsEnabled` only decides the Advertising ID permission. It is part of
 * the native fingerprint, so an over-the-air update made with ads on never reaches a build without
 * them.
 */
export function createAppConfig({
  hasGoogleServicesFile,
  googleServicesFile = GOOGLE_SERVICES_FILE,
  admobAndroidAppId,
  adsEnabled = false,
  sentry = null,
}: {
  hasGoogleServicesFile: boolean;
  /** The file's path, when it is not `./google-services.json` (EAS builds). */
  googleServicesFile?: string;
  admobAndroidAppId: string;
  /** `EXPO_PUBLIC_ADS_ENABLED` at build time; off by default. */
  adsEnabled?: boolean;
  /** Set when `EXPO_PUBLIC_SENTRY_DSN` is a valid DSN at build time; off by default. */
  sentry?: SentryBuild | null;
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
        { androidAppId: admobAndroidAppId, delayAppMeasurementInit: true },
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
            ...RELEASE_SIZE_PROPERTIES,
          },
        },
      ],
      NO_DEVICE_TRANSFER_PLUGIN,
      // Crashlytics' plugin adds its Gradle plugin, which needs the app plugin's google-services setup.
      ...(hasGoogleServicesFile
        ? ['@react-native-firebase/app', '@react-native-firebase/crashlytics']
        : []),
      // Sentry's plugin adds its Gradle plugin, which uploads source maps, and starts the native
      // SDK at launch. It reads the account from SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN,
      // so only a build with a DSN has it (it is part of the native fingerprint).
      ...(sentry === null ? [] : [sentryPlugin(sentry)]),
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
    sentry: resolveSentryBuild(process.env.EXPO_PUBLIC_SENTRY_DSN, process.env.EAS_BUILD_PROFILE),
  });
};
