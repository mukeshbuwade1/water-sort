import {
  FIREBASE_CONFIG_KEYS,
  parseFirebaseConfig,
  type FirebaseConfigResult,
  type FirebaseEnv,
} from '@/firebase/config';

const W1 = 'Firebase is not configured, so the game runs offline. See docs/firebase.md.';
const W3 = 'EXPO_PUBLIC_FIREBASE_EMULATOR_HOST is not a valid host name; using 127.0.0.1.';

function w2(keys: string[]): string {
  return `Firebase config is incomplete (missing or invalid: ${keys.join(', ')}), so the game runs offline. See docs/firebase.md.`;
}

const ALL_KEYS = [
  'EXPO_PUBLIC_FIREBASE_API_KEY',
  'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  'EXPO_PUBLIC_FIREBASE_APP_ID',
];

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

const VALID: FirebaseEnv = {
  ...EMPTY_ENV,
  EXPO_PUBLIC_FIREBASE_API_KEY: 'AIzaTestKey123',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'water-sort-test.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'water-sort-test',
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'water-sort-test.firebasestorage.app',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '123456789012',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:123456789012:web:abc123',
};

const VALID_OPTIONS = {
  apiKey: 'AIzaTestKey123',
  authDomain: 'water-sort-test.firebaseapp.com',
  projectId: 'water-sort-test',
  storageBucket: 'water-sort-test.firebasestorage.app',
  messagingSenderId: '123456789012',
  appId: '1:123456789012:web:abc123',
};

const DEMO_OPTIONS = { apiKey: 'demo-api-key', projectId: 'demo-water-sort' };

function parse(env: Partial<FirebaseEnv>, isDev = true): FirebaseConfigResult {
  return parseFirebaseConfig({ ...EMPTY_ENV, ...env }, { isDev });
}

describe('FIREBASE_CONFIG_KEYS', () => {
  it('lists the six config keys in the order of .env.example', () => {
    expect(FIREBASE_CONFIG_KEYS).toEqual(ALL_KEYS);
  });
});

describe('parseFirebaseConfig: real project', () => {
  it('C1: is disabled with W1 when nothing is set', () => {
    expect(parse({})).toEqual({ mode: 'disabled', invalidKeys: ALL_KEYS, warning: W1 });
  });

  it('C2: uses the real project when all six keys are valid', () => {
    expect(parse(VALID)).toEqual({ mode: 'cloud', options: VALID_OPTIONS, warning: null });
  });

  it('C3: is disabled with W2 naming only an empty APP_ID', () => {
    const result = parse({ ...VALID, EXPO_PUBLIC_FIREBASE_APP_ID: '' });
    expect(result).toEqual({
      mode: 'disabled',
      invalidKeys: ['EXPO_PUBLIC_FIREBASE_APP_ID'],
      warning: w2(['EXPO_PUBLIC_FIREBASE_APP_ID']),
    });
  });

  it('C4: treats a blank PROJECT_ID as missing', () => {
    const result = parse({ ...VALID, EXPO_PUBLIC_FIREBASE_PROJECT_ID: '   ' });
    expect(result).toEqual({
      mode: 'disabled',
      invalidKeys: ['EXPO_PUBLIC_FIREBASE_PROJECT_ID'],
      warning: w2(['EXPO_PUBLIC_FIREBASE_PROJECT_ID']),
    });
  });

  it('C5: rejects an API_KEY with an inner space', () => {
    const result = parse({ ...VALID, EXPO_PUBLIC_FIREBASE_API_KEY: 'AIza Test' });
    expect(result).toEqual({
      mode: 'disabled',
      invalidKeys: ['EXPO_PUBLIC_FIREBASE_API_KEY'],
      warning: w2(['EXPO_PUBLIC_FIREBASE_API_KEY']),
    });
  });

  it('C6: lists several invalid keys in config-key order', () => {
    const result = parse({
      ...VALID,
      EXPO_PUBLIC_FIREBASE_APP_ID: undefined,
      EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: undefined,
    });
    const keys = ['EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', 'EXPO_PUBLIC_FIREBASE_APP_ID'];
    expect(result).toEqual({ mode: 'disabled', invalidKeys: keys, warning: w2(keys) });
  });

  it('C7: trims surrounding spaces from every value', () => {
    const padded: { -readonly [K in keyof FirebaseEnv]?: string } = {};
    for (const key of FIREBASE_CONFIG_KEYS) {
      padded[key] = `  ${VALID[key] ?? ''}  `;
    }
    expect(parse(padded)).toEqual({ mode: 'cloud', options: VALID_OPTIONS, warning: null });
  });

  it.each([
    ['a non-ASCII API_KEY', 'AIzaé'],
    ['a 257-character API_KEY', 'A'.repeat(257)],
  ])('C8: rejects %s', (_label, apiKey) => {
    const result = parse({ ...VALID, EXPO_PUBLIC_FIREBASE_API_KEY: apiKey });
    expect(result.mode).toBe('disabled');
    expect(result.mode === 'disabled' ? result.invalidKeys : null).toEqual([
      'EXPO_PUBLIC_FIREBASE_API_KEY',
    ]);
  });

  it('accepts a 256-character value', () => {
    const result = parse({ ...VALID, EXPO_PUBLIC_FIREBASE_API_KEY: 'A'.repeat(256) });
    expect(result.mode).toBe('cloud');
  });
});

