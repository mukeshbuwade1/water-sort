import { type FullScreenSlot } from '@/ads/full-screen-slot';
import { type AdsState, type LoadFailure, type RewardedAvailability } from '@/ads/types';

export type RewardedAvailabilityInput = {
  sdk: AdsState['sdk'];
  /** Before start, or while consent is gathered or the SDK starts. */
  isStarting: boolean;
  canRequestAds: boolean;
  /** The rewarded ad object; null until the SDK started, or when the build has no rewarded unit. */
  rewarded: FullScreenSlot | null;
};

/** An idle rewarded ad's availability, by why its last load failed. */
const IDLE_AVAILABILITY: Readonly<Record<LoadFailure | 'none', RewardedAvailability>> = {
  none: 'idle',
  noFill: 'noFill',
  // A wrong ad unit is the build's fault, never the player's.
  config: 'off',
  unreachable: 'unreachable',
};

function slotAvailability(slot: FullScreenSlot | null): RewardedAvailability {
  if (slot === null) {
    return 'off';
  }
  const status = slot.getStatus();
  if (status === 'unavailable') {
    return 'off';
  }
  if (status !== 'idle') {
    return status;
  }
  return IDLE_AVAILABILITY[slot.getLastLoadFailure() ?? 'none'];
}

/**
 * `RewardedAvailability` from the controller's state: off without an adapter, loading while
 * starting, unreachable when the SDK failed to start or there is no consent, else the rewarded
 * ad's own state.
 */
export function rewardedAvailabilityOf(input: RewardedAvailabilityInput): RewardedAvailability {
  if (input.sdk === 'unavailable') {
    return 'off';
  }
  if (input.isStarting || (input.sdk === 'pending' && input.canRequestAds)) {
    return 'loading';
  }
  if (input.sdk !== 'initialized' || !input.canRequestAds) {
    return 'unreachable';
  }
  return slotAvailability(input.rewarded);
}
