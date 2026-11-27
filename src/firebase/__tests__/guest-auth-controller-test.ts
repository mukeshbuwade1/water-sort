import { type AuthUserState } from '@/firebase/auth-types';
import { createGuestAuthController, type GuestAuthDeps } from '@/firebase/guest-auth-controller';

const W5 = 'Guest sign-in failed; retrying in the background.';
const W6 = 'Guest sign-in is not available for this Firebase project, so the game runs offline.';
const NET = { code: 'auth/network-request-failed' };
const PERM = { code: 'auth/operation-not-allowed' };
const HOUR_MS = 3_600_000;

type Call = { resolve: (uid: string) => void; reject: (error: unknown) => void };

/** Lets the controller's `await` on a settled sign-in promise run. */
async function flush(): Promise<void> {
  for (let i = 0; i < 10; i += 1) {
    await Promise.resolve();
  }
}

function holdsInvariant(state: AuthUserState): boolean {
  const hasUid = typeof state.uid === 'string' && state.uid.length > 0;
  return hasUid ? state.status === 'signedIn' : state.status !== 'signedIn' && state.uid === null;
}

function createHarness({ available = true, active = true } = {}) {
  let userListener: ((uid: string | null) => void) | null = null;
  let activeListener: ((isActive: boolean) => void) | null = null;
  let isActive = active;
  const calls: Call[] = [];
  const unsubscribeUser = jest.fn();
  const unsubscribeAppActive = jest.fn();
  const deps = {
    subscribeUser: jest.fn((listener: (uid: string | null) => void) => {
      userListener = listener;
      return unsubscribeUser;
    }),
    signIn: jest.fn(
      () => new Promise<string>((resolve, reject) => calls.push({ resolve, reject })),
    ),
    isAppActive: () => isActive,
    subscribeAppActive: jest.fn((listener: (value: boolean) => void) => {
      activeListener = listener;
      return unsubscribeAppActive;
    }),
    now: () => Date.now(),
    warn: jest.fn<void, [string, string]>(),
  } satisfies GuestAuthDeps;
  const resolveDeps = jest.fn(() => (available ? deps : null));
  const controller = createGuestAuthController(resolveDeps);
  const history: AuthUserState[] = [];
  const listener = jest.fn(() => history.push(controller.getSnapshot()));
  controller.subscribe(listener);

  function lastCall(): Call {
    const call = calls.at(-1);
    if (call === undefined) {
      throw new Error('signIn was not called');
    }
    return call;
  }

  return {
    controller,
    deps,
    resolveDeps,
    listener,
    history,
    unsubscribeUser,
    unsubscribeAppActive,
    state: () => controller.getSnapshot(),
    callCount: () => deps.signIn.mock.calls.length,
    emitUser: (uid: string | null) => userListener?.(uid),
    setActive: (value: boolean) => {
      isActive = value;
      activeListener?.(value);
    },
    resolveLast: async (uid: string) => {
      lastCall().resolve(uid);
      await flush();
    },
    rejectLast: async (error: unknown) => {
      lastCall().reject(error);
      await flush();
    },
  };
}

type Harness = ReturnType<typeof createHarness>;

/** Starts and reports that no user was restored, so the first sign-in call is in flight. */
function startSignedOut(options?: { available?: boolean; active?: boolean }): Harness {
  const h = createHarness(options);
  h.controller.start();
  h.emitUser(null);
  return h;
}

function expectState(h: Harness, status: AuthUserState['status'], uid: string | null): void {
  expect(h.state()).toEqual({ status, uid });
  expect(holdsInvariant(h.state())).toBe(true);
}

/** S6: three network failures, each retried after the backoff delay. */
async function runThreeNetworkFailures(h: Harness): Promise<void> {
  await h.rejectLast(NET);
  expectState(h, 'signedOut', null);
  for (const delay of [5_000, 10_000, 20_000]) {
    const callsBefore = h.callCount();
    jest.advanceTimersByTime(delay - 1);
    expect(h.callCount()).toBe(callsBefore);
    expectState(h, 'signedOut', null);
    jest.advanceTimersByTime(1);
    expect(h.callCount()).toBe(callsBefore + 1);
    expectState(h, 'signingIn', null);
    if (delay < 20_000) {
      await h.rejectLast(NET);
      expectState(h, 'signedOut', null);
    }
  }
}

