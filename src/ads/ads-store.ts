import { type AdsState, type FullScreenStatus } from '@/ads/types';

/** Before `startAds()`: nothing loaded, no consent, no ads. */
export const INITIAL_ADS_STATE: AdsState = Object.freeze({
  sdk: 'pending',
  canRequestAds: false,
  privacyOptionsRequired: false,
  bannerUnitId: null,
  interstitial: 'unavailable',
  rewarded: 'unavailable',
  rewardedAvailability: 'loading',
  isFullScreenAdShowing: false,
});

const STATE_KEYS = Object.keys(INITIAL_ADS_STATE) as readonly (keyof AdsState)[];

/**
 * "Ads can be requested": the adapter loaded (the SDK cannot initialize without it), consent allows
 * ads and `initialize()` resolved. Every ad request and every piece of ad UI needs it.
 */
export function canRequestAdsIn(state: AdsState): boolean {
  return state.sdk === 'initialized' && state.canRequestAds;
}

/** The rewarded status the UI offers on: `unavailable` whenever ads cannot be requested. */
export function rewardedStatusIn(state: AdsState): FullScreenStatus {
  return canRequestAdsIn(state) ? state.rewarded : 'unavailable';
}

export type AdsStore = {
  getState(): AdsState;
  subscribe(listener: () => void): () => void;
  /** Publishes `next`; the snapshot object is replaced, and listeners called, only on a change. */
  set(next: AdsState): void;
};

/** An external store for `useSyncExternalStore`. Listeners never throw into the caller. */
export function createAdsStore(): AdsStore {
  let state = INITIAL_ADS_STATE;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    set(next) {
      if (STATE_KEYS.every((key) => next[key] === state[key])) {
        return;
      }
      state = Object.freeze({ ...next });
      for (const listener of [...listeners]) {
        try {
          listener();
        } catch {
          // A failing subscriber must not break the ads flow.
        }
      }
    },
  };
}