describe('parseFirebaseConfig: emulator mode', () => {
  it('C9: uses the demo project against local emulators with only the flag set', () => {
    expect(parse({ EXPO_PUBLIC_FIREBASE_EMULATOR: '1' })).toEqual({
      mode: 'emulator',
      options: DEMO_OPTIONS,
      emulatorHost: '127.0.0.1',
      warning: null,
    });
  });

  it.each(['true', 'TRUE', ' 1 '])('C10: turns emulator mode on for %p', (flag) => {
    expect(parse({ EXPO_PUBLIC_FIREBASE_EMULATOR: flag }).mode).toBe('emulator');
  });

  it.each(['0', 'false', 'yes', ''])('C11: leaves emulator mode off for %p', (flag) => {
    expect(parse({ EXPO_PUBLIC_FIREBASE_EMULATOR: flag })).toEqual({
      mode: 'disabled',
      invalidKeys: ALL_KEYS,
      warning: W1,
    });
  });

  it('C12: ignores the real keys in emulator mode', () => {
    const result = parse({ ...VALID, EXPO_PUBLIC_FIREBASE_EMULATOR: '1' });
    expect(result).toEqual({
      mode: 'emulator',
      options: DEMO_OPTIONS,
      emulatorHost: '127.0.0.1',
      warning: null,
    });
  });

  it('C13: uses a valid emulator host', () => {
    const result = parse({
      EXPO_PUBLIC_FIREBASE_EMULATOR: '1',
      EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: '10.0.2.2',
    });
    expect(result).toEqual({
      mode: 'emulator',
      options: DEMO_OPTIONS,
      emulatorHost: '10.0.2.2',
      warning: null,
    });
  });

  it('C14: treats a blank emulator host as not set', () => {
    const result = parse({
      EXPO_PUBLIC_FIREBASE_EMULATOR: '1',
      EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: '   ',
    });
    expect(result).toEqual({
      mode: 'emulator',
      options: DEMO_OPTIONS,
      emulatorHost: '127.0.0.1',
      warning: null,
    });
  });

  it.each(['http://10.0.2.2', '127.0.0.1:9099', 'a/b'])(
    'C15: falls back to 127.0.0.1 with W3 for the host %p',
    (host) => {
      const result = parse({
        EXPO_PUBLIC_FIREBASE_EMULATOR: '1',
        EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: host,
      });
      expect(result).toEqual({
        mode: 'emulator',
        options: DEMO_OPTIONS,
        emulatorHost: '127.0.0.1',
        warning: W3,
      });
    },
  );

  it('C16: ignores the emulator flag outside development builds', () => {
    expect(parse({ EXPO_PUBLIC_FIREBASE_EMULATOR: '1' }, false)).toEqual({
      mode: 'disabled',
      invalidKeys: ALL_KEYS,
      warning: W1,
    });
  });

  it('C17: uses the real keys when the flag is set outside development builds', () => {
    expect(parse({ ...VALID, EXPO_PUBLIC_FIREBASE_EMULATOR: '1' }, false)).toEqual({
      mode: 'cloud',
      options: VALID_OPTIONS,
      warning: null,
    });
  });

  it('C18: never puts a config value in a warning', () => {
    const values = [...Object.values(VALID), 'AIza Test'].filter(
      (value): value is string => value !== undefined,
    );
    const warnings = [
      parse({ ...VALID, EXPO_PUBLIC_FIREBASE_APP_ID: '' }).warning,
      parse({ ...VALID, EXPO_PUBLIC_FIREBASE_API_KEY: 'AIza Test' }).warning,
    ];
    for (const warning of warnings) {
      expect(typeof warning).toBe('string');
      for (const value of values) {
        expect(warning).not.toContain(value);
      }
    }
  });
});