beforeEach(() => {
  jest.useFakeTimers({ now: 1_000_000 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('guest auth controller: start and restore', () => {
  it('S1: does nothing before start', () => {
    const h = createHarness();
    expect(h.state()).toEqual({ status: 'signedOut', uid: null });
    expect(h.resolveDeps).not.toHaveBeenCalled();
    expect(h.deps.subscribeUser).not.toHaveBeenCalled();
    expect(h.deps.subscribeAppActive).not.toHaveBeenCalled();
  });

  it('S2: is unavailable when Firebase is off, and tells earlier listeners once', () => {
    const h = createHarness({ available: false });
    h.controller.start();
    expectState(h, 'unavailable', null);
    expect(h.listener).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeUser).not.toHaveBeenCalled();
    expect(h.deps.subscribeAppActive).not.toHaveBeenCalled();
  });

  it('S3: restores the saved user before any sign-in', () => {
    const h = createHarness();
    h.controller.start();
    expectState(h, 'signingIn', null);
    expect(h.deps.subscribeUser).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeAppActive).toHaveBeenCalledTimes(1);
    expect(h.deps.signIn).not.toHaveBeenCalled();
  });

  it('S4: keeps a restored user without signing in', () => {
    const h = createHarness();
    h.controller.start();
    h.emitUser('uid-a');
    expectState(h, 'signedIn', 'uid-a');
    expect(h.deps.signIn).not.toHaveBeenCalled();
  });

  it('S5: signs in a new guest when no user was restored', async () => {
    const h = startSignedOut();
    expect(h.callCount()).toBe(1);
    expectState(h, 'signingIn', null);
    await h.resolveLast('uid-b');
    expectState(h, 'signedIn', 'uid-b');
  });

  it('S18: subscribes once when started twice', () => {
    const h = createHarness();
    h.controller.start();
    h.controller.start();
    expect(h.resolveDeps).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeUser).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeAppActive).toHaveBeenCalledTimes(1);
  });
});

describe('guest auth controller: failures', () => {
  it('S6: retries a network failure after 5 s, 10 s, then 20 s', async () => {
    const h = startSignedOut();
    await runThreeNetworkFailures(h);
    expect(h.callCount()).toBe(4);
    expect(h.history.every(holdsInvariant)).toBe(true);
  });

  it('S7: stops for the session on a permanent failure', async () => {
    const h = startSignedOut();
    await h.rejectLast(PERM);
    expectState(h, 'unavailable', null);
    jest.advanceTimersByTime(HOUR_MS);
    h.setActive(false);
    h.setActive(true);
    h.emitUser(null);
    expect(h.callCount()).toBe(1);
    expectState(h, 'unavailable', null);
  });

  it('S12: ignores a failure that arrives after a user', async () => {
    const h = startSignedOut();
    h.emitUser('uid-c');
    await h.rejectLast(NET);
    expectState(h, 'signedIn', 'uid-c');
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.callCount()).toBe(1);
    expect(h.deps.warn).not.toHaveBeenCalled();
  });

  it('S14: resets the backoff after a success', async () => {
    const h = startSignedOut();
    await h.rejectLast(NET);
    expectState(h, 'signedOut', null);
    jest.advanceTimersByTime(5_000);
    expectState(h, 'signingIn', null);
    await h.rejectLast(NET);
    jest.advanceTimersByTime(10_000);
    expect(h.callCount()).toBe(3);
    await h.resolveLast('uid-d');
    expectState(h, 'signedIn', 'uid-d');
    h.emitUser(null);
    expect(h.callCount()).toBe(4);
    expectState(h, 'signingIn', null);
    await h.rejectLast(NET);
    expectState(h, 'signedOut', null);
    jest.advanceTimersByTime(4_999);
    expect(h.callCount()).toBe(4);
    jest.advanceTimersByTime(1);
    expect(h.callCount()).toBe(5);
    expect(h.history.every(holdsInvariant)).toBe(true);
  });

  it('S16: warns once per kind, with the error code only', async () => {
    const transient = startSignedOut();
    await runThreeNetworkFailures(transient);
    expect(transient.deps.warn.mock.calls).toEqual([[W5, 'auth/network-request-failed']]);

    const permanent = startSignedOut();
    await permanent.rejectLast(PERM);
    expect(permanent.deps.warn.mock.calls).toEqual([[W6, 'auth/operation-not-allowed']]);

    const args = [...transient.deps.warn.mock.calls, ...permanent.deps.warn.mock.calls].flat();
    expect(args.some((arg) => arg.includes('uid-'))).toBe(false);
  });
});

