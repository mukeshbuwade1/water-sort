import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { type Auth, connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, type Firestore, getFirestore } from 'firebase/firestore';

/**
 * Shared setup for the account emulator tests. Not a test suite. They use their own project id, so
 * they never clear the app's `demo-water-sort` data, and they load `firestore.rules` for it.
 */

const PROJECT_ID = 'demo-water-sort-account';
const HOST = '127.0.0.1';
const AUTH_PORT = 9099;
const FIRESTORE_PORT = 8080;
const COMMAND =
  'npx -y firebase-tools@14.27.0 emulators:exec --only auth,firestore --project demo-water-sort "pnpm jest --config jest.emulator.config.js --runInBand"';

export type AccountServices = { app: FirebaseApp; auth: Auth; db: Firestore };

/** The rules text, handed over by `jest.emulator.config.js`. */
function readRules(): string {
  const rules: unknown = Reflect.get(globalThis, 'FIRESTORE_RULES');
  if (typeof rules !== 'string') {
    throw new Error(`FIRESTORE_RULES is not set; run these tests with: ${COMMAND}`);
  }
  return rules;
}

/** A fake, unsigned Google ID token, which the Auth emulator accepts. */
export function fakeGoogleIdToken(sub: string, email: string): string {
  return JSON.stringify({ sub, email, email_verified: true });
}

let counter = 0;

/** A Google account id and email no other test in this run uses. */
export function newGoogleAccount(): { sub: string; email: string } {
  counter += 1;
  const id = `${Date.now()}${counter}`;
  return { sub: `google-${id}`, email: `player${id}@example.com` };
}

/** Auth for another Firebase app on the same emulator, such as a second phone; delete its app. */
export function connectOtherAuth(name: string): { app: FirebaseApp; auth: Auth } {
  const app = initializeApp({ projectId: PROJECT_ID, apiKey: 'demo-api-key' }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${HOST}:${AUTH_PORT}`, { disableWarnings: true });
  return { app, auth };
}

/**
 * Loads the rules for the project and clears its Firestore before the file's tests, gives each
 * test a fresh Firebase app connected to both emulators, and cleans up afterwards.
 */
export function setupAccountEmulators(): () => AccountServices {
  let env: RulesTestEnvironment | null = null;
  let services: AccountServices | null = null;

  beforeAll(async () => {
    try {
      env = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: { host: HOST, port: FIRESTORE_PORT, rules: readRules() },
      });
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Could not reach the emulators (${reason}). Run: ${COMMAND}`);
    }
    await env.clearFirestore();
  });

  beforeEach(() => {
    counter += 1;
    const app = initializeApp(
      { projectId: PROJECT_ID, apiKey: 'demo-api-key' },
      `account-${counter}`,
    );
    const auth = getAuth(app);
    connectAuthEmulator(auth, `http://${HOST}:${AUTH_PORT}`, { disableWarnings: true });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, HOST, FIRESTORE_PORT);
    services = { app, auth, db };
  });

  afterEach(async () => {
    if (services !== null) {
      await deleteApp(services.app);
      services = null;
    }
  });

  afterAll(async () => {
    await env?.cleanup();
  });

  return () => {
    if (services === null) {
      throw new Error(`The emulator services did not start. Run: ${COMMAND}`);
    }
    return services;
  };
}
