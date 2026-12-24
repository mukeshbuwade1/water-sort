import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

/**
 * Shared setup for the Firestore rules tests (`pnpm test:rules`). Not a test suite. The tests use
 * their own project id, so clearing the database never wipes the app's `demo-water-sort` data.
 */

const PROJECT_ID = 'demo-water-sort-rules';
const EMULATOR_HOST = '127.0.0.1';
const EMULATOR_PORT = 8080;
const START_COMMAND =
  'npx firebase-tools@14.27.0 emulators:start --only auth,firestore --project demo-water-sort';

export type Db = firebase.firestore.Firestore;
export type PlayerDoc = Record<string, unknown>;

/** The rules text, handed over by `jest.rules.config.js`. */
function readRules(): string {
  const rules: unknown = Reflect.get(globalThis, 'FIRESTORE_RULES');
  if (typeof rules !== 'string') {
    throw new Error('FIRESTORE_RULES is not set; run these tests with `pnpm test:rules`.');
  }
  return rules;
}

/**
 * Starts the rules test environment before the file's tests, clears Firestore before each test
 * and cleans up after all of them. Returns a getter for the environment.
 */
export function setupRulesTestEnvironment(): () => RulesTestEnvironment {
  let env: RulesTestEnvironment | null = null;

  beforeAll(async () => {
    const rules = readRules();
    try {
      env = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: { host: EMULATOR_HOST, port: EMULATOR_PORT, rules },
      });
    } catch (error: unknown) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(
        `Could not reach the Firestore emulator at ${EMULATOR_HOST}:${EMULATOR_PORT} (${reason}). Start it first with: ${START_COMMAND}`,
      );
    }
  });

  beforeEach(async () => {
    await getEnv().clearFirestore();
  });

  afterAll(async () => {
    await env?.cleanup();
  });

  function getEnv(): RulesTestEnvironment {
    if (env === null) {
      throw new Error(
        `The rules test environment did not start. Start the emulators with: ${START_COMMAND}`,
      );
    }
    return env;
  }

  return getEnv;
}

export function serverTimestamp(): firebase.firestore.FieldValue {
  return firebase.firestore.FieldValue.serverTimestamp();
}

/** Valid pop-up counters (schema 2). */
export function validPrompts(overrides: PlayerDoc = {}): PlayerDoc {
  return {
    wins: 12,
    signInShown: 1,
    signInLastLevel: 5,
    rateShown: 0,
    rateDueWin: 15,
    rateDone: false,
    ...overrides,
  };
}

/** Valid reward progress (schema 3). */
export function validRewards(overrides: PlayerDoc = {}): PlayerDoc {
  return {
    dailyNextDay: 3,
    dailyLastClaimDate: '2026-12-05',
    winStreak: 4,
    bestWinStreak: 6,
    chestLevel: 0,
    ...overrides,
  };
}

/** Table M's local document `L` (schema 4), plus a server timestamp: every rule passes. */
export function validDoc(overrides: PlayerDoc = {}): PlayerDoc {
  return {
    schemaVersion: 4,
    displayName: 'Local Name',
    coins: 100,
    currentLevel: 5,
    bestStars: { '1': 3, '2': 1, '4': 2 },
    lives: 2,
    livesUpdatedAt: 4000,
    settings: { sound: true, music: true, vibration: false },
    noAds: false,
    piggyCoins: 10,
    prompts: validPrompts(),
    rewards: validRewards(),
    freeUndosUsed: 1,
    createdAt: 1000,
    updatedAt: 5000,
    serverUpdatedAt: serverTimestamp(),
    ...overrides,
  };
}

/** `validDoc` without `key`. */
export function validDocWithout(key: string): PlayerDoc {
  const doc = validDoc();
  delete doc[key];
  return doc;
}

export function dbFor(env: RulesTestEnvironment, uid: string | null): Db {
  const context: RulesTestContext =
    uid === null ? env.unauthenticatedContext() : env.authenticatedContext(uid);
  return context.firestore();
}

/** Writes `users/{uid}` with the rules turned off, as a starting point for update tests. */
export async function seedUser(
  env: RulesTestEnvironment,
  uid: string,
  doc: PlayerDoc,
): Promise<void> {
  await env.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc(`users/${uid}`).set(doc);
  });
}
