import { applyCloudCopy } from '@/cloud-save/apply-cloud-copy';
import { CloudReader } from '@/cloud-save/cloud-reader';
import { CloudWriter } from '@/cloud-save/cloud-writer';
import { CLOUD_FLUSH_TIMEOUT_MS } from '@/cloud-save/sync-policy';
import {
  type CloudReleaseOptions,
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
 * merges it into the local document and writes the result back (`CloudReader` runs the read);
 * after that `CloudWriter` keeps the cloud copy up to date. Account actions can hold every read and
 * write, and flush the latest document to the server.
 */

export type { CloudSyncController, CloudSyncDeps, CloudSyncStatus } from '@/cloud-save/types';

/** The uid only when auth is `signedIn` with a non-empty uid. */
function signedInUid(auth: AuthUserState): string | null {
  return auth.status === 'signedIn' && typeof auth.uid === 'string' && auth.uid.length > 0
    ? auth.uid
    : null;
}

class CloudSyncMachine {
  private deps: CloudSyncDeps | null = null;
  private writer: CloudWriter | null = null;
  private reader: CloudReader | null = null;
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
  /** While held (an account action is running), no cloud read starts and no write is sent. */
  private isHeld = false;
  /** The next read result for the tracked uid merges by the account-switch rule (M9). */
  private isSwitchMergeDue = false;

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
    return this.reader?.isReading() === true ? 'reading' : 'waiting';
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

  /** Cancels timers and any read in flight; nothing is read or written until `release`. */
  hold(): void {
    this.guard(() => {
      const { writer } = this;
      if (!this.started || this.isOff || writer === null || this.isHeld) {
        return;
      }
      this.isHeld = true;
      writer.pause();
      this.cancelRead();
    });
  }

  /**
   * Resumes for the signed-in uid: a synced uid writes (all, with `rewrite`), else reads first (by
   * the account-switch rule, with `accountSwitch`). The auth state is read again first, so a uid
   * change whose listener has not run yet is never written to as the old uid.
   */
  release(options: CloudReleaseOptions = {}): void {
    this.guard(() => {
      const { writer } = this;
      if (!this.started || this.isOff || writer === null || !this.isHeld) {
        return;
      }
      // Still held here, so a changed uid starts over without reading yet.
      this.handleAuth();
      this.isHeld = false;
      const uid = this.authUid;
      if (this.isOff || uid === null) {
        return;
      }
      if (!this.isSynced) {
        if (options.accountSwitch === true) {
          this.isSwitchMergeDue = true;
        }
        this.readIfDue();
      } else if (options.rewrite === true) {
        writer.start(uid);
      } else {
        writer.resume(uid);
      }
    });
  }

  /** True once a write of the current document to the live uid is acknowledged within 15 s. */
  flush(): Promise<boolean> {
    const { writer } = this;
    if (this.getStatus() !== 'live' || this.isHeld || writer === null) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      const timeout = setTimeout(() => resolve(false), CLOUD_FLUSH_TIMEOUT_MS);
      writer
        .flush()
        .then((isAcknowledged) => {
          clearTimeout(timeout);
          resolve(isAcknowledged);
          return undefined;
        })
        .catch(() => resolve(false));
    });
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
    this.reader = new CloudReader(deps, {
      guard: this.guard,
      onResult: (raw) => this.handleReadResult(raw),
      onPermanentFailure: (error) => this.failPermanently(error),
      onTransientFailure: (detail) => this.warnOnce('readRetrying', detail),
      onRetryDue: () => this.readIfDue(),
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
    if (this.isHeld) {
      return;
    }
    // The same synced uid is back after a sign-out: no new read, just what changed meanwhile.
    if (this.isSynced) {
      writer.resume(uid);
      return;
    }
    this.readIfDue();
  }

  /** A different uid starts over: nothing more is read for, or written to, the old one. */
  private resetForUid(uid: string, writer: CloudWriter): void {
    this.reader?.reset();
    writer.reset();
    this.trackedUid = uid;
    this.isSynced = false;
    this.isBlocked = false;
    this.isSwitchMergeDue = false;
  }

  private handleAppActive(isActive: boolean): void {
    if (this.isOff) {
      return;
    }
    this.writer?.handleAppActive();
    // Leaving the foreground cancels a read retry timer but keeps the retry pending; returning to
    // the foreground runs a pending retry at once.
    this.reader?.handleAppActive(isActive);
    if (isActive) {
      this.readIfDue();
    }
  }

  private canRead(deps: CloudSyncDeps, reader: CloudReader): boolean {
    const isDone = this.isSynced || this.isBlocked || reader.isReading();
    return !this.isOff && !this.isHeld && !isDone && !reader.isRetryPending() && deps.isAppActive();
  }

  /** Starts the initial read for the signed-in uid when it is allowed and not waiting to retry. */
  private readIfDue(): void {
    const { deps, reader, authUid } = this;
    if (deps === null || reader === null || authUid === null || !this.canRead(deps, reader)) {
      return;
    }
    reader.read(authUid);
  }

  private handleReadResult(raw: unknown): void {
    const { deps, writer, authUid } = this;
    if (this.isOff || deps === null || writer === null || authUid === null) {
      return;
    }
    const mode = this.isSwitchMergeDue ? 'accountSwitch' : 'sync';
    this.isSwitchMergeDue = false;
    if (raw !== null) {
      const result = applyCloudCopy(deps.updateLocal, raw, mode);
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

  /** Drops the read in flight (its result is ignored) and any pending retry. */
  private cancelRead(): void {
    this.reader?.cancel();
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
    hold: () => machine.hold(),
    release: (options) => machine.release(options),
    flush: () => machine.flush(),
  };
}
