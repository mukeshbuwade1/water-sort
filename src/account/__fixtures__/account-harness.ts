import { createAccountController } from '@/account/account-controller';
import { type AccountDeps, type AccountFirebase } from '@/account/account-core';
import { type GoogleSignInLoad, type NativeGoogleSignIn } from '@/account/types';
import { type CloudReleaseOptions } from '@/cloud-save/types';
import { type AuthStatus, type AuthUserState } from '@/firebase/auth-types';
import {
  type CurrentUserInfo,
  type GoogleLinkResult,
  type UserPresence,
} from '@/firebase/google-account';

/**
 * Fakes for the account controller tests: the native module, Firebase Auth, guest auth, cloud
 * save and the player store, all driven by the test. Every async call returns a promise the test
 * settles. Not a test suite.
 */

export const WEB_CLIENT_ID = '123-abc.apps.googleusercontent.com';
export const GUEST: CurrentUserInfo = {
  uid: 'guest',
  isAnonymous: true,
  hasGoogle: false,
  email: null,
};
export const GOOGLE: CurrentUserInfo = {
  uid: 'guest',
  isAnonymous: false,
  hasGoogle: true,
  email: 'player@example.com',
};

export const WARNINGS = {
  G1: 'Google sign-in is off in this build, so the account options show as unavailable.',
  G2: 'Google sign-in failed.',
  G3: 'An account action failed, so nothing was changed.',
  G4: 'Could not clear the Google sign-in state; this is ignored.',
} as const;

/** Lets the controller's `await` on a settled promise run. */
export async function flush(): Promise<void> {
  for (let i = 0; i < 20; i += 1) {
    await Promise.resolve();
  }
}

export type AccountHarnessOptions = {
  platformOS?: string;
  load?: GoogleSignInLoad | (() => GoogleSignInLoad);
  webClientId?: string | null;
  hasNativeFirebase?: boolean;
  firebase?: boolean;
  auth?: AuthUserState;
  user?: CurrentUserInfo | null;
  canSave?: boolean;
  /** Real collaborators in place of fakes, such as a cloud sync controller. */
  overrides?: Partial<AccountDeps>;
};

type Pending<T> = { resolve: (value: T) => void; reject: (error: unknown) => void };

/** The pending calls of one fake async function, settled by the test in call order. */
function queue<T>() {
  const pending: Pending<T>[] = [];
  return {
    pending,
    next: () => new Promise<T>((resolve, reject) => pending.push({ resolve, reject })),
    last: (): Pending<T> => {
      const call = pending.at(-1);
      if (call === undefined) {
        throw new Error('the fake was not called');
      }
      return call;
    },
  };
}

function listeners() {
  const set = new Set<() => void>();
  return {
    add: jest.fn((listener: () => void) => {
      set.add(listener);
      return () => {
        set.delete(listener);
      };
    }),
    notify: () => {
      for (const listener of [...set]) {
        listener();
      }
    },
  };
}

/** The mutable world behind the fakes: auth, the Firebase user, local saving and every queue. */
function createWorld(options: AccountHarnessOptions) {
  return {
    auth: options.auth ?? ({ status: 'signedIn', uid: 'guest' } as AuthUserState),
    user: options.user === undefined ? GUEST : options.user,
    canSave: options.canSave ?? true,
    order: [] as string[],
    authListeners: listeners(),
    playerListeners: listeners(),
    idTokenListeners: listeners(),
    tokens: queue<string>(),
    clears: queue<void>(),
    links: queue<GoogleLinkResult>(),
    reauths: queue<void>(),
    deleteUsers: queue<void>(),
    checks: queue<UserPresence>(),
    signOuts: queue<void>(),
    flushes: queue<boolean>(),
    deleteDocs: queue<void>(),
  };
}

type World = ReturnType<typeof createWorld>;

/** Records the call in `order` and returns the queue's next promise. */
function recorded<T>(world: World, name: string, calls: ReturnType<typeof queue<T>>) {
  world.order.push(name);
  return calls.next();
}

function createFakes(world: World) {
  const native: NativeGoogleSignIn = {
    getGoogleIdToken: jest.fn(() => world.tokens.next()),
    clearCredentialState: jest.fn(() => recorded(world, 'clear', world.clears)),
  };
  const firebase = {
    describeCurrentUser: jest.fn(() => world.user),
    subscribeIdToken: world.idTokenListeners.add,
    linkGoogle: jest.fn((_idToken: string) => world.links.next()),
    reauthenticateGoogle: jest.fn((_idToken: string) => world.reauths.next()),
    deleteCurrentUser: jest.fn(() => recorded(world, 'deleteUser', world.deleteUsers)),
    checkCurrentUser: jest.fn(() => recorded(world, 'checkUser', world.checks)),
    signOut: jest.fn(() => recorded(world, 'signOut', world.signOuts)),
  } satisfies AccountFirebase;
  return { native, firebase };
}

/** How a release shows in `order`. */
function releaseName(options: CloudReleaseOptions | undefined): string {
  if (options?.rewrite === true) {
    return 'release:rewrite';
  }
  return options?.accountSwitch === true ? 'release:switch' : 'release';
}

