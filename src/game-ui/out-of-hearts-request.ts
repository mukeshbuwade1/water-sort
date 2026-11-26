/**
 * A one-shot request, from a level screen the player cannot enter, for Home to open its OUT OF
 * HEARTS panel. It is an in-memory flag that carries no data.
 */
let isRequested = false;

/** Asks Home to open OUT OF HEARTS the next time it gains focus. */
export function requestOutOfHeartsPanel(): void {
  isRequested = true;
}

/** Returns whether a request was waiting, and clears it. */
export function takeOutOfHeartsRequest(): boolean {
  const wasRequested = isRequested;
  isRequested = false;
  return wasRequested;
}
