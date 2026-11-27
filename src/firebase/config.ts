/**
 * Turns the Firebase environment variables into a decision: run offline, use the real project, or
 * use the local emulators. Pure: it reads nothing itself (see `@/firebase/env`) and imports no
 * Firebase, React or Expo code, so it is tested on its own.
 */

/** The six web-app config keys, in the order of `.env.example`. */
export const FIREBASE_CONFIG_KEYS = [
  'EXPO_PUBLIC_FIREBASE_API_KEY',
  'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'EXPO_PUBLIC_FIREBASE_APP_ID',
] as const;

type FirebaseConfigKey = (typeof FIREBASE_CONFIG_KEYS)[number];

export type FirebaseEnvKey =
  FirebaseConfigKey | 'EXPO_PUBLIC_FIREBASE_EMULATOR' | 'EXPO_PUBLIC_FIREBASE_EMULATOR_HOST';

export type FirebaseEnv = Readonly<Record<FirebaseEnvKey, string | undefined>>;

/** The Firebase emulators accept any project id that starts with `demo-` and need no real config. */
export const DEMO_PROJECT_ID = 'demo-water-sort';
export const DEMO_API_KEY = 'demo-api-key';
export const DEFAULT_EMULATOR_HOST = '127.0.0.1';
/** These match the emulator ports in `firebase.json`. */
export const AUTH_EMULATOR_PORT = 9099;
export const FIRESTORE_EMULATOR_PORT = 8080;

/** The subset of Firebase's `FirebaseOptions` this app passes to `initializeApp`. */
export type FirebaseWebOptions = {
  apiKey: string;
  projectId: string;
  authDomain?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
};

export type FirebaseConfigResult =
  | { mode: 'disabled'; invalidKeys: readonly FirebaseEnvKey[]; warning: string }
  | { mode: 'cloud'; options: FirebaseWebOptions; warning: null }
  | { mode: 'emulator'; options: FirebaseWebOptions; emulatorHost: string; warning: string | null };

const NOT_CONFIGURED_WARNING =
  'Firebase is not configured, so the game runs offline. See docs/firebase.md.';
const BAD_EMULATOR_HOST_WARNING =
  'EXPO_PUBLIC_FIREBASE_EMULATOR_HOST is not a valid host name; using 127.0.0.1.';

function incompleteConfigWarning(invalidKeys: readonly FirebaseEnvKey[]): string {
  return `Firebase config is incomplete (missing or invalid: ${invalidKeys.join(', ')}), so the game runs offline. See docs/firebase.md.`;
}

/** 1 to 256 printable ASCII characters, `!` to `~`: no spaces, control characters or non-ASCII. */
const VALID_VALUE = /^[!-~]{1,256}$/;
/** A host name or IPv4 address: no scheme, port, path or brackets. */
const VALID_EMULATOR_HOST = /^[A-Za-z0-9.-]{1,253}$/;

/** The trimmed value, or null when it is missing or blank. */
function trimmedIfSet(value: string | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** The trimmed value when it is set and valid, else null. */
function validTrimmed(value: string | undefined): string | null {
  const trimmed = trimmedIfSet(value);
  return trimmed !== null && VALID_VALUE.test(trimmed) ? trimmed : null;
}

function isEmulatorFlagOn(env: FirebaseEnv, isDev: boolean): boolean {
  if (!isDev) {
    return false;
  }
  const flag = trimmedIfSet(env.EXPO_PUBLIC_FIREBASE_EMULATOR)?.toLowerCase();
  return flag === '1' || flag === 'true';
}

function parseEmulatorConfig(env: FirebaseEnv): FirebaseConfigResult {
  const options: FirebaseWebOptions = { apiKey: DEMO_API_KEY, projectId: DEMO_PROJECT_ID };
  const host = trimmedIfSet(env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST);
  if (host === null) {
    return { mode: 'emulator', options, emulatorHost: DEFAULT_EMULATOR_HOST, warning: null };
  }
  if (VALID_EMULATOR_HOST.test(host)) {
    return { mode: 'emulator', options, emulatorHost: host, warning: null };
  }
  return {
    mode: 'emulator',
    options,
    emulatorHost: DEFAULT_EMULATOR_HOST,
    warning: BAD_EMULATOR_HOST_WARNING,
  };
}

function parseCloudConfig(env: FirebaseEnv): FirebaseConfigResult {
  const apiKey = validTrimmed(env.EXPO_PUBLIC_FIREBASE_API_KEY);
  const authDomain = validTrimmed(env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN);
  const projectId = validTrimmed(env.EXPO_PUBLIC_FIREBASE_PROJECT_ID);
  const storageBucket = validTrimmed(env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET);
  const messagingSenderId = validTrimmed(env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID);
  const appId = validTrimmed(env.EXPO_PUBLIC_FIREBASE_APP_ID);
  if (
    apiKey !== null &&
    authDomain !== null &&
    projectId !== null &&
    storageBucket !== null &&
    messagingSenderId !== null &&
    appId !== null
  ) {
    return {
      mode: 'cloud',
      options: { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId },
      warning: null,
    };
  }
  const invalidKeys = FIREBASE_CONFIG_KEYS.filter((key) => validTrimmed(env[key]) === null);
  const isNothingSet = FIREBASE_CONFIG_KEYS.every((key) => trimmedIfSet(env[key]) === null);
  return {
    mode: 'disabled',
    invalidKeys,
    warning: isNothingSet ? NOT_CONFIGURED_WARNING : incompleteConfigWarning(invalidKeys),
  };
}

/**
 * Decides how Firebase runs from the environment. Emulator mode needs a development build and the
 * `EXPO_PUBLIC_FIREBASE_EMULATOR` flag, and then ignores the six keys. Otherwise all six keys must
 * be valid, or Firebase stays off. Warnings name keys only, never values.
 */
export function parseFirebaseConfig(
  env: FirebaseEnv,
  options: { isDev: boolean },
): FirebaseConfigResult {
  return isEmulatorFlagOn(env, options.isDev) ? parseEmulatorConfig(env) : parseCloudConfig(env);
}