describe('guest auth controller: app activity and users', () => {
  it('S8: waits while in the background, then retries at once when due', async () => {
    const h = startSignedOut();
    await h.rejectLast(NET);
    jest.advanceTimersByTime(1_000);
    h.setActive(false);
    jest.advanceTimersByTime(599_000);
    expect(h.callCount()).toBe(1);
    h.setActive(true);
    expect(h.callCount()).toBe(2);
  });

  it('S9: keeps the retry time when the app returns before it is due', async () => {
    const h = startSignedOut();
    await h.rejectLast(NET);
    jest.advanceTimersByTime(1_000);
    h.setActive(false);
    jest.advanceTimersByTime(1_000);
    h.setActive(true);
    expect(h.callCount()).toBe(1);
    jest.advanceTimersByTime(2_999);
    expect(h.callCount()).toBe(1);
    jest.advanceTimersByTime(1);
    expect(h.callCount()).toBe(2);
  });

  it('S10: does not sign in until the app is active', () => {
    const h = startSignedOut({ active: false });
    expectState(h, 'signedOut', null);
    expect(h.callCount()).toBe(0);
    h.setActive(true);
    expect(h.callCount()).toBe(1);
  });

  it('S11: signs in at once when the user signs out', () => {
    const h = createHarness();
    h.controller.start();
    h.emitUser('uid-a');
    h.emitUser(null);
    expect(h.callCount()).toBe(1);
    expectState(h, 'signingIn', null);
  });

  it('S13: never runs two sign-ins at once', () => {
    const h = startSignedOut();
    h.setActive(false);
    h.setActive(true);
    h.emitUser(null);
    expect(h.callCount()).toBe(1);
  });
});

describe('guest auth controller: snapshots and stop', () => {
  it('S15: keeps the same snapshot and stays quiet when nothing changed', () => {
    const h = createHarness();
    h.controller.start();
    h.emitUser('uid-a');
    const before = h.state();
    h.listener.mockClear();
    h.emitUser('uid-a');
    expect(h.listener).not.toHaveBeenCalled();
    expect(h.state()).toBe(before);
    expect(h.state()).toBe(before);
    expect(Object.isFrozen(before)).toBe(true);
  });

  it('S17: stop unsubscribes, cancels the retry and makes later starts do nothing', async () => {
    const h = startSignedOut();
    await h.rejectLast(NET);
    h.controller.stop();
    expect(h.unsubscribeUser).toHaveBeenCalledTimes(1);
    expect(h.unsubscribeAppActive).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(HOUR_MS);
    expect(h.callCount()).toBe(1);
    h.controller.start();
    expect(h.resolveDeps).toHaveBeenCalledTimes(1);
    expect(h.deps.subscribeUser).toHaveBeenCalledTimes(1);
  });

  it('S19: tells listeners once when the sign-in result and the user callback agree', async () => {
    const h = startSignedOut();
    h.listener.mockClear();
    await h.resolveLast('uid-b');
    h.emitUser('uid-b');
    expect(h.listener).toHaveBeenCalledTimes(1);
    expectState(h, 'signedIn', 'uid-b');
  });
});
