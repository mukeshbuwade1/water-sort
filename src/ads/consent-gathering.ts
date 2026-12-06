/**
 * Whether this session's ads consent is being gathered (Google's UMP form may be on screen), so
 * Home can hold its own pop-ups back until it settles. It only observes: it sends nothing and
 * changes no consent. With ads off it is never true.
 */

let activeGathers = 0;
const listeners = new Set<() => void>();

/** True from the moment `gatherSessionConsent` starts until it settles. */
export function getIsGatheringConsent(): boolean {
  return activeGathers > 0;
}

/** Calls `listener` after each change of `getIsGatheringConsent()`. Returns an unsubscribe. */
export function subscribeConsentGathering(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function notifyListeners(): void {
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch {
      // A subscriber's error must never break consent gathering or the other subscribers.
    }
  }
}

/** Marks one gather as started; listeners hear about it only when the value changes. */
export function beginConsentGathering(): void {
  activeGathers += 1;
  if (activeGathers === 1) {
    notifyListeners();
  }
}

/** Marks one gather as settled; listeners hear about it only when the value changes. */
export function endConsentGathering(): void {
  if (activeGathers === 0) {
    return;
  }
  activeGathers -= 1;
  if (activeGathers === 0) {
    notifyListeners();
  }
}
