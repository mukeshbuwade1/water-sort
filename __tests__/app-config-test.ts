import { type ExpoConfig } from 'expo/config';

import {
  AD_ID_PERMISSION,
  AD_SERVICES_PERMISSIONS,
  LEVELPLAY_PLUGIN,
  ADMOB_SAMPLE_ANDROID_APP_ID,
  isSentryBuild,
  createAppConfig,
  isAdsBuild,
  NO_DEVICE_TRANSFER_PLUGIN,
  RELEASE_SIZE_PROPERTIES,
  resolveAdmobAndroidAppId,
  resolveSentryBuild,
  ROOM_KEEP_RULE,
  SENTRY_COLLECTION_OPTIONS,
  sentryEnvironment,
} from '../app.config';
import { areAdsEnabled } from '../src/ads/env';
import { SENTRY_COLLECTION_OPTIONS as APP_SENTRY_COLLECTION_OPTIONS } from '../src/monitoring/sentry-config';

const SENTRY_DSN = 'https://abc@o1.ingest.sentry.io/42';

/**
 * Every key and value `app.json` had on `main`, plus the AdMob sample app ID plugin (AC-3), with
 * the game's own icon and splash colours, unused permissions and (without ads) the Advertising ID
 * and the Privacy Sandbox ad permissions blocked, Android backup and device transfer off, and EAS
 * Update set up.
 */
const CONFIG_WITHOUT_GOOGLE_SERVICES: ExpoConfig = {
  name: 'Water Sort: Liquid Color',
  slug: 'water-sort',
  owner: 'mukeshbuwade2017s-team',
  version: '1.0.0',
  runtimeVersion: { policy: 'fingerprint' },
  updates: {
    url: 'https://u.expo.dev/0fe26bc4-da12-4361-b4fd-cbf774db9bff',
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
    adaptiveIcon: {
      backgroundColor: '#2A1170',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    allowBackup: false,
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'com.google.android.gms.permission.AD_ID',
      'android.permission.ACCESS_ADSERVICES_AD_ID',
      'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
      'android.permission.ACCESS_ADSERVICES_TOPICS',
    ],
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
      { androidAppId: 'ca-app-pub-3940256099942544~3347511713', delayAppMeasurementInit: true },
    ],
    './plugins/with-levelplay',
    [
      'expo-build-properties',
      {
        android: {
          extraProguardRules: '-keep class * extends androidx.room.RoomDatabase { <init>(); }',
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          gifEnabled: false,
          webpEnabled: false,
        },
      },
    ],
    './plugins/with-no-device-transfer',
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    eas: { projectId: '0fe26bc4-da12-4361-b4fd-cbf774db9bff' },
  },
};

function pluginNames(config: ExpoConfig): string[] {
  return (config.plugins ?? []).map((plugin) =>
    typeof plugin === 'string' ? plugin : (plugin[0] ?? ''),
  );
}

describe('createAppConfig without google-services.json (AC-3)', () => {
  const config = createAppConfig({
    hasGoogleServicesFile: false,
    admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
  });

  it('keeps every app.json value and adds only the AdMob and LevelPlay plugins', () => {
    expect(config).toEqual(CONFIG_WITHOUT_GOOGLE_SERVICES);
  });

  it('places the AdMob plugin right after expo-splash-screen, and the device transfer plugin last', () => {
    expect(pluginNames(config)).toEqual([
      'expo-router',
      'expo-splash-screen',
      'react-native-google-mobile-ads',
      LEVELPLAY_PLUGIN,
      'expo-build-properties',
      NO_DEVICE_TRANSFER_PLUGIN,
    ]);
  });

  it('has no React Native Firebase config', () => {
    expect(config.android).not.toHaveProperty('googleServicesFile');
    expect(pluginNames(config).some((name) => name.startsWith('@react-native-firebase/'))).toBe(
      false,
    );
  });
});

