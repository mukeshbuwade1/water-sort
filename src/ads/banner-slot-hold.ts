import { useEffect } from 'react';

/**
 * Holds the banner slot closed while a level is played, so a banner that loads mid-level (a retry
 * after a failed load) never grows the slot and moves the bottles under the player's finger. An
 * open slot stays open: a hold only stops it opening. Holders are counted, so two screens can hold
 * it at once; it opens once the last one lets go.
 */

let holds = 0;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch {
      // A failing subscriber must not break the others.
    }
  }
}

/** True while anything holds the banner slot closed. */
export function isBannerSlotHeld(): boolean {
  return holds > 0;
}

/** Holds the slot closed. Returns the release, which does nothing after its first call. */
export function holdBannerSlot(): () => void {
  holds += 1;
  if (holds === 1) {
    notify();
  }
  let isReleased = false;
  return () => {
    if (isReleased) {
      return;
    }
    isReleased = true;
    holds -= 1;
    if (holds === 0) {
      notify();
    }
  };
}

/** Calls `listener` when the slot becomes held or free. Returns unsubscribe. */
export function subscribeBannerSlotHold(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Holds the banner slot closed while `isHolding` (a level is being played) and mounted. */
export function useHoldBannerSlot(isHolding: boolean): void {
  useEffect(() => (isHolding ? holdBannerSlot() : undefined), [isHolding]);
}

export type BannerSlotOpener = {
  /** The banner view's first ad arrived: open now, or once the hold ends. */
  onFirstLoad(): void;
  /** The banner view is gone (No Ads, consent, a failed load): forget a waiting open. */
  onBannerGone(): void;
  dispose(): void;
};

/**
 * When the banner slot opens: on the banner's first load, unless a level holds the slot, in which
 * case it opens once the hold ends (if the banner is still there).
 */
export function createBannerSlotOpener(open: () => void): BannerSlotOpener {
  let isWaiting = false;
  const unsubscribe = subscribeBannerSlotHold(() => {
    if (isWaiting && !isBannerSlotHeld()) {
      isWaiting = false;
      open();
    }
  });
  return {
    onFirstLoad() {
      if (isBannerSlotHeld()) {
        isWaiting = true;
      } else {
        open();
      }
    },
    onBannerGone() {
      isWaiting = false;
    },
    dispose() {
      isWaiting = false;
      unsubscribe();
    },
  };
}
