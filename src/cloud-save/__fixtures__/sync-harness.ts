import { L } from '@/cloud-save/__fixtures__/player-data';
import { createCloudSyncController, type CloudSyncDeps } from '@/cloud-save/sync-controller';
import { type AuthStatus, type AuthUserState } from '@/firebase/auth-types';
import { type PlayerData } from '@/player/types';

/**
 * Fakes for the cloud sync controller tests (spec Table S): auth, the player store, the cloud and
 * AppState, all driven by the test. Not a test suite.
 */

export const WARNINGS = {
  C1: 'Cloud save could not reach the server; retrying in the background.',
  C2: 'Cloud save is not available for this Firebase project, so progress is saved on this device only.',
  C3: 'Cloud save data comes from a newer version of the game; cloud sync is paused for this session.',
  C4: 'Cloud save data had invalid fields, which were ignored.',
  C5: 'Cloud save could not upload progress; retrying in the background.',
} as const;

export const NET = { code: 'unavailable' };
export const DENIED = { code: 'permission-denied' };
export const HOUR_MS = 3_600_000;

type PendingRead = {
  uid: string;
  resolve: (raw: unknown) => void;
  reject: (error: unknown) => void;
};
type PendingWrite = {
  uid: string;
  data: PlayerData;
  resolve: () => void;
  reject: (error: unknown) => void;
};

export type HarnessOptions = {
  available?: boolean;
  canSave?: boolean;
  active?: boolean;
  auth?: AuthUserState;
  local?: PlayerData;
};

/** Lets the controller's `await` on a settled promise run. */
export async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await Promise.resolve();
  }
}

function notifyAll(listeners: Set<() => void>): void {
  for (const listener of [...listeners]) {
    listener();
  }
}

export function createSyncHarness(options: HarnessOptions = {}) {
  let auth: AuthUserState = options.auth ?? { status: 'signedOut', uid: null };
  let local: PlayerData = options.local ?? L;
  let isActive = options.active ?? true;
  const authListeners = new Set<() => void>();
  const localListeners = new Set<() => void>();
  const activeListeners = new Set<(value: boolean) => void>();
  const reads: PendingRead[] = [];
  const writes: PendingWrite[] = [];
  const unsubscribeAuth = jest.fn(() => authListeners.clear());
  const unsubscribeLocal = jest.fn(() => localListeners.clear());
  const unsubscribeActive = jest.fn(() => activeListeners.clear());

  const updateLocal = (recipe: (current: PlayerData, now: number) => PlayerData): boolean => {
    const now = Date.now();
    const next = recipe(local, now);
    if (next === local) {
      return false;
    }
    local = { ...next, updatedAt: now };
    notifyAll(localListeners);
    return true;
  };

  const deps = {
    getAuthUser: () => auth,
    subscribeAuthUser: jest.fn((listener: () => void) => {
      authListeners.add(listener);
      return unsubscribeAuth;
    }),
    canSaveLocally: () => options.canSave ?? true,
    getLocal: () => local,
    subscribeLocal: jest.fn((listener: () => void) => {
      localListeners.add(listener);
      return unsubscribeLocal;
    }),
    updateLocal: jest.fn(updateLocal),
    readCloud: jest.fn(
      (uid: string) =>
        new Promise<unknown>((resolve, reject) => reads.push({ uid, resolve, reject })),
    ),
    writeCloud: jest.fn(
      (uid: string, data: PlayerData) =>
        new Promise<void>((resolve, reject) => writes.push({ uid, data, resolve, reject })),
    ),
    isAppActive: () => isActive,
    subscribeAppActive: jest.fn((listener: (value: boolean) => void) => {
      activeListeners.add(listener);
      return unsubscribeActive;
    }),
    now: () => Date.now(),
    warn: jest.fn<void, [string, string]>(),
  } satisfies CloudSyncDeps;

  const resolveDeps = jest.fn(() => (options.available === false ? null : deps));
  const controller = createCloudSyncController(resolveDeps);

  function readAt(index = reads.length - 1): PendingRead {
    const read = reads.at(index);
    if (read === undefined) {
      throw new Error('readCloud was not called');
    }
    return read;
  }

  function pendingWrite(): PendingWrite {
    const write = writes.at(-1);
    if (write === undefined) {
      throw new Error('writeCloud was not called');
    }
    return write;
  }

  return {
    controller,
    deps,
    resolveDeps,
    unsubscribers: [unsubscribeAuth, unsubscribeLocal, unsubscribeActive],
    status: () => controller.getStatus(),
    local: () => local,
    readCount: () => deps.readCloud.mock.calls.length,
    writeCount: () => deps.writeCloud.mock.calls.length,
    writes,
    lastWrite: () => pendingWrite(),
    warnings: () => deps.warn.mock.calls,
    setAuth: (status: AuthStatus, uid: string | null = null) => {
      auth = { status, uid };
      notifyAll(authListeners);
    },
    /** Changes the auth state before its listeners have run. */
    setAuthQuietly: (status: AuthStatus, uid: string | null = null) => {
      auth = { status, uid };
    },
    changeLocal: (patch: Partial<PlayerData>) =>
      updateLocal((current) => ({ ...current, ...patch })),
    setActive: (value: boolean) => {
      isActive = value;
      for (const listener of [...activeListeners]) {
        listener(value);
      }
    },
    /** Settles the latest read, or the one at `index` (in call order). */
    resolveRead: async (raw: unknown, index?: number) => {
      readAt(index).resolve(raw);
      await flush();
    },
    rejectRead: async (error: unknown, index?: number) => {
      readAt(index).reject(error);
      await flush();
    },
    resolveWrite: async (write: PendingWrite = pendingWrite()) => {
      write.resolve();
      await flush();
    },
    rejectWrite: async (error: unknown, write: PendingWrite = pendingWrite()) => {
      write.reject(error);
      await flush();
    },
  };
}

export type SyncHarness = ReturnType<typeof createSyncHarness>;

/** S5: starts signed out, then signs in as `uid`, so the initial read is in flight. */
export function startReading(options?: HarnessOptions, uid = 'u1'): SyncHarness {
  const h = createSyncHarness(options);
  h.controller.start();
  h.setAuth('signedIn', uid);
  return h;
}

/** Signs in as `uid` and finds no cloud document, so the controller is live after one write. */
export async function startLive(options?: HarnessOptions, uid = 'u1'): Promise<SyncHarness> {
  const h = startReading(options, uid);
  await h.resolveRead(null);
  await h.resolveWrite();
  return h;
}

/** How many times `warn` was called with `message`. */
export function warnCount(h: SyncHarness, message: string): number {
  return h.warnings().filter(([text]) => text === message).length;
}