describe('createAppConfig with google-services.json (AC-4)', () => {
  const config = createAppConfig({
    hasGoogleServicesFile: true,
    admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
  });

  it('adds the Android google-services file, then the RNFB app and Crashlytics plugins last', () => {
    expect(config).toEqual({
      ...CONFIG_WITHOUT_GOOGLE_SERVICES,
      android: {
        ...CONFIG_WITHOUT_GOOGLE_SERVICES.android,
        googleServicesFile: './google-services.json',
      },
      plugins: [
        ...(CONFIG_WITHOUT_GOOGLE_SERVICES.plugins ?? []),
        '@react-native-firebase/app',
        '@react-native-firebase/crashlytics',
      ],
    });
  });

  it('adds no analytics plugin and no iOS key', () => {
    expect(pluginNames(config)).not.toContain('@react-native-firebase/analytics');
    expect(config.ios).toEqual({ icon: './assets/expo.icon' });
  });

  it('sets build properties for Android only (the R8 keep rule and the release size settings)', () => {
    const buildProperties = config.plugins?.find(
      (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-build-properties',
    );
    expect(buildProperties).toEqual([
      'expo-build-properties',
      { android: { extraProguardRules: ROOM_KEEP_RULE, ...RELEASE_SIZE_PROPERTIES } },
    ]);
  });

  it('turns on R8 wherever resource shrinking is on, and leaves out GIF and WebP decoding', () => {
    expect(RELEASE_SIZE_PROPERTIES).toEqual({
      enableMinifyInReleaseBuilds: true,
      enableShrinkResourcesInReleaseBuilds: true,
      gifEnabled: false,
      webpEnabled: false,
    });
  });
});

describe('resolveAdmobAndroidAppId (AC-2)', () => {
  it('uses the sample app ID when the variable is missing, empty or whitespace', () => {
    expect(resolveAdmobAndroidAppId(undefined)).toBe(ADMOB_SAMPLE_ANDROID_APP_ID);
    expect(resolveAdmobAndroidAppId('')).toBe(ADMOB_SAMPLE_ANDROID_APP_ID);
    expect(resolveAdmobAndroidAppId('   ')).toBe(ADMOB_SAMPLE_ANDROID_APP_ID);
  });

  it('trims and accepts a valid app ID', () => {
    expect(resolveAdmobAndroidAppId(' ca-app-pub-1234567890123456~1234567890 ')).toBe(
      'ca-app-pub-1234567890123456~1234567890',
    );
  });

  it('rejects malformed values and ad unit IDs', () => {
    expect(resolveAdmobAndroidAppId('ca-app-pub-123~456')).toBe(ADMOB_SAMPLE_ANDROID_APP_ID);
    expect(resolveAdmobAndroidAppId('ca-app-pub-1234567890123456/1234567890')).toBe(
      ADMOB_SAMPLE_ANDROID_APP_ID,
    );
    expect(resolveAdmobAndroidAppId('abc')).toBe(ADMOB_SAMPLE_ANDROID_APP_ID);
  });

  it('is the sample app ID from Google', () => {
    expect(ADMOB_SAMPLE_ANDROID_APP_ID).toBe('ca-app-pub-3940256099942544~3347511713');
  });
});

describe('createAppConfig with a custom AdMob app ID (AC-2)', () => {
  it('passes the ID to the AdMob plugin, with app measurement delayed', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: false,
      admobAndroidAppId: 'ca-app-pub-1234567890123456~1234567890',
    });
    expect(config.plugins).toContainEqual([
      'react-native-google-mobile-ads',
      { androidAppId: 'ca-app-pub-1234567890123456~1234567890', delayAppMeasurementInit: true },
    ]);
    expect(config).toEqual({
      ...CONFIG_WITHOUT_GOOGLE_SERVICES,
      plugins: [
        ...(CONFIG_WITHOUT_GOOGLE_SERVICES.plugins ?? []).slice(0, 2),
        [
          'react-native-google-mobile-ads',
          { androidAppId: 'ca-app-pub-1234567890123456~1234567890', delayAppMeasurementInit: true },
        ],
        ...(CONFIG_WITHOUT_GOOGLE_SERVICES.plugins ?? []).slice(3),
      ],
    });
  });
});

describe('createAppConfig on EAS', () => {
  it('points React Native Firebase at the file from GOOGLE_SERVICES_JSON', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: true,
      googleServicesFile: '/home/expo/workingdir/google-services.json',
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
    });
    expect(config.android?.googleServicesFile).toBe('/home/expo/workingdir/google-services.json');
  });

  it('takes EAS Update updates from the project, matched by native fingerprint', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: true,
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
    });
    expect(config.updates).toEqual({
      url: 'https://u.expo.dev/0fe26bc4-da12-4361-b4fd-cbf774db9bff',
    });
    expect(config.runtimeVersion).toEqual({ policy: 'fingerprint' });
  });

  it('belongs to the EAS project', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: false,
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
    });
    expect(config).toMatchObject({
      owner: 'mukeshbuwade2017s-team',
      extra: { eas: { projectId: '0fe26bc4-da12-4361-b4fd-cbf774db9bff' } },
    });
  });
});

