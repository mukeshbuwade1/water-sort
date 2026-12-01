import { type ExpoConfig } from 'expo/config';

import { ADMOB_SAMPLE_ANDROID_APP_ID, createAppConfig, resolveAdmobAndroidAppId } from '../app.config';

/**
 * Every key and value `app.json` had on `main`, plus the AdMob sample app ID plugin (AC-3), with
 * the game's own icon and splash colours and the overlay permission blocked.
 */
const CONFIG_WITHOUT_GOOGLE_SERVICES: ExpoConfig = {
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
    adaptiveIcon: {
      backgroundColor: '#2A1170',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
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
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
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

  it('keeps every app.json value and adds only the AdMob plugin', () => {
    expect(config).toEqual(CONFIG_WITHOUT_GOOGLE_SERVICES);
  });

  it('places the AdMob plugin right after expo-splash-screen', () => {
    expect(pluginNames(config)).toEqual([
      'expo-router',
      'expo-splash-screen',
      'react-native-google-mobile-ads',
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

  it('adds the Android google-services file and the RNFB app plugin last', () => {
    expect(config).toEqual({
      ...CONFIG_WITHOUT_GOOGLE_SERVICES,
      android: {
        ...CONFIG_WITHOUT_GOOGLE_SERVICES.android,
        googleServicesFile: './google-services.json',
      },
      plugins: [...(CONFIG_WITHOUT_GOOGLE_SERVICES.plugins ?? []), '@react-native-firebase/app'],
    });
  });

  it('adds no analytics plugin and no iOS key', () => {
    expect(pluginNames(config)).not.toContain('@react-native-firebase/analytics');
    expect(pluginNames(config)).not.toContain('expo-build-properties');
    expect(config.ios).toEqual({ icon: './assets/expo.icon' });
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
      ],
    });
  });
});
