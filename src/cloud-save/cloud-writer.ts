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
 * as the last write. At most one write is in flight per uid: while offline the SDK queues writes
 * and their promises do not settle until the connection returns, so instead of queueing a full
 * document per change, the writer only remembers that newer content exists and sends the latest
 * once, when the write in flight settles. No Firebase or React: the real calls come in through
 * `CloudWriterDeps`.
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

/**
 * What to send once the write in flight settles: nothing; the latest content when it differs from
 * what that write sent (a write was asked for meanwhile); or the latest content even when it does
 * not (`start` asked for a full rewrite meanwhile).
 */
type FollowUp = 'none' | 'ifChanged' | 'always';

/** How a write in flight ended, for a `flush` that waited on it. */
type SettledWrite = {
  /** The server acknowledged the write. */
  isAcknowledged: boolean;
  /** It carried the live uid's latest content, so no follow-up was needed. */
  isLatest: boolean;
  /** The follow-up it started with the latest content (resolving as `send` does), or null. */
  followUp: Promise<boolean> | null;
};

export class CloudWriter {
  /** The uid writes go to, or null while paused (not live). */
  private liveUid: string | null = null;
  /**
   * The content JSON (without `updatedAt`) last handed to `writeCloud` for the current uid, or null
   * when the cloud copy may lack it (a failed write, or a rewrite asked for), so the next check
   * writes it again.
   */
  private lastQueuedJson: string | null = null;
  /** Write failures in a row for the current uid, which set the retry backoff. */
  private failures = 0;
  /**
   * Bumped by `reset()`, so results of writes for an earlier uid are ignored, and such a write
   * neither blocks nor starts a write for the current uid.
   */
  private generation = 0;
  /** Settles once the one write in flight for the current generation does; null when none is. */
  private inFlight: Promise<SettledWrite> | null = null;
  /** What to send once the write in flight settles; always `none` while nothing is in flight. */
  private followUp: FollowUp = 'none';
  /** Fires `CLOUD_WRITE_DEBOUNCE_MS` after the last local change. */
  private debounceTimer: Timer | null = null;
  /** Fires when a failed write is due to be tried again. */
  private retryTimer: Timer | null = null;

  constructor(
    private readonly deps: CloudWriterDeps,
    private readonly hooks: CloudWriterHooks,
  ) {}

  /**
   * Goes live for `uid` after its initial sync, with one write made even when nothing changed. With
   * a write in flight (a rewrite for an already synced uid), that write is made once it settles.
   */
  start(uid: string): void {
    this.liveUid = uid;
    this.cancelTimers();
    if (this.inFlight === null) {
      void this.sendLatest(uid);
      return;
    }
    // The cloud copy may lose what the write in flight carries (its document was deleted), so the
    // content goes again even when unchanged: as the follow-up, or at the next check when a pause
    // skips the follow-up.
    this.lastQueuedJson = null;
    this.followUp = 'always';
  }

  /**
   * Sends the current document to the live uid at once, even when nothing changed, cancelling the
   * debounce. Resolves true once the server acknowledges that write, and false when not live or
   * the write fails (which also goes through the normal failure handling). Never rejects. With a
   * write in flight, it waits for that write to settle instead, then for the follow-up carrying the
   * latest content when that content differs; with no follow-up, it resolves as the settled write
   * did when that write carried the latest content, and false otherwise.
   */
  flush(): Promise<boolean> {
    const uid = this.liveUid;
    if (uid === null) {
      return Promise.resolve(false);
    }
    this.cancelTimers();
    const { inFlight } = this;
    if (inFlight === null) {
      return this.sendLatest(uid);
    }
    this.markDirty();
    return this.flushAfter(inFlight);
  }

  /** Goes live again for the same, already synced uid, writing what changed in the meantime. */
  resume(uid: string): void {
    this.liveUid = uid;
    this.writeIfChanged();
  }

  /**
   * Stops writing until `start` or `resume`; results of writes already sent still count, but a
   * write that settles while paused sends no follow-up (`resume` writes what changed).
   */
  pause(): void {
    this.liveUid = null;
    this.cancelTimers();
  }

