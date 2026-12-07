import type * as LoaderModule from '@/native-firebase/load-native-firebase.android';
import { type NativeFirebase } from '@/native-firebase/types';

/** How often each React Native Firebase mock factory ran, and whether Analytics fails to load. */
const mockLoads = {
  runs: { app: 0, analytics: 0, remoteConfig: 0, crashlytics: 0 },
  failAnalytics: false,
  failCrashlytics: false,
};

jest.mock('expo', () => ({ isRunningInExpoGo: jest.fn() }));

jest.mock('@react-native-firebase/app', () => {
  mockLoads.runs.app += 1;
  return { getApps: jest.fn() };
});

jest.mock('@react-native-firebase/analytics', () => {
  mockLoads.runs.analytics += 1;
  if (mockLoads.failAnalytics) {
    throw new Error('native module missing');
  }
  return { getAnalytics: jest.fn(), logEvent: jest.fn(), logScreenView: jest.fn() };
});

jest.mock('@react-native-firebase/crashlytics', () => {
  mockLoads.runs.crashlytics += 1;
  if (mockLoads.failCrashlytics) {
    throw new Error('native module missing');
  }
  return { getCrashlytics: jest.fn() };
});

jest.mock('@react-native-firebase/remote-config', () => {
  mockLoads.runs.remoteConfig += 1;
  return {
    getRemoteConfig: jest.fn(),
    ensureInitialized: jest.fn(),
    getAll: jest.fn(),
    fetchAndActivate: jest.fn(),
  };
});

type ExpoMocks = { isRunningInExpoGo: jest.Mock };
type AppMocks = { getApps: jest.Mock };
type CrashlyticsMocks = { getCrashlytics: jest.Mock };
type AnalyticsMocks = Record<'getAnalytics' | 'logEvent' | 'logScreenView', jest.Mock>;
type RemoteConfigMocks = Record<
  'getRemoteConfig' | 'ensureInitialized' | 'getAll' | 'fetchAndActivate',
  jest.Mock
>;

/** A fresh Android loader with fresh module mocks; `mockLoads.runs` counts from here. */
function setup({ expoGo = false, failAnalytics = false, failCrashlytics = false } = {}) {
  jest.resetModules();
  mockLoads.runs = { app: 0, analytics: 0, remoteConfig: 0, crashlytics: 0 };
  mockLoads.failAnalytics = failAnalytics;
  mockLoads.failCrashlytics = failCrashlytics;
  const expo = jest.requireMock<ExpoMocks>('expo');
  expo.isRunningInExpoGo.mockReturnValue(expoGo);
  const { loadNativeFirebase } = jest.requireActual<typeof LoaderModule>(
    '@/native-firebase/load-native-firebase.android',
  );
  return { loadNativeFirebase };
}

function requireApp(apps: unknown[]): AppMocks {
  const app = jest.requireMock<AppMocks>('@react-native-firebase/app');
  app.getApps.mockReturnValue(apps);
  return app;
}

describe('loadNativeFirebase on Android', () => {
  it('is expoGo in Expo Go, without evaluating any React Native Firebase module', () => {
    const { loadNativeFirebase } = setup({ expoGo: true });
    expect(loadNativeFirebase()).toEqual({ native: null, reason: 'expoGo' });
    expect(mockLoads.runs).toEqual({ app: 0, analytics: 0, remoteConfig: 0, crashlytics: 0 });
  });

  it('is notConfigured when there is no default app', () => {
    const { loadNativeFirebase } = setup();
    requireApp([]);
    expect(loadNativeFirebase()).toEqual({ native: null, reason: 'notConfigured' });
    expect(mockLoads.runs.analytics).toBe(0);
    expect(mockLoads.runs.remoteConfig).toBe(0);
    expect(mockLoads.runs.crashlytics).toBe(0);
  });

  it('starts Crashlytics once the default app exists', () => {
    const { loadNativeFirebase } = setup();
    requireApp([{ name: '[DEFAULT]' }]);
    const result = loadNativeFirebase();
    const crashlytics = jest.requireMock<CrashlyticsMocks>('@react-native-firebase/crashlytics');
    expect(crashlytics.getCrashlytics).toHaveBeenCalledTimes(1);
    expect(result.reason).toBeNull();
  });

  it('still starts Crashlytics when Analytics fails to load', () => {
    const { loadNativeFirebase } = setup({ failAnalytics: true });
    requireApp([{ name: '[DEFAULT]' }]);
    expect(loadNativeFirebase()).toEqual({ native: null, reason: 'loadFailed' });
    const crashlytics = jest.requireMock<CrashlyticsMocks>('@react-native-firebase/crashlytics');
    expect(crashlytics.getCrashlytics).toHaveBeenCalledTimes(1);
  });

  it('keeps Analytics and Remote Config when Crashlytics fails to load', () => {
    const { loadNativeFirebase } = setup({ failCrashlytics: true });
    requireApp([{ name: '[DEFAULT]' }]);
    expect(loadNativeFirebase()).toEqual({
      native: { analytics: expect.any(Object), remoteConfig: expect.any(Object) },
      reason: null,
    });
  });

  it('keeps Analytics and Remote Config when getCrashlytics() throws', () => {
    const { loadNativeFirebase } = setup();
    requireApp([{ name: '[DEFAULT]' }]);
    const crashlytics = jest.requireMock<CrashlyticsMocks>('@react-native-firebase/crashlytics');
    crashlytics.getCrashlytics.mockImplementation(() => {
      throw new Error('Crashlytics build ID missing');
    });
    expect(loadNativeFirebase().reason).toBeNull();
  });

  it('is loadFailed when getApps() throws', () => {
    const { loadNativeFirebase } = setup();
    const app = requireApp([]);
    app.getApps.mockImplementation(() => {
      throw new Error('RNFBAppModule not found');
    });
    expect(loadNativeFirebase()).toEqual({ native: null, reason: 'loadFailed' });
  });

  it('is loadFailed when requiring a module throws', () => {
    const { loadNativeFirebase } = setup({ failAnalytics: true });
    requireApp([{ name: '[DEFAULT]' }]);
    expect(loadNativeFirebase()).toEqual({ native: null, reason: 'loadFailed' });
  });
});

