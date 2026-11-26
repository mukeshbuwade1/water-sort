/** Lives cap; regeneration stops here. */
export const MAX_LIVES = 5;
/** Time for one life to regenerate: 20 minutes. */
export const LIFE_REGEN_MS = 1_200_000;

/** Lives as stored: the count at `livesUpdatedAt`. */
export type LivesState = { lives: number; livesUpdatedAt: number };
/** Lives as shown at a moment: the regenerated count and the time to the next life (null at full). */
export type LivesStatus = { lives: number; nextLifeInMs: number | null };

type Regeneration = { base: number; gained: number; status: LivesStatus };

/** The stored count as a whole number from 0 to MAX_LIVES. */
function baseLives(lives: number): number {
  if (Number.isNaN(lives)) {
    return 0;
  }
  return Math.min(Math.max(Math.floor(lives), 0), MAX_LIVES);
}

function regenerate(state: LivesState, now: number): Regeneration {
  const base = baseLives(state.lives);
  if (base >= MAX_LIVES) {
    return { base, gained: 0, status: { lives: MAX_LIVES, nextLifeInMs: null } };
  }
  const elapsed = Math.max(0, now - state.livesUpdatedAt);
  const gained = Math.floor(elapsed / LIFE_REGEN_MS);
  const lives = Math.min(MAX_LIVES, base + gained);
  const nextLifeInMs = lives >= MAX_LIVES ? null : LIFE_REGEN_MS - (elapsed % LIFE_REGEN_MS);
  return { base, gained, status: { lives, nextLifeInMs } };
}

/** Lives at `now`, counting every life regenerated since `livesUpdatedAt`. */
export function getLivesStatus(state: LivesState, now: number): LivesStatus {
  return regenerate(state, now).status;
}

/**
 * Writes regenerated lives back into stored form. Partial progress toward the next life is kept;
 * a full count, or a `livesUpdatedAt` in the future, restarts the clock at `now`.
 */
export function settleLives(state: LivesState, now: number): LivesState {
  const { base, gained, status } = regenerate(state, now);
  if (status.nextLifeInMs === null) {
    return { lives: MAX_LIVES, livesUpdatedAt: now };
  }
  if (state.livesUpdatedAt > now) {
    return { lives: base, livesUpdatedAt: now };
  }
  return { lives: status.lives, livesUpdatedAt: state.livesUpdatedAt + gained * LIFE_REGEN_MS };
}

/** Spends one life, or returns null when none are left. Dropping from full starts the timer. */
export function takeLife(state: LivesState, now: number): LivesState | null {
  const settled = settleLives(state, now);
  if (settled.lives <= 0) {
    return null;
  }
  return { lives: settled.lives - 1, livesUpdatedAt: settled.livesUpdatedAt };
}

/** Adds one life, or returns null when lives are already full. */
export function giveLife(state: LivesState, now: number): LivesState | null {
  const settled = settleLives(state, now);
  if (settled.lives >= MAX_LIVES) {
    return null;
  }
  const lives = settled.lives + 1;
  return { lives, livesUpdatedAt: lives === MAX_LIVES ? now : settled.livesUpdatedAt };
}
