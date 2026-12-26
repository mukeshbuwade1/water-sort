import {
  type FullScreenAdEvent,
  type FullScreenFormat,
  type FullScreenStatus,
  type LoadFailure,
  type NativeFullScreenAd,
} from '@/ads/types';
import { type logEvent } from '@/analytics/analytics';
import {
  adFailReasonParam,
  type AdPlacementParam,
  type RewardedPlacementParam,
} from '@/analytics/events';

/**
 * A show that has not opened this long after `show()` counts as failed, so nobody waits on it. An
 * interstitial gets longer: the level complete card waits for it, showing that an ad is loading,
 * so one that opens a little late still opens over the card instead of over the next level. A
 * rewarded ad is one the player asked for, over the level they are playing.
 */
export const FULL_SCREEN_AD_OPEN_TIMEOUT_MS: Readonly<Record<FullScreenFormat, number>> = {
  interstitial: 5000,
  rewarded: 2000,
};

export type TimeoutHandle = ReturnType<typeof setTimeout>;

/** The adapter's `reason`s that mean the ad network answered with no ad to show. */
const NO_FILL_REASONS: ReadonlySet<string> = new Set(['no-fill', 'mediation-no-fill']);

/** The adapter's `reason` for an ad unit ID the ad network does not know. */
export const INVALID_UNIT_REASON = 'invalid-unit';

/**
 * What a load error's `reason` says about the failure. Only an answer from the ad network counts as
 * "no ad": every other error, and no reason at all, counts as the network not being reached.
 */
export function loadFailureOf(reason: string | undefined): LoadFailure {
  if (reason !== undefined && NO_FILL_REASONS.has(reason)) {
    return 'noFill';
  }
  return reason === INVALID_UNIT_REASON ? 'config' : 'unreachable';
}

export type SlotShowRequest = {
  placement: Exclude<AdPlacementParam, 'app_banner'>;
  /**
   * Rewarded only: what the first EARNED_REWARD grants and logs. `onEarned` gets `isLate` true when
   * the show had already ended without it (`onEnd(false)` ran), so nothing has confirmed it yet.
   */
  reward: {
    placement: RewardedPlacementParam;
    amount: number;
    onEarned: (isLate: boolean) => void;
  } | null;
  /** Runs exactly once per show, on the first of CLOSED, a show failure or the open timeout. */
  onEnd: (earned: boolean) => void;
};

export type FullScreenSlotDeps = {
  format: FullScreenFormat;
  ad: NativeFullScreenAd;
  logEvent: typeof logEvent;
  setTimeout: (callback: () => void, ms: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
  /** The status or the on-screen flag changed. */
  onChange: () => void;
  /** OPENED arrived, possibly after the open timeout. */
  onOpened: () => void;
  /** A show ended: load the next ad when that is allowed. */
  reload: () => void;
};

export type FullScreenSlot = {
  getStatus(): FullScreenStatus;
  /** Why the last load failed, until a load succeeds; null when none has failed since. */
  getLastLoadFailure(): LoadFailure | null;
  /** True while this slot's ad is on screen, as far as the game knows. */
  isOnScreen(): boolean;
  /** Starts a load when idle. */
  load(): void;
  /** Shows the loaded ad. The caller has checked that it is `ready`. */
  show(request: SlotShowRequest): void;
};

/** One show: its request, and how far it got. A new show replaces it as the slot's current one. */
type PendingShow = SlotShowRequest & {
  /** `onEnd` has run. */
  ended: boolean;
  /** CLOSED or a show failure arrived: the native show is over. */
  finished: boolean;
  /** OPENED arrived. */
  opened: boolean;
  onScreen: boolean;
  earned: boolean;
  timer: TimeoutHandle | null;
};

/** The `reason` of a rejection, when it carries a string one. */
function reasonOf(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'reason' in error) {
    const { reason } = error;
    return typeof reason === 'string' ? reason : undefined;
  }
  return undefined;
}

/** Runs a caller's callback without letting it throw into an ad event, a timer or a promise. */
function callSafely(callback: () => void): void {
  try {
    callback();
  } catch {
    // The caller's own failure must not break the ads flow.
  }
}

/**
 * One full-screen ad object (interstitial or rewarded), reused for every load and show. It tracks
 * the status, logs the format's `ad_shown`, `ad_failed` and `ad_reward_earned`, and ends each show
 * exactly once. Events go to the current show, except a reward that arrives before the current
 * show opened, which belongs to the show before it; the open timeout and a rejected `show()` carry
 * their own show, so a late one from an earlier show never ends a later one.
 */
class FullScreenSlotMachine implements FullScreenSlot {
  private status: FullScreenStatus = 'idle';
  private lastLoadFailure: LoadFailure | null = null;
  private current: PendingShow | null = null;
  /** The show before `current`, which a late reward may still belong to. */
  private previous: PendingShow | null = null;

  constructor(private readonly deps: FullScreenSlotDeps) {
    deps.ad.addListener((event) => {
      try {
        this.handleEvent(event);
      } catch {
        // AC-12: an ad event never throws into the package.
      }
    });
  }

  getStatus(): FullScreenStatus {
    return this.status;
  }

  getLastLoadFailure(): LoadFailure | null {
    return this.lastLoadFailure;
  }

  isOnScreen(): boolean {
    return this.current?.onScreen ?? false;
  }

  load(): void {
    if (this.status !== 'idle') {
      return;
    }
    this.setStatus('loading');
    try {
      this.deps.ad.load();
    } catch {
      this.handleLoadFailure(undefined);
    }
  }

