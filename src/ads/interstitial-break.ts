import { type AdsControllerDeps, type OnContinue } from '@/ads/ads-controller-types';
import { type FullScreenSlot, type TimeoutHandle } from '@/ads/full-screen-slot';
import { type InterstitialPacing } from '@/ads/interstitial-policy';
import { type FullScreenStatus, type LoadFailure } from '@/ads/types';

/** While a break waits for an interstitial: show it, keep waiting, or stop waiting. */
export type WaitStep = 'show' | 'wait' | 'stop';

export type WaitStepInput = {
  /** Consent is being gathered or the SDK is starting: ads may be ready in a moment. */
  isStartingUp: boolean;
  /** No Ads is off and no full-screen ad is on screen. */
  canShow: boolean;
  canRequestAds: boolean;
  /** The interstitial's status; null when there is none. */
  status: FullScreenStatus | null;
  lastLoadFailure: LoadFailure | null;
};

/**
 * Show a loaded interstitial; wait while ads start or it loads (or is about to: idle with no
 * failed load); else stop. Pure.
 */
export function interstitialWaitStep({
  isStartingUp,
  canShow,
  canRequestAds,
  status,
  lastLoadFailure,
}: WaitStepInput): WaitStep {
  if (!canShow) {
    return 'stop';
  }
  if (isStartingUp) {
    return 'wait';
  }
  if (!canRequestAds || status === null) {
    return 'stop';
  }
  if (status === 'ready') {
    return 'show';
  }
  return status === 'loading' || (status === 'idle' && lastLoadFailure === null) ? 'wait' : 'stop';
}

export type WaitForAdInput = {
  /** Called on every change of the ads state. Returns unsubscribe. */
  subscribe: (listener: () => void) => () => void;
  setTimeout: (callback: () => void, ms: number) => TimeoutHandle;
  clearTimeout: (handle: TimeoutHandle) => void;
  maxWaitMs: number;
  step: () => WaitStep;
  show: () => void;
  onGiveUp: () => void;
};

/**
 * Re-checks `step` on each ads change until it says show or stop, or `maxWaitMs` passes; then runs
 * `show` or `onGiveUp`, once. Waiting ends before either runs, since showing the ad changes the
 * ads state again.
 */
export function waitForAd({
  subscribe,
  setTimeout,
  clearTimeout,
  maxWaitMs,
  step,
  show,
  onGiveUp,
}: WaitForAdInput): void {
  let isDone = false;
  const finish = (action: () => void): void => {
    isDone = true;
    unsubscribe();
    clearTimeout(timer);
    action();
  };
  const unsubscribe = subscribe(() => {
    if (isDone) {
      return;
    }
    const next = step();
    if (next === 'show') {
      finish(show);
    } else if (next === 'stop') {
      finish(onGiveUp);
    }
  });
  const timer = setTimeout(() => {
    if (!isDone) {
      finish(onGiveUp);
    }
  }, maxWaitMs);
}

/** What a break needs from the ads controller. */
export type BreakPorts = {
  pacing: InterstitialPacing;
  deps: Pick<AdsControllerDeps, 'now' | 'getSettings' | 'setTimeout' | 'clearTimeout'>;
  getSlot: () => FullScreenSlot | null;
  hasAdapter: () => boolean;
  canRequestAds: () => boolean;
  isStartingUp: () => boolean;
  /** No Ads is off and no full-screen ad is on screen. */
  canShow: () => boolean;
  /** Loads the full-screen ads that are idle, when allowed. */
  load: () => void;
  subscribe: (listener: () => void) => () => void;
};

/**
 * The breaks between levels (NEXT LEVEL, a result's Home, PLAY): each shows a due interstitial
 * that the gap allows, if loaded. With `maxWaitMs` (PLAY), one that is still loading, or ads still
 * starting, is waited for that long. Without an ad the game goes on, and the ad stays due.
 */
export class InterstitialBreaks {
  constructor(private readonly ports: BreakPorts) {}

  run(onContinue: OnContinue, maxWaitMs: number): void {
    const { ports } = this;
    const canWait = maxWaitMs > 0;
    const mayShow =
      ports.hasAdapter() &&
      ports.canShow() &&
      (ports.canRequestAds() || (canWait && ports.isStartingUp()));
    if (!mayShow || !ports.pacing.takeBreak(ports.deps.now(), ports.deps.getSettings())) {
      onContinue(false);
      return;
    }
    if (this.showIfReady(onContinue)) {
      return;
    }
    ports.load();
    if (!canWait || this.step() !== 'wait') {
      onContinue(false);
      return;
    }
    waitForAd({
      subscribe: ports.subscribe,
      setTimeout: ports.deps.setTimeout,
      clearTimeout: ports.deps.clearTimeout,
      maxWaitMs,
      step: () => this.step(),
      show: () => {
        if (!this.showIfReady(onContinue)) {
          onContinue(false);
        }
      },
      onGiveUp: () => onContinue(false),
    });
  }

  /** Shows the loaded interstitial; false when none is loaded or ads can't show. */
  private showIfReady(onContinue: OnContinue): boolean {
    const slot = this.ports.getSlot();
    if (!this.ports.canRequestAds() || slot === null || slot.getStatus() !== 'ready') {
      return false;
    }
    slot.show({ placement: 'level_complete', reward: null, onEnd: () => onContinue(true) });
    return true;
  }

  private step(): WaitStep {
    const slot = this.ports.getSlot();
    return interstitialWaitStep({
      isStartingUp: this.ports.isStartingUp(),
      canShow: this.ports.canShow(),
      canRequestAds: this.ports.canRequestAds(),
      status: slot?.getStatus() ?? null,
      lastLoadFailure: slot?.getLastLoadFailure() ?? null,
    });
  }
}
