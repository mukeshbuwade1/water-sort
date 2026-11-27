import { applyCloudCopy } from '@/cloud-save/apply-cloud-copy';
import { CloudWriter } from '@/cloud-save/cloud-writer';
import {
  CLOUD_READ_TIMEOUT_MS,
  cloudRetryDelayMs,
  isPermanentCloudError,
} from '@/cloud-save/sync-policy';
import {
  type CloudSyncController,
  type CloudSyncDeps,
  type CloudSyncStatus,
} from '@/cloud-save/types';
import { CLOUD_SAVE_WARNINGS, type CloudSaveWarning } from '@/cloud-save/warnings';
import { type AuthUserState } from '@/firebase/auth-types';
import { describeAuthError } from '@/firebase/retry-policy';

/**
 * Backs the player document up to the cloud, without Firebase or React: the real Firestore, store,
 * auth and AppState calls come in through `CloudSyncDeps` (see `@/cloud-save/cloud-save`), so the
 * whole flow is tested with fakes and fake timers. Once per signed-in uid it reads the cloud copy,
 * merges it into the local document and writes the result back; after that `CloudWriter` keeps
 * the cloud copy up to date.
 */

export type { CloudSyncController, CloudSyncDeps, CloudSyncStatus } from '@/cloud-save/types';

type Timer = ReturnType<typeof setTimeout>;

/** Stands in for the error when a read gets no answer within `CLOUD_READ_TIMEOUT_MS`. */
const READ_TIMEOUT = Symbol('read timeout');

/** The uid only when auth is `signedIn` with a non-empty uid. */
function signedInUid(auth: AuthUserState): string | null {
  return auth.status === 'signedIn' && typeof auth.uid === 'string' && auth.uid.length > 0
    ? auth.uid
    : null;
}

class CloudSyncMachine {
  private deps: CloudSyncDeps | null = null;
  private writer: CloudWriter | null = null;
  private started = false;
  private isOff = false;
  private unsubscribers: (() => void)[] = [];
  private readonly warned = new Set<CloudSaveWarning>();
  /** The uid while auth is `signedIn`, else null. */
  private authUid: string | null = null;
  /** The uid the per-uid state below belongs to; it outlives a sign-out. */
  private trackedUid: string | null = null;
  private isSynced = false;
  private isBlocked = false;
  /** Bumped for every read and every cancel, so a stale read result is ignored. */
  private readAttempt = 0;
  private isReading = false;
  private readFailures = 0;
  private isReadRetryPending = false;
  private readRetryTimer: Timer | null = null;
  private readTimeoutTimer: Timer | null = null;

  constructor(private readonly resolveDeps: () => CloudSyncDeps | null) {}

  getStatus(): CloudSyncStatus {
    if (!this.started) {
      return 'idle';
    }
    if (this.isOff) {
      return 'off';
    }
    if (this.authUid === null) {
      return 'waiting';
    }
    if (this.isBlocked) {
      return 'blocked';
    }
    if (this.isSynced) {
      return 'live';
    }
    return this.isReading ? 'reading' : 'waiting';
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    this.guard(() => this.connect());
  }

  stop(): void {
    this.started = true;
    this.turnOff();
  }

  /** Runs `task`; anything it throws turns cloud save off instead of reaching the caller. */
  private readonly guard = (task: () => void): void => {
    try {
      task();
    } catch {
      this.turnOff();
    }
  };

  private connect(): void {
    const deps = this.resolveDeps();
    if (deps === null || !deps.canSaveLocally()) {
      this.turnOff();
      return;
    }
    this.deps = deps;
    this.writer = new CloudWriter(deps, {
      guard: this.guard,
      onPermanentFailure: (error) => this.failPermanently(error),
      onTransientFailure: (error) => this.warnOnce('writeRetrying', describeAuthError(error)),
    });
    const { writer } = this;
    this.unsubscribers.push(deps.subscribeAuthUser(() => this.guard(() => this.handleAuth())));
    this.unsubscribers.push(
      deps.subscribeLocal(() => this.guard(() => writer.handleLocalChange())),
    );
    this.unsubscribers.push(
      deps.subscribeAppActive((isActive) => this.guard(() => this.handleAppActive(isActive))),
    );
    this.handleAuth();
  }

  private handleAuth(): void {
    const { deps, writer } = this;
    if (deps === null || writer === null || this.isOff) {
      return;
    }
    const auth = deps.getAuthUser();
    if (auth.status === 'unavailable') {
      this.turnOff();
      return;
    }
    const uid = signedInUid(auth);
    if (uid === this.authUid) {
      return;
    }
    if (uid === null) {
      this.authUid = null;
      writer.pause();
      this.cancelRead();
      return;
    }
    if (uid !== this.trackedUid) {
      this.resetForUid(uid, writer);
    }
    this.authUid = uid;
    // The same synced uid is back after a sign-out: no new read, just what changed meanwhile.
    if (this.isSynced) {
      writer.resume(uid);
      return;
    }
    this.readIfDue();
  }

  /** A different uid starts over: nothing more is read for, or written to, the old one. */
  private resetForUid(uid: string, writer: CloudWriter): void {
    this.cancelRead();
    writer.reset();
    this.trackedUid = uid;
    this.isSynced = false;
    this.isBlocked = false;
    this.readFailures = 0;
  }

  private handleAppActive(isActive: boolean): void {
    if (this.isOff) {
      return;
    }
    this.writer?.handleAppActive();
    // Leaving the foreground cancels a read retry timer but keeps the retry pending; returning to
    // the foreground runs a pending retry at once.
    this.cancelReadRetryTimer();
    if (isActive) {
      this.isReadRetryPending = false;
      this.readIfDue();
    }
  }