function createDeps(
  world: World,
  options: AccountHarnessOptions,
  fakes: ReturnType<typeof createFakes>,
) {
  const load = options.load ?? { native: fakes.native, reason: null };
  return {
    platformOS: options.platformOS ?? 'android',
    loadNative: jest.fn(typeof load === 'function' ? load : () => load),
    webClientId: options.webClientId === undefined ? WEB_CLIENT_ID : options.webClientId,
    hasNativeFirebase: jest.fn(() => options.hasNativeFirebase ?? true),
    getFirebase: () => (options.firebase === false ? null : fakes.firebase),
    getAuthUser: () => world.auth,
    subscribeAuthUser: world.authListeners.add,
    canSavePlayer: () => world.canSave,
    subscribePlayer: world.playerListeners.add,
    flushCloudSave: jest.fn(() => recorded(world, 'flush', world.flushes)),
    holdCloudSave: jest.fn(() => world.order.push('hold')),
    releaseCloudSave: jest.fn((release?: CloudReleaseOptions) =>
      world.order.push(releaseName(release)),
    ),
    deleteCloudSaveDocument: jest.fn((uid: string) =>
      recorded(world, `deleteDoc:${uid}`, world.deleteDocs),
    ),
    resetPlayerData: jest.fn(() => {
      world.order.push('reset');
      return true;
    }),
    logEvent: jest.fn(),
    announce: jest.fn(),
    warn: jest.fn<void, [string, string]>(),
    setTimeout: (callback: () => void, ms: number) => setTimeout(callback, ms),
    clearTimeout: (handle: ReturnType<typeof setTimeout>) => clearTimeout(handle),
  } satisfies AccountDeps;
}

/** Settles the latest call of `calls` and lets the flow run on. */
async function settle<T>(calls: ReturnType<typeof queue<T>>, value: T): Promise<void> {
  calls.last().resolve(value);
  await flush();
}

async function fail<T>(calls: ReturnType<typeof queue<T>>, error: unknown): Promise<void> {
  calls.last().reject(error);
  await flush();
}

/** Firebase signs the user out, and the guest controller reports it, as the SDK does. */
function userLeaves(world: World): void {
  world.user = null;
  world.auth = { status: 'signingIn', uid: null };
  world.authListeners.notify();
}

function controls(world: World) {
  return {
    resolveToken: (value: unknown = 'id-token') => settle(world.tokens, value as string),
    rejectToken: (error: unknown) => fail(world.tokens, error),
    resolveLink: (result: GoogleLinkResult = 'linked', after: CurrentUserInfo | null = GOOGLE) => {
      world.user = after;
      return settle(world.links, result);
    },
    rejectLink: (error: unknown) => fail(world.links, error),
    resolveFlush: (value: boolean) => settle(world.flushes, value),
    resolveSignOut: () => {
      userLeaves(world);
      return settle(world.signOuts, undefined);
    },
    /** Firebase resolves signOut before its auth listener has reported the change. */
    resolveSignOutBeforeAuthChange: () => {
      world.user = null;
      return settle(world.signOuts, undefined);
    },
    rejectSignOut: (error: unknown) => fail(world.signOuts, error),
    resolveClear: () => settle(world.clears, undefined),
    rejectClear: (error: unknown) => fail(world.clears, error),
    resolveDeleteDoc: () => settle(world.deleteDocs, undefined),
    rejectDeleteDoc: (error: unknown) => fail(world.deleteDocs, error),
    resolveDeleteUser: () => {
      userLeaves(world);
      return settle(world.deleteUsers, undefined);
    },
    rejectDeleteUser: (error: unknown) => fail(world.deleteUsers, error),
    resolveCheckUser: (presence: UserPresence) => settle(world.checks, presence),
    resolveReauth: () => settle(world.reauths, undefined),
    rejectReauth: (error: unknown) => fail(world.reauths, error),
  };
}

export function createAccountHarness(options: AccountHarnessOptions = {}) {
  const world = createWorld(options);
  const fakes = createFakes(world);
  const deps = createDeps(world, options, fakes);
  const controller = createAccountController({ ...deps, ...options.overrides });

  return {
    controller,
    deps,
    ...fakes,
    order: world.order,
    tokens: world.tokens,
    state: () => controller.getState(),
    warnings: () => deps.warn.mock.calls,
    events: () => deps.logEvent.mock.calls as unknown[][],
    setAuth(status: AuthStatus, uid: string | null = null) {
      world.auth = { status, uid };
      world.authListeners.notify();
    },
    setUser(next: CurrentUserInfo | null) {
      world.user = next;
    },
    setCanSave(value: boolean) {
      world.canSave = value;
      world.playerListeners.notify();
    },
    emitIdToken: () => world.idTokenListeners.notify(),
    ...controls(world),
  };
}

export type AccountHarness = ReturnType<typeof createAccountHarness>;

/** A started controller for a guest, with sign-in available. */
export function startGuest(options?: AccountHarnessOptions): AccountHarness {
  const h = createAccountHarness(options);
  h.controller.start();
  return h;
}

/** A started controller for a signed-in Google account. */
export function startGoogle(options?: AccountHarnessOptions): AccountHarness {
  return startGuest({ user: GOOGLE, ...options });
}

/** How many times `warn` was called with `message`. */
export function warnCount(h: AccountHarness, message: string): number {
  return h.warnings().filter(([text]) => text === message).length;
}
