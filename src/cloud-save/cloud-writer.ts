import { playerContentJson } from '@/cloud-save/merge';
import {
  CLOUD_WRITE_DEBOUNCE_MS,
  cloudRetryDelayMs,
  isPermanentCloudError,
} from '@/cloud-save/sync-policy';
import { type PlayerData } from '@/player/types';

/**
 * Writes the local player document to one uid's cloud copy, for the sync controller: 3 s after the
 * last change, at once when the app leaves the foreground, and never when the content is the same
 * as the last write. No Firebase or React: the real calls come in through `CloudWriterDeps`.
 */

export type CloudWriterDeps = {
  getLocal(): PlayerData;
  writeCloud(uid: string, data: PlayerData): Promise<void>;
  isAppActive(): boolean;
};

export type CloudWriterHooks = {
  /** Runs `task`, and turns cloud save off instead of throwing if it throws. */
  guard(task: () => void): void;
  /** A write failed with an error a retry cannot fix. */
  onPermanentFailure(error: unknown): void;
  /** A write failed with an error a retry may fix; the writer retries on its own. */
  onTransientFailure(error: unknown): void;
};

type Timer = ReturnType<typeof setTimeout>;

export class CloudWriter {
  /** The uid writes go to, or null while paused (not live). */
  private liveUid: string | null = null;
  /** The content JSON (without `updatedAt`) last handed to `writeCloud` for the current uid. */
  private lastQueuedJson: string | null = null;
  private failures = 0;
  /** Bumped by `reset()`, so results of writes for an earlier uid are ignored. */
  private generation = 0;
  private debounceTimer: Timer | null = null;
  private retryTimer: Timer | null = null;

  constructor(
    private readonly deps: CloudWriterDeps,
    private readonly hooks: CloudWriterHooks,
  ) {}

  /** Goes live for `uid` after its initial sync, with one write made even when nothing changed. */
  start(uid: string): void {
    this.liveUid = uid;
    this.cancelTimers();
    const doc = this.deps.getLocal();
    void this.send(uid, doc, playerContentJson(doc));
  }

  /**
   * Sends the current document to the live uid at once, even when nothing changed, cancelling the
   * debounce. Resolves true once the server acknowledges that write, and false when not live or
   * the write fails (which also goes through the normal failure handling). Never rejects.
   */
  flush(): Promise<boolean> {
    const uid = this.liveUid;
    if (uid === null) {
      return Promise.resolve(false);
    }
    this.cancelTimers();
    const doc = this.deps.getLocal();
    return this.send(uid, doc, playerContentJson(doc));
  }

  /** Goes live again for the same, already synced uid, writing what changed in the meantime. */
  resume(uid: string): void {
    this.liveUid = uid;
    this.writeIfChanged();
  }

  /** Stops writing until `start` or `resume`; results of writes already sent still count. */
  pause(): void {
    this.liveUid = null;
    this.cancelTimers();
  }

  /** Pauses and forgets everything about the current uid. */
  reset(): void {
    this.pause();
    this.lastQueuedJson = null;
    this.failures = 0;
    this.generation += 1;
  }

  /** Every local change restarts the debounce timer; the document is serialized only when it fires. */
  handleLocalChange(): void {
    if (this.liveUid === null) {
      return;
    }
    this.cancelDebounce();
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.hooks.guard(() => this.writeIfChanged());
    }, CLOUD_WRITE_DEBOUNCE_MS);
  }

  /** Leaving or returning to the foreground drops pending timers and writes what changed, now. */
  handleAppActive(): void {
    if (this.liveUid === null) {
      return;
    }
    this.cancelTimers();
    this.writeIfChanged();
  }

  private writeIfChanged(): void {
    const uid = this.liveUid;
    if (uid === null) {
      return;
    }
    this.cancelDebounce();
    const doc = this.deps.getLocal();
    const json = playerContentJson(doc);
    if (json !== this.lastQueuedJson) {
      void this.send(uid, doc, json);
    }
  }

  /**
   * Hands the document to `writeCloud` without waiting for an earlier write: while offline the SDK
   * queues writes, and their promises do not settle until the connection returns. The promise
   * resolves true once the server has the write, false when it failed; it never rejects.
   */
  private send(uid: string, doc: PlayerData, json: string): Promise<boolean> {
    this.lastQueuedJson = json;
    return this.runWrite(uid, doc, json, this.generation);
  }

  private async runWrite(
    uid: string,
    doc: PlayerData,
    json: string,
    generation: number,
  ): Promise<boolean> {
    try {
      await this.deps.writeCloud(uid, doc);
    } catch (error: unknown) {
      this.hooks.guard(() => this.handleFailure(generation, json, error));
      return false;
    }
    this.hooks.guard(() => this.handleSuccess(generation));
    return true;
  }

  private handleSuccess(generation: number): void {
    if (generation === this.generation) {
      this.failures = 0;
    }
  }

  private handleFailure(generation: number, json: string, error: unknown): void {
    if (generation !== this.generation) {
      return;
    }
    if (isPermanentCloudError(error)) {
      this.hooks.onPermanentFailure(error);
      return;
    }
    this.hooks.onTransientFailure(error);
    // The failed content may not have reached the cloud, so the next check writes it again.
    if (this.lastQueuedJson === json) {
      this.lastQueuedJson = null;
    }
    this.failures += 1;
    if (this.liveUid !== null && this.deps.isAppActive()) {
      this.scheduleRetry(cloudRetryDelayMs(this.failures));
    }
  }

  private scheduleRetry(delayMs: number): void {
    this.cancelRetry();
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.hooks.guard(() => this.writeIfChanged());
    }, delayMs);
  }

  private cancelDebounce(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  private cancelRetry(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private cancelTimers(): void {
    this.cancelDebounce();
    this.cancelRetry();
  }
}