  /**
   * Pauses and forgets everything about the current uid. Its write in flight, if any, no longer
   * counts: the next uid may write at once, and that write's result starts nothing.
   */
  reset(): void {
    this.pause();
    this.lastQueuedJson = null;
    this.failures = 0;
    this.generation += 1;
    this.inFlight = null;
    this.followUp = 'none';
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

  /**
   * Writes the current document when its content differs from the last write. With a write in
   * flight it only marks the writer dirty, without reading the document: the latest content goes
   * once that write settles.
   */
  private writeIfChanged(): void {
    const uid = this.liveUid;
    if (uid === null) {
      return;
    }
    this.cancelDebounce();
    if (this.inFlight !== null) {
      this.markDirty();
      return;
    }
    const doc = this.deps.getLocal();
    const json = playerContentJson(doc);
    if (json !== this.lastQueuedJson) {
      void this.send(uid, doc, json);
    }
  }

  /** Remembers that newer content may exist, to be sent once the write in flight settles. */
  private markDirty(): void {
    if (this.followUp === 'none') {
      this.followUp = 'ifChanged';
    }
  }

  /** Sends the current document to `uid`, even when it is the same as the last write. */
  private sendLatest(uid: string): Promise<boolean> {
    const doc = this.deps.getLocal();
    return this.send(uid, doc, playerContentJson(doc));
  }

  /**
   * Hands the document to `writeCloud`, only when nothing is in flight for this generation, and
   * keeps the write as the one in flight. The promise resolves true once the server has the write,
   * false when it failed; it never rejects. A synchronous throw fails at once, with nothing left in
   * flight.
   */
  private send(uid: string, doc: PlayerData, json: string): Promise<boolean> {
    this.lastQueuedJson = json;
    const { generation } = this;
    let request: Promise<void>;
    try {
      request = this.deps.writeCloud(uid, doc);
    } catch (error: unknown) {
      this.hooks.guard(() => this.handleFailure(generation, json, error));
      return Promise.resolve(false);
    }
    // `request` is awaited first, so this is set before the write can settle.
    const settled = this.awaitWrite(request, generation, json);
    this.inFlight = settled;
    return settled.then((outcome) => outcome.isAcknowledged);
  }

  /** Waits for a sent write, handles its result, then frees its slot. Never rejects. */
  private async awaitWrite(
    request: Promise<void>,
    generation: number,
    json: string,
  ): Promise<SettledWrite> {
    const isAcknowledged = await this.awaitAcknowledgement(request, generation, json);
    const outcome: SettledWrite = { isAcknowledged, isLatest: false, followUp: null };
    this.hooks.guard(() => this.handleSettled(generation, json, outcome));
    return outcome;
  }

  /** Waits for `request` and runs the success or failure handling; true once the server has it. */
  private async awaitAcknowledgement(
    request: Promise<void>,
    generation: number,
    json: string,
  ): Promise<boolean> {
    try {
      await request;
    } catch (error: unknown) {
      this.hooks.guard(() => this.handleFailure(generation, json, error));
      return false;
    }
    this.hooks.guard(() => this.handleSuccess(generation));
    return true;
  }

  /**
   * A flush with a write in flight: waits for that write to settle, then for the follow-up it
   * started. Without one, true only when the settled write was acknowledged and carried the live
   * uid's latest content. Never rejects.
   */
  private async flushAfter(inFlight: Promise<SettledWrite>): Promise<boolean> {
    const outcome = await inFlight;
    if (outcome.followUp !== null) {
      return outcome.followUp;
    }
    return outcome.isAcknowledged && outcome.isLatest;
  }

  /** Resets the backoff once a write for the current uid succeeds. */
  private handleSuccess(generation: number): void {
    if (generation === this.generation) {
      this.failures = 0;
    }
  }

  /** Reports a failed write for the current uid, and schedules a retry for a transient one. */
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

  /**
   * After the current uid's write in flight settled (`json` is what it sent): frees the slot, then,
   * when live and a follow-up is due, sends the latest content once, never a backlog. Records on
   * `outcome` what a waiting flush needs. A write for an earlier uid changes nothing here.
   */
  private handleSettled(generation: number, json: string, outcome: SettledWrite): void {
    if (generation !== this.generation) {
      return;
    }
    this.inFlight = null;
    const { followUp, liveUid } = this;
    this.followUp = 'none';
    if (followUp === 'none' || liveUid === null) {
      return;
    }
    const doc = this.deps.getLocal();
    const latestJson = playerContentJson(doc);
    if (followUp === 'ifChanged' && latestJson === json) {
      outcome.isLatest = true;
      return;
    }
    outcome.followUp = this.send(liveUid, doc, latestJson);
  }

  /** Runs `writeIfChanged` after `delayMs`, replacing any retry already scheduled. */
  private scheduleRetry(delayMs: number): void {
    this.cancelRetry();
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.hooks.guard(() => this.writeIfChanged());
    }, delayMs);
  }

  /** Drops the debounce timer, if set. */
  private cancelDebounce(): void {
    if (this.debounceTimer !== null) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
  }

  /** Drops the retry timer, if set. */
  private cancelRetry(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  /** Drops both timers. */
  private cancelTimers(): void {
    this.cancelDebounce();
    this.cancelRetry();
  }
}
