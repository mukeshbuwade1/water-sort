import { type FirebaseEnv } from '@/firebase/config';
import type * as EnvModule from '@/firebase/env';
import type * as PersistenceModule from '@/firebase/persistence';
import type * as ServicesModule from '@/firebase/services';

jest.mock('firebase/app', () => ({
  getApp: jest.fn(),
  getApps: jest.fn(),
  initializeApp: jest.fn(),
}));

jest.mock('firebase/auth', () => ({
  connectAuthEmulator: jest.fn(),
  getAuth: jest.fn(),
  initializeAuth: jest.fn(),
}));

jest.mock('firebase/firestore', () => ({
  connectFirestoreEmulator: jest.fn(),
  getFirestore: jest.fn(),
}));

jest.mock('@/firebase/persistence', () => ({ getAuthPersistence: jest.fn() }));

jest.mock('@/firebase/env', () => ({ readFirebaseEnv: jest.fn() }));

const W1 = 'Firebase is not configured, so the game runs offline. See docs/firebase.md.';
const W4 = 'Firebase could not start, so the game runs offline.';

const EMPTY_ENV: FirebaseEnv = {
  EXPO_PUBLIC_FIREBASE_API_KEY: undefined,
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: undefined,
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: undefined,
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: undefined,
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: undefined,
  EXPO_PUBLIC_FIREBASE_APP_ID: undefined,
  EXPO_PUBLIC_FIREBASE_EMULATOR: undefined,
  EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: undefined,
};

const VALID_ENV: FirebaseEnv = {
  ...EMPTY_ENV,
  EXPO_PUBLIC_FIREBASE_API_KEY: 'AIzaTestKey123',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'water-sort-test.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'water-sort-test',
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'water-sort-test.firebasestorage.app',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123456789012',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:123456789012:web:abc123',
};

const EMULATOR_ENV: FirebaseEnv = {
  ...EMPTY_ENV,
  EXPO_PUBLIC_FIREBASE_EMULATOR: '1',
  EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: '10.0.2.2',
};

type AppMocks = { getApp: jest.Mock; getApps: jest.Mock; initializeApp: jest.Mock };
type AuthMocks = { connectAuthEmulator: jest.Mock; getAuth: jest.Mock; initializeAuth: jest.Mock };
type FirestoreMocks = { connectFirestoreEmulator: jest.Mock; getFirestore: jest.Mock };