describe('the Android adapter', () => {
  const analyticsInstance = { kind: 'analytics' };
  let remoteConfigInstance: {
    settings: { minimumFetchIntervalMillis: number; fetchTimeoutMillis: number };
  };

  function loadAdapter(): {
    native: NativeFirebase;
    analytics: AnalyticsMocks;
    rc: RemoteConfigMocks;
  } {
    const { loadNativeFirebase } = setup();
    requireApp([{ name: '[DEFAULT]' }]);
    const analytics = jest.requireMock<AnalyticsMocks>('@react-native-firebase/analytics');
    const rc = jest.requireMock<RemoteConfigMocks>('@react-native-firebase/remote-config');
    remoteConfigInstance = {
      settings: { minimumFetchIntervalMillis: 43_200_000, fetchTimeoutMillis: 60_000 },
    };
    analytics.getAnalytics.mockReturnValue(analyticsInstance);
    rc.getRemoteConfig.mockReturnValue(remoteConfigInstance);
    const result = loadNativeFirebase();
    if (result.native === null) {
      throw new Error(`expected an adapter, got ${result.reason}`);
    }
    return { native: result.native, analytics, rc };
  }

  it('is returned when the default app exists', () => {
    const { native } = loadAdapter();
    expect(native).toEqual({ analytics: expect.any(Object), remoteConfig: expect.any(Object) });
  });

  it('forwards logEvent with the name and params unchanged', () => {
    const { native, analytics } = loadAdapter();
    const params = { level: 3, tier: 'easy' };
    native.analytics.logEvent('level_start', params);
    expect(analytics.logEvent).toHaveBeenCalledWith(analyticsInstance, 'level_start', params);
  });

  it('forwards logScreenView with screen_name and screen_class', async () => {
    const { native, analytics } = loadAdapter();
    analytics.logScreenView.mockResolvedValue(undefined);
    await native.analytics.logScreenView('shop');
    expect(analytics.logScreenView).toHaveBeenCalledWith(analyticsInstance, {
      screen_name: 'shop',
      screen_class: 'shop',
    });
  });

  it('sets the minimum fetch interval and keeps the fetch timeout', () => {
    const { native } = loadAdapter();
    native.remoteConfig.setMinimumFetchIntervalMillis(60_000);
    expect(remoteConfigInstance.settings).toEqual({
      minimumFetchIntervalMillis: 60_000,
      fetchTimeoutMillis: 60_000,
    });
  });

  it('forwards ensureInitialized and fetchAndActivate', async () => {
    const { native, rc } = loadAdapter();
    rc.ensureInitialized.mockResolvedValue(undefined);
    rc.fetchAndActivate.mockResolvedValue(true);
    await native.remoteConfig.ensureInitialized();
    await expect(native.remoteConfig.fetchAndActivate()).resolves.toBe(true);
    expect(rc.ensureInitialized).toHaveBeenCalledWith(remoteConfigInstance);
    expect(rc.fetchAndActivate).toHaveBeenCalledWith(remoteConfigInstance);
  });

  it('maps getAll to each value and its source', () => {
    const { native, rc } = loadAdapter();
    rc.getAll.mockReturnValue({
      undo_cost_coins: { asString: () => '12', getSource: () => 'remote' },
      free_undos_per_attempt: { asString: () => '', getSource: () => 'static' },
    });
    expect(native.remoteConfig.getAll()).toEqual({
      undo_cost_coins: { value: '12', source: 'remote' },
      free_undos_per_attempt: { value: '', source: 'static' },
    });
    expect(rc.getAll).toHaveBeenCalledWith(remoteConfigInstance);
  });
});
