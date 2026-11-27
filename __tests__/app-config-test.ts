import { type ExpoConfig } from 'expo/config';

import { createAppConfig } from '../app.config';

/** Every key and value `app.json` had on `main`, plus the AdMob sample app ID plugin (AC-3). */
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
    package: 'com.water.sort.puzzle.game',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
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
    ['react-native-google-mobile-ads', { androidAppId: 'ca-app-pub-3940256099942544~3347511713' }],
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
  const config = createAppConfig({ hasGoogleServicesFile: false });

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
  const config = createAppConfig({ hasGoogleServicesFile: true });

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
