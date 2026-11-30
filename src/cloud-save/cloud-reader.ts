import {
  CLOUD_READ_TIMEOUT_MS,
  cloudRetryDelayMs,
  isPermanentCloudError,
} from '@/cloud-save/sync-policy';
import { describeAuthError } from '@/firebase/retry-policy';

/**
 * Reads one uid's cloud copy for the sync controller: with a timeout, and with retries after a
 * transient failure (only in the foreground). No Firebase or React: the real calls come in through
 * `CloudReaderDeps`. The controller decides when a read is due; this class runs it and reports.
 */

export type CloudReaderDeps = {
  /** Resolves to the raw cloud document, or null when it does not exist. */
  readCloud(uid: string): Promise<unknown>;
  isAppActive(): boolean;
};

export type CloudReaderHooks = {
  /** Runs `task`, and turns cloud save off instead of throwing if it throws. */
  guard(task: () => void): void;
  /** The current read resolved; `raw` is the cloud document or null. */
  onResult(raw: unknown): void;
  /** The read failed with an error a retry cannot fix. */
  onPermanentFailure(error: unknown): void;
  /** The read failed or timed out; a retry is pending. `detail`: the error code or `timeout`. */
  onTransientFailure(detail: string): void;
  /** The retry timer fired; the controller starts the read again if it is still due. */
  onRetryDue(): void;
};

type Timer = ReturnType<typeof setTimeout>;

/** Stands in for the error when a read gets no answer within `CLOUD_READ_TIMEOUT_MS`. */
const READ_TIMEOUT = Symbol('read timeout');

export class CloudReader {
  /** Bumped for every read and every cancel, so a stale read result is ignored. */
  private attempt = 0;
  private reading = false;
  private failures = 0;
  private retryPending = false;
  private retryTimer: Timer | null = null;
  private timeoutTimer: Timer | null = null;

  constructor(
    private readonly deps: CloudReaderDeps,
    private readonly hooks: CloudReaderHooks,
  ) {}

  isReading(): boolean {
    return this.reading;
  }

  /** A failed read is waiting for its retry (timer, or the return to the foreground). */
  isRetryPending(): boolean {
    return this.retryPending;
  }

  /** Starts a read of `uid`'s cloud copy, which fails as `timeout` after `CLOUD_READ_TIMEOUT_MS`. */
  read(uid: string): void {
    this.attempt += 1;
    const { attempt } = this;
    this.reading = true;
    this.timeoutTimer = setTimeout(() => {
      this.timeoutTimer = null;
      this.hooks.guard(() => this.handleFailure(attempt, READ_TIMEOUT));
    }, CLOUD_READ_TIMEOUT_MS);
    void this.run(uid, attempt);
  }

  /** Drops the read in flight (its result is ignored) and any pending retry. */
  cancel(): void {
    this.attempt += 1;
    this.finish();
    this.cancelRetryTimer();
    this.retryPending = false;
  }

  /** Cancels, and forgets the failures counted so far (a different uid starts over). */
  reset(): void {
    this.cancel();
    this.failures = 0;
  }

  /**
   * Leaving the foreground cancels a retry timer but keeps the retry pending; returning to the
   * foreground clears it, so the controller runs the read at once.
   */
  handleAppActive(isActive: boolean): void {
    this.cancelRetryTimer();
    if (isActive) {
      this.retryPending = false;
    }
  }

  private async run(uid: string, attempt: number): Promise<void> {
    let raw: unknown;
    try {
      raw = await this.deps.readCloud(uid);
    } catch (error: unknown) {
      this.hooks.guard(() => this.handleFailure(attempt, error));
      return;
    }
    this.hooks.guard(() => this.handleResult(attempt, raw));
  }

  /** True only for the latest read, while it still counts (not timed out or cancelled). */
  private isCurrent(attempt: number): boolean {
    return attempt === this.attempt && this.reading;
  }

  private finish(): void {
    this.reading = false;
    if (this.timeoutTimer !== null) {
      clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
  }

  private handleResult(attempt: number, raw: unknown): void {
    if (!this.isCurrent(attempt)) {
      return;
    }
    this.finish();
    this.failures = 0;
    this.hooks.onResult(raw);
  }

  private handleFailure(attempt: number, error: unknown): void {
    if (!this.isCurrent(attempt)) {
      return;
    }
    this.finish();
    if (error !== READ_TIMEOUT && isPermanentCloudError(error)) {
      this.hooks.onPermanentFailure(error);
      return;
    }
    this.hooks.onTransientFailure(error === READ_TIMEOUT ? 'timeout' : describeAuthError(error));
    this.failures += 1;
    this.retryPending = true;
    this.scheduleRetry();
  }

  /** Retries run only in the foreground; leaving it cancels the timer but keeps the retry pending. */
  private scheduleRetry(): void {
    if (!this.deps.isAppActive()) {
      return;
    }
    this.cancelRetryTimer();
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.retryPending = false;
      this.hooks.guard(() => this.hooks.onRetryDue());
    }, cloudRetryDelayMs(this.failures));
  }

  private cancelRetryTimer(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }
}
