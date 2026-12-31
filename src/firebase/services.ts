import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, initializeAuth, type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';

import {
  AUTH_EMULATOR_PORT,
  FIRESTORE_EMULATOR_PORT,
  parseFirebaseConfig,
  type FirebaseConfigResult,
} from '@/firebase/config';
import { readFirebaseEnv } from '@/firebase/env';
import { getAuthPersistence } from '@/firebase/persistence';
import { describeAuthError } from '@/firebase/retry-policy';
import { reportWarning } from '@/monitoring';

export type FirebaseServices = {
  readonly app: FirebaseApp;
  readonly auth: Auth;
  readonly db: Firestore;
  readonly mode: 'cloud' | 'emulator';
};

type EnabledConfig = Exclude<FirebaseConfigResult, { mode: 'disabled' }>;

const STARTUP_FAILED_WARNING = 'Firebase could not start, so the game runs offline.';

let hasResolved = false;
let services: FirebaseServices | null = null;

function initialiseServices(config: EnabledConfig): FirebaseServices {
  // Fast Refresh can re-run this module while the app from the previous run is still set up.
  if (getApps().length > 0) {
    const existingApp = getApp();
    return {
      app: existingApp,
      auth: getAuth(existingApp),
      db: getFirestore(existingApp),
      mode: config.mode,
    };
  }
  const app = initializeApp(config.options);
  const auth = initializeAuth(app, { persistence: getAuthPersistence() });
  const db = getFirestore(app);
  if (config.mode === 'emulator') {
    connectAuthEmulator(auth, `http://${config.emulatorHost}:${AUTH_EMULATOR_PORT}`, {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, config.emulatorHost, FIRESTORE_EMULATOR_PORT);
  }
  return { app, auth, db, mode: config.mode };
}

function resolveServices(): FirebaseServices | null {
  const config = parseFirebaseConfig(readFirebaseEnv(), { isDev: __DEV__ });
  if (config.warning !== null) {
    reportWarning(config.warning);
  }
  if (config.mode === 'disabled') {
    return null;
  }
  try {
    return initialiseServices(config);
  } catch (error: unknown) {
    reportWarning(STARTUP_FAILED_WARNING, describeAuthError(error));
    return null;
  }
}

/**
 * The app's Firebase app, Auth and Firestore, or null when Firebase is off for this session (no
 * usable config, or startup failed). The first call decides, warns at most once and initialises
 * at most once; later calls return the same result. It never throws.
 */
export function getFirebaseServices(): FirebaseServices | null {
  if (!hasResolved) {
    hasResolved = true;
    services = resolveServices();
  }
  return services;
}