  private canRead(deps: CloudSyncDeps): boolean {
    const isDone = this.isSynced || this.isBlocked || this.isReading;
    return !this.isOff && !isDone && !this.isReadRetryPending && deps.isAppActive();
  }

  /** Starts the initial read for the signed-in uid when it is allowed and not waiting to retry. */
  private readIfDue(): void {
    const { deps, authUid } = this;
    if (deps === null || authUid === null || !this.canRead(deps)) {
      return;
    }
    this.readAttempt += 1;
    const attempt = this.readAttempt;
    this.isReading = true;
    this.readTimeoutTimer = setTimeout(() => {
      this.readTimeoutTimer = null;
      this.guard(() => this.handleReadFailure(attempt, READ_TIMEOUT));
    }, CLOUD_READ_TIMEOUT_MS);
    void this.runRead(deps, authUid, attempt);
  }

  private async runRead(deps: CloudSyncDeps, uid: string, attempt: number): Promise<void> {
    let raw: unknown;
    try {
      raw = await deps.readCloud(uid);
    } catch (error: unknown) {
      this.guard(() => this.handleReadFailure(attempt, error));
      return;
    }
    this.guard(() => this.handleReadResult(attempt, raw));
  }

  /** True only for the latest read, while it still counts (not timed out, cancelled or off). */
  private isCurrentRead(attempt: number): boolean {
    return attempt === this.readAttempt && this.isReading && !this.isOff;
  }

  private finishRead(): void {
    this.isReading = false;
    if (this.readTimeoutTimer !== null) {
      clearTimeout(this.readTimeoutTimer);
      this.readTimeoutTimer = null;
    }
  }

  private handleReadResult(attempt: number, raw: unknown): void {
    const { deps, writer, authUid } = this;
    if (!this.isCurrentRead(attempt) || deps === null || writer === null || authUid === null) {
      return;
    }
    this.finishRead();
    this.readFailures = 0;
    if (raw !== null) {
      const result = applyCloudCopy(deps.updateLocal, raw);
      if (result === null) {
        // The store refused the commit; an unmerged document must never overwrite the cloud copy.
        this.turnOff();
        return;
      }
      if (result.status === 'newer') {
        this.isBlocked = true;
        this.warnOnce('newerSchema', 'schemaVersion');
        return;
      }
      if (result.ignoredFields.length > 0) {
        this.warnOnce('invalidFields', result.ignoredFields.join(', '));
      }
    }
    this.isSynced = true;
    writer.start(authUid);
  }

  private handleReadFailure(attempt: number, error: unknown): void {
    if (!this.isCurrentRead(attempt)) {
      return;
    }
    this.finishRead();
    if (error !== READ_TIMEOUT && isPermanentCloudError(error)) {
      this.failPermanently(error);
      return;
    }
    this.warnOnce('readRetrying', error === READ_TIMEOUT ? 'timeout' : describeAuthError(error));
    this.readFailures += 1;
    this.isReadRetryPending = true;
    this.scheduleReadRetry();
  }

  /** Retries run only in the foreground; leaving it cancels the timer but keeps the retry pending. */
  private scheduleReadRetry(): void {
    if (this.deps === null || !this.deps.isAppActive()) {
      return;
    }
    this.cancelReadRetryTimer();
    this.readRetryTimer = setTimeout(() => {
      this.readRetryTimer = null;
      this.isReadRetryPending = false;
      this.guard(() => this.readIfDue());
    }, cloudRetryDelayMs(this.readFailures));
  }

  private cancelReadRetryTimer(): void {
    if (this.readRetryTimer !== null) {
      clearTimeout(this.readRetryTimer);
      this.readRetryTimer = null;
    }
  }

  /** Drops the read in flight (its result is ignored) and any pending retry. */
  private cancelRead(): void {
    this.readAttempt += 1;
    this.finishRead();
    this.cancelReadRetryTimer();
    this.isReadRetryPending = false;
  }

  private failPermanently(error: unknown): void {
    this.warnOnce('unavailable', describeAuthError(error));
    this.turnOff();
  }

  /** Off for the rest of the session: every timer cancelled and every listener removed. */
  private turnOff(): void {
    this.isOff = true;
    this.cancelRead();
    this.writer?.reset();
    const unsubscribers = this.unsubscribers;
    this.unsubscribers = [];
    for (const unsubscribe of unsubscribers) {
      try {
        unsubscribe();
      } catch {
        // Keep removing the others; nothing here may throw into the caller.
      }
    }
  }

  private warnOnce(warning: CloudSaveWarning, detail: string): void {
    if (this.deps === null || this.warned.has(warning)) {
      return;
    }
    this.warned.add(warning);
    try {
      this.deps.warn(CLOUD_SAVE_WARNINGS[warning], detail);
    } catch {
      // A failing logger must not stop cloud save.
    }
  }
}

/**
 * Creates the cloud save controller. `resolveDeps` runs once, inside the first `start()`; null, a
 * session that does not save locally, or Firebase auth being unavailable turn it off for the
 * session. It never throws into its caller or into a listener.
 */
export function createCloudSyncController(
  resolveDeps: () => CloudSyncDeps | null,
): CloudSyncController {
  const machine = new CloudSyncMachine(resolveDeps);
  return {
    start: () => machine.start(),
    stop: () => machine.stop(),
    getStatus: () => machine.getStatus(),
  };
}