/** Loads a fresh services module, so its cache starts empty, with fakes for every Firebase call. */
function setup(env: FirebaseEnv, { existingApps = 0 } = {}) {
  jest.resetModules();
  const firebaseApp = jest.requireMock<AppMocks>('firebase/app');
  const firebaseAuth = jest.requireMock<AuthMocks>('firebase/auth');
  const firestore = jest.requireMock<FirestoreMocks>('firebase/firestore');
  const persistenceModule = jest.requireMock<typeof PersistenceModule>('@/firebase/persistence');
  const envModule = jest.requireMock<typeof EnvModule>('@/firebase/env');

  const app = { name: '[DEFAULT]' };
  const auth = { kind: 'auth' };
  const db = { kind: 'db' };
  const persistence = { type: 'LOCAL' } as ReturnType<typeof PersistenceModule.getAuthPersistence>;
  const order: string[] = [];
  const track =
    <T>(step: string, result: T) =>
    () => {
      order.push(step);
      return result;
    };

  jest.mocked(envModule.readFirebaseEnv).mockReturnValue(env);
  jest.mocked(persistenceModule.getAuthPersistence).mockReturnValue(persistence);
  firebaseApp.getApps.mockReturnValue(Array.from({ length: existingApps }, () => app));
  firebaseApp.getApp.mockReturnValue(app);
  firebaseApp.initializeApp.mockImplementation(track('initializeApp', app));
  firebaseAuth.initializeAuth.mockImplementation(track('initializeAuth', auth));
  firebaseAuth.getAuth.mockReturnValue(auth);
  firestore.getFirestore.mockImplementation(track('getFirestore', db));
  firebaseAuth.connectAuthEmulator.mockImplementation(track('connectAuthEmulator', undefined));
  firestore.connectFirestoreEmulator.mockImplementation(
    track('connectFirestoreEmulator', undefined),
  );

  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const { getFirebaseServices } = jest.requireActual<typeof ServicesModule>('@/firebase/services');
  const firebaseFns = [
    ...Object.values(firebaseApp),
    ...Object.values(firebaseAuth),
    ...Object.values(firestore),
  ];
  return { getFirebaseServices, firebaseApp, firebaseAuth, firestore, firebaseFns, warn, order };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('getFirebaseServices', () => {
  it('F1: returns null without touching Firebase when config is missing', () => {
    const { getFirebaseServices, firebaseFns, warn } = setup(EMPTY_ENV);
    expect(getFirebaseServices()).toBeNull();
    for (const fn of firebaseFns) {
      expect(fn).not.toHaveBeenCalled();
    }
    expect(warn.mock.calls).toEqual([[W1]]);
    expect(getFirebaseServices()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('F2: initialises the real project once, in order, without emulators', () => {
    const { getFirebaseServices, firebaseApp, firebaseAuth, firestore, warn, order } =
      setup(VALID_ENV);
    const services = getFirebaseServices();
    expect(firebaseApp.initializeApp).toHaveBeenCalledTimes(1);
    expect(firebaseApp.initializeApp).toHaveBeenCalledWith({
      apiKey: 'AIzaTestKey123',
      authDomain: 'water-sort-test.firebaseapp.com',
      projectId: 'water-sort-test',
      storageBucket: 'water-sort-test.firebasestorage.app',
      messagingSenderId: '123456789012',
      appId: '1:123456789012:web:abc123',
    });
    const app: unknown = firebaseApp.initializeApp.mock.results[0]?.value;
    expect(firebaseAuth.initializeAuth).toHaveBeenCalledWith(app, {
      persistence: { type: 'LOCAL' },
    });
    expect(firestore.getFirestore).toHaveBeenCalledWith(app);
    expect(order).toEqual(['initializeApp', 'initializeAuth', 'getFirestore']);
    expect(services?.mode).toBe('cloud');
    expect(warn).not.toHaveBeenCalled();

    expect(getFirebaseServices()).toBe(services);
    expect(firebaseApp.initializeApp).toHaveBeenCalledTimes(1);
    expect(firebaseAuth.initializeAuth).toHaveBeenCalledTimes(1);
  });

  it('F3: points Auth and Firestore at the emulator host', () => {
    const { getFirebaseServices, firebaseApp, firebaseAuth, firestore, order } =
      setup(EMULATOR_ENV);
    const services = getFirebaseServices();
    expect(firebaseApp.initializeApp).toHaveBeenCalledWith({
      apiKey: 'demo-api-key',
      projectId: 'demo-water-sort',
    });
    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledWith(
      services?.auth,
      'http://10.0.2.2:9099',
      { disableWarnings: true },
    );
    expect(firestore.connectFirestoreEmulator).toHaveBeenCalledWith(services?.db, '10.0.2.2', 8080);
    expect(order).toEqual([
      'initializeApp',
      'initializeAuth',
      'getFirestore',
      'connectAuthEmulator',
      'connectFirestoreEmulator',
    ]);
    expect(services?.mode).toBe('emulator');
  });

  it('F4: reuses the app that already exists after a reload', () => {
    const { getFirebaseServices, firebaseApp, firebaseAuth, firestore } = setup(EMULATOR_ENV, {
      existingApps: 1,
    });
    const services = getFirebaseServices();
    expect(firebaseApp.getApp).toHaveBeenCalledTimes(1);
    expect(firebaseAuth.getAuth).toHaveBeenCalledWith(services?.app);
    expect(firestore.getFirestore).toHaveBeenCalledWith(services?.app);
    expect(firebaseApp.initializeApp).not.toHaveBeenCalled();
    expect(firebaseAuth.initializeAuth).not.toHaveBeenCalled();
    expect(firebaseAuth.connectAuthEmulator).not.toHaveBeenCalled();
    expect(firestore.connectFirestoreEmulator).not.toHaveBeenCalled();
    expect(services?.mode).toBe('emulator');
  });

  it('F5: returns null and warns once when startup throws, then does not try again', () => {
    const { getFirebaseServices, firebaseApp, firebaseAuth, warn } = setup(VALID_ENV);
    firebaseAuth.initializeAuth.mockImplementation(() => {
      throw Object.assign(new Error('Invalid API key'), { code: 'auth/invalid-api-key' });
    });
    expect(() => getFirebaseServices()).not.toThrow();
    expect(getFirebaseServices()).toBeNull();
    expect(warn.mock.calls).toEqual([[W4, 'auth/invalid-api-key']]);
    expect(firebaseApp.initializeApp).toHaveBeenCalledTimes(1);
  });
});
