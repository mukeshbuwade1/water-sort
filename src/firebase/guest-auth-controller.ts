import { type AuthStatus, type AuthUserState } from '@/firebase/auth-types';
import { describeAuthError, isPermanentAuthError, retryDelayMs } from '@/firebase/retry-policy';

/**
 * Keeps every player signed in as an anonymous guest, without Firebase or React: the real
 * Firebase and AppState calls come in through `GuestAuthDeps` (see `@/firebase/guest-auth`), so
 * the whole flow is tested with fakes and fake timers.
 */

export type GuestAuthDeps = {
  /** Calls back with the current user's uid, or null, now and after every change. */
  subscribeUser(listener: (uid: string | null) => void): () => void;
  /** Signs in a new anonymous user and resolves to its uid. */
  signIn(): Promise<string>;
  isAppActive(): boolean;
  subscribeAppActive(listener: (isActive: boolean) => void): () => void;
  now(): number;
  warn(message: string, detail: string): void;
};

export type GuestAuthController = {
  start(): void;
  stop(): void;
  getSnapshot(): AuthUserState;
  subscribe(listener: () => void): () => void;
};

const TRANSIENT_FAILURE_WARNING = 'Guest sign-in failed; retrying in the background.';
const PERMANENT_FAILURE_WARNING =
  'Guest sign-in is not available for this Firebase project, so the game runs offline.';

/** A uid only when it is a non-empty string, so `signedIn` always carries one. */
function toUid(uid: string | null): string | null {
  return typeof uid === 'string' && uid.length > 0 ? uid : null;
}

class GuestAuthMachine {
  private snapshot: AuthUserState = Object.freeze({ status: 'signedOut', uid: null });
  private readonly listeners = new Set<() => void>();
  private deps: GuestAuthDeps | null = null;
  private unsubscribers: (() => void)[] = [];
  private started = false;
  private stopped = false;
  /** False until the SDK has finished restoring the saved user and reported it. */
  private hasUserCallback = false;
  /** The uid from the latest user callback. */
  private lastUid: string | null = null;
  private inFlight = false;
  private failureCount = 0;
  private nextRetryAt: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private hasWarnedTransient = false;
  private isPermanentlyOff = false;

  constructor(private readonly resolveDeps: () => GuestAuthDeps | null) {}