describe('createAppConfig and the ads switch', () => {
  it('blocks the Advertising ID and the AdServices ad permissions by default, and keeps the AdMob plugin', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: false,
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
    });
    expect(config.android?.blockedPermissions).toEqual(
      expect.arrayContaining([AD_ID_PERMISSION, ...AD_SERVICES_PERMISSIONS]),
    );
    expect(pluginNames(config)).toContain('react-native-google-mobile-ads');
  });

  it('keeps the device transfer plugin with or without ads', () => {
    for (const adsEnabled of [false, true]) {
      const config = createAppConfig({
        hasGoogleServicesFile: false,
        admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
        adsEnabled,
      });
      expect(config.android?.allowBackup).toBe(false);
      expect(pluginNames(config)).toContain(NO_DEVICE_TRANSFER_PLUGIN);
    }
  });

  it('allows the Advertising ID and the AdServices permissions in a build with ads, and changes nothing else', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: false,
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
      adsEnabled: true,
    });
    expect(config).toEqual({
      ...CONFIG_WITHOUT_GOOGLE_SERVICES,
      android: {
        ...CONFIG_WITHOUT_GOOGLE_SERVICES.android,
        blockedPermissions: [
          'android.permission.SYSTEM_ALERT_WINDOW',
          'android.permission.READ_EXTERNAL_STORAGE',
          'android.permission.WRITE_EXTERNAL_STORAGE',
        ],
      },
    });
  });

  it('reads EXPO_PUBLIC_ADS_ENABLED exactly like the app does', () => {
    for (const raw of [undefined, '', ' ', 'true', 'TRUE', ' True ', 'false', '1', 'yes']) {
      expect(isAdsBuild(raw)).toBe(areAdsEnabled(raw));
    }
  });
});

describe('createAppConfig and the Sentry switch', () => {
  it('has no Sentry plugin by default', () => {
    expect(JSON.stringify(CONFIG_WITHOUT_GOOGLE_SERVICES.plugins)).not.toContain('sentry');
  });

  it('adds the Sentry plugin last when the build has a DSN, starting the native SDK at launch', () => {
    const config = createAppConfig({
      hasGoogleServicesFile: true,
      admobAndroidAppId: ADMOB_SAMPLE_ANDROID_APP_ID,
      sentry: { dsn: SENTRY_DSN, environment: 'preview' },
    });
    expect(config.plugins?.at(-1)).toEqual([
      '@sentry/react-native/expo',
      {
        useNativeInit: true,
        options: { dsn: SENTRY_DSN, environment: 'preview', ...SENTRY_COLLECTION_OPTIONS },
      },
    ]);
  });

  it('collects exactly what the app asks Sentry to collect', () => {
    expect(SENTRY_COLLECTION_OPTIONS).toEqual(APP_SENTRY_COLLECTION_OPTIONS);
  });
});

describe('resolveSentryBuild', () => {
  it('is null without a valid DSN, whatever the profile', () => {
    expect(resolveSentryBuild(undefined, 'production')).toBeNull();
    expect(resolveSentryBuild('', 'production')).toBeNull();
    expect(resolveSentryBuild('https://o1.ingest.sentry.io/42', 'production')).toBeNull();
  });

  it('takes the trimmed DSN and the EAS build profile as the environment', () => {
    expect(resolveSentryBuild(` ${SENTRY_DSN} `, 'preview')).toEqual({
      dsn: SENTRY_DSN,
      environment: 'preview',
    });
    expect(resolveSentryBuild(SENTRY_DSN, 'production')?.environment).toBe('production');
  });

  it('counts a local build, with no EAS build profile, as production', () => {
    expect(sentryEnvironment(undefined)).toBe('production');
    expect(sentryEnvironment('  ')).toBe('production');
  });
});

describe('isSentryBuild (the same rule as the app uses)', () => {
  it('is true only for a well-formed DSN', () => {
    expect(isSentryBuild('https://abc@o1.ingest.sentry.io/42')).toBe(true);
    expect(isSentryBuild(' https://abc@o1.ingest.sentry.io/42 ')).toBe(true);
    expect(isSentryBuild(undefined)).toBe(false);
    expect(isSentryBuild('')).toBe(false);
    expect(isSentryBuild('https://o1.ingest.sentry.io/42')).toBe(false);
  });
});