  show(request: SlotShowRequest): void {
    const pending: PendingShow = {
      ...request,
      ended: false,
      finished: false,
      opened: false,
      onScreen: true,
      earned: false,
      timer: null,
    };
    this.previous = this.current;
    this.current = pending;
    this.setStatus('showing');
    pending.timer = this.deps.setTimeout(
      () => this.handleOpenTimeout(pending),
      FULL_SCREEN_AD_OPEN_TIMEOUT_MS[this.deps.format],
    );
    let shown: Promise<void>;
    try {
      shown = this.deps.ad.show();
    } catch (error: unknown) {
      this.handleShowFailure(pending, reasonOf(error));
      return;
    }
    shown.catch((error: unknown) => this.handleShowFailure(pending, reasonOf(error)));
  }

  private setStatus(status: FullScreenStatus): void {
    this.status = status;
    this.deps.onChange();
  }

  private handleEvent(event: FullScreenAdEvent): void {
    switch (event.type) {
      case 'loaded':
        if (this.status === 'loading' || this.status === 'idle') {
          this.lastLoadFailure = null;
          this.setStatus('ready');
        }
        return;
      case 'error':
        if (event.phase === 'load') {
          this.handleLoadFailure(event.reason);
        } else if (this.current !== null) {
          this.handleShowFailure(this.current, event.reason);
        }
        return;
      case 'opened':
        this.handleOpened();
        return;
      case 'closed':
        this.handleClosed();
        return;
      case 'earnedReward':
        this.handleEarnedReward();
    }
  }

  /**
   * Back to idle, remembering why, and `ad_failed`; the next load waits for the next AC-11 moment
   * or a retry.
   */
  private handleLoadFailure(reason: string | undefined): void {
    if (this.status === 'loading' || this.status === 'ready') {
      this.lastLoadFailure = loadFailureOf(reason);
      this.setStatus('idle');
    }
    this.deps.logEvent('ad_failed', {
      format: this.deps.format,
      stage: 'load',
      reason: adFailReasonParam(reason),
    });
  }

  private handleOpened(): void {
    const pending = this.current;
    if (pending === null || pending.finished) {
      return;
    }
    this.cancelTimer(pending);
    pending.opened = true;
    pending.onScreen = true;
    this.deps.onOpened();
    const params = { format: this.deps.format, placement: pending.placement };
    this.deps.logEvent('ad_shown', params);
    if (pending.ended) {
      // The open timeout had given up on it, so the game went on and the ad is over what came next.
      this.deps.logEvent('ad_opened_late', params);
    }
    this.setStatus('showing');
  }

  private handleClosed(): void {
    const pending = this.current;
    if (pending === null || pending.finished) {
      return;
    }
    pending.finished = true;
    this.finishShow(pending, null);
  }

  /**
   * Rewards carry no show, so one that arrives once a new show started, but before it opened,
   * belongs to the show before it: a new show can't have earned anything yet.
   */
  private rewardedShow(): PendingShow | null {
    const { current, previous } = this;
    return current !== null && !current.opened && previous !== null ? previous : current;
  }

  /** Grants the show's reward once; after its show ended, the grant is the only confirmation. */
  private handleEarnedReward(): void {
    const pending = this.rewardedShow();
    const reward = pending?.reward ?? null;
    if (pending === null || reward === null || pending.earned) {
      return;
    }
    pending.earned = true;
    const isLate = pending.ended;
    callSafely(() => reward.onEarned(isLate));
    this.deps.logEvent('ad_reward_earned', { placement: reward.placement, amount: reward.amount });
  }

  /** `show()` rejected or threw, or an ERROR with phase `show` arrived. */
  private handleShowFailure(pending: PendingShow, reason: string | undefined): void {
    if (pending !== this.current || pending.finished) {
      return;
    }
    pending.finished = true;
    this.finishShow(pending, { reason });
  }

  /** No OPENED within the timeout: the game goes on, and a late OPENED is still honoured. */
  private handleOpenTimeout(pending: PendingShow): void {
    pending.timer = null;
    if (pending !== this.current || pending.ended || pending.finished) {
      return;
    }
    this.finishShow(pending, { reason: undefined });
  }

  /**
   * Takes the ad off screen, ends the show for the caller, then reloads. `failure` is null for
   * CLOSED; a failure that ends the show logs `ad_failed`, so each show logs at most one.
   */
  private finishShow(pending: PendingShow, failure: { reason: string | undefined } | null): void {
    this.cancelTimer(pending);
    pending.onScreen = false;
    const shouldEnd = !pending.ended;
    pending.ended = true;
    if (shouldEnd && failure !== null) {
      this.deps.logEvent('ad_failed', {
        format: this.deps.format,
        stage: 'show',
        reason: adFailReasonParam(failure.reason),
      });
    }
    this.setStatus('idle');
    if (shouldEnd) {
      callSafely(() => pending.onEnd(pending.earned));
    }
    this.deps.reload();
  }

  private cancelTimer(pending: PendingShow): void {
    if (pending.timer !== null) {
      this.deps.clearTimeout(pending.timer);
      pending.timer = null;
    }
  }
}

/** Wraps a native full-screen ad and subscribes to its events. Throws only if subscribing does. */
export function createFullScreenSlot(deps: FullScreenSlotDeps): FullScreenSlot {
  return new FullScreenSlotMachine(deps);
}