  getSnapshot(): AuthUserState {
    return this.snapshot;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  start(): void {
    if (this.started || this.stopped) {
      return;
    }
    this.started = true;
    const deps = this.connect();
    if (deps === null) {
      this.unsubscribeAll();
      this.isPermanentlyOff = true;
      this.setState('unavailable', null);
    }
  }

  stop(): void {
    this.stopped = true;
    this.cancelTimer();
    this.unsubscribeAll();
  }

  /** Resolves the deps and subscribes to them; null when Firebase is off or setting up failed. */
  private connect(): GuestAuthDeps | null {
    try {
      const deps = this.resolveDeps();
      if (deps === null) {
        return null;
      }
      this.deps = deps;
      this.setState('signingIn', null);
      this.unsubscribers.push(deps.subscribeUser((uid) => this.handleUser(uid)));
      this.unsubscribers.push(
        deps.subscribeAppActive((isActive) => this.handleAppActive(isActive)),
      );
      return deps;
    } catch {
      // Startup must never throw into the app; Firebase then stays off for the session.
      return null;
    }
  }

  private isOff(): boolean {
    return this.stopped || this.isPermanentlyOff;
  }

  private handleUser(rawUid: string | null): void {
    const { deps } = this;
    if (deps === null || this.isOff()) {
      return;
    }
    this.hasUserCallback = true;
    this.lastUid = toUid(rawUid);
    if (this.lastUid !== null) {
      this.resetBackoff();
      this.setState('signedIn', this.lastUid);
      return;
    }
    if (this.inFlight) {
      this.setState('signingIn', null);
      return;
    }
    if (!this.signInOrWait(deps)) {
      this.setState('signedOut', null);
    }
  }

  private handleAppActive(isActive: boolean): void {
    if (!isActive) {
      this.cancelTimer();
      return;
    }
    this.resume();
  }

  /** Runs when the app comes to the foreground and when the retry timer fires. */
  private resume(): void {
    const { deps } = this;
    if (deps === null || this.snapshot.status !== 'signedOut') {
      return;
    }
    this.signInOrWait(deps);
  }

  /**
   * Starts a sign-in when one is allowed and due, or sets the timer for the next retry when one is
   * allowed but not due yet. Returns true when a sign-in started.
   */
  private signInOrWait(deps: GuestAuthDeps): boolean {
    const canSignIn =
      !this.isOff() &&
      this.hasUserCallback &&
      this.lastUid === null &&
      !this.inFlight &&
      deps.isAppActive();
    if (!canSignIn) {
      return false;
    }
    const waitMs = this.nextRetryAt === null ? 0 : this.nextRetryAt - deps.now();
    if (waitMs > 0) {
      this.scheduleRetry(waitMs);
      return false;
    }
    this.cancelTimer();
    this.inFlight = true;
    this.setState('signingIn', null);
    void this.runSignIn(deps);
    return true;
  }

  private async runSignIn(deps: GuestAuthDeps): Promise<void> {
    let uid: string;
    try {
      uid = await deps.signIn();
    } catch (error: unknown) {
      this.handleSignInFailure(deps, error);
      return;
    }
    this.handleSignInSuccess(deps, uid);
  }

  private handleSignInSuccess(deps: GuestAuthDeps, rawUid: string): void {
    this.inFlight = false;
    if (this.isOff()) {
      return;
    }
    const uid = toUid(rawUid);
    if (uid === null) {
      this.handleSignInFailure(deps, new TypeError('Guest sign-in returned no uid'));
      return;
    }
    this.resetBackoff();
    this.setState('signedIn', uid);
  }

  private handleSignInFailure(deps: GuestAuthDeps, error: unknown): void {
    this.inFlight = false;
    // A user arrived while the request was out, so the failure no longer matters.
    if (this.isOff() || this.lastUid !== null) {
      return;
    }
    if (isPermanentAuthError(error)) {
      this.isPermanentlyOff = true;
      this.cancelTimer();
      this.nextRetryAt = null;
      this.unsubscribeAll();
      deps.warn(PERMANENT_FAILURE_WARNING, describeAuthError(error));
      this.setState('unavailable', null);
      return;
    }
    this.failureCount += 1;
    this.nextRetryAt = deps.now() + retryDelayMs(this.failureCount);
    if (!this.hasWarnedTransient) {
      this.hasWarnedTransient = true;
      deps.warn(TRANSIENT_FAILURE_WARNING, describeAuthError(error));
    }
    this.setState('signedOut', null);
    this.signInOrWait(deps);
  }

  private resetBackoff(): void {
    this.failureCount = 0;
    this.nextRetryAt = null;
    this.cancelTimer();
  }

  private scheduleRetry(delayMs: number): void {
    this.cancelTimer();
    this.timer = setTimeout(() => {
      this.timer = null;
      this.resume();
    }, delayMs);
  }

  private cancelTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private unsubscribeAll(): void {
    const unsubscribers = this.unsubscribers;
    this.unsubscribers = [];
    for (const unsubscribe of unsubscribers) {
      unsubscribe();
    }
  }

  /** Publishes a new frozen snapshot, and tells listeners, only when status or uid changed. */
  private setState(status: AuthStatus, uid: string | null): void {
    if (this.snapshot.status === status && this.snapshot.uid === uid) {
      return;
    }
    this.snapshot = Object.freeze({ status, uid });
    for (const listener of [...this.listeners]) {
      listener();
    }
  }
}

/**
 * Creates the guest sign-in controller. `resolveDeps` runs once, inside the first `start()`; null
 * means Firebase is off, and the status becomes `unavailable`. Sign-in waits until the SDK has
 * reported the restored user, runs one request at a time, only in the foreground, and retries
 * transient failures with backoff. A permanent failure turns it off for the session.
 */
export function createGuestAuthController(
  resolveDeps: () => GuestAuthDeps | null,
): GuestAuthController {
  const machine = new GuestAuthMachine(resolveDeps);
  return {
    start: () => machine.start(),
    stop: () => machine.stop(),
    getSnapshot: () => machine.getSnapshot(),
    subscribe: (listener) => machine.subscribe(listener),
  };
}
