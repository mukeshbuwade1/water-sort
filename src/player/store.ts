import { AppState, type AppStateStatus } from 'react-native';

import { reportWarning } from '@/monitoring';
import { createDefaultPlayerData } from '@/player/defaults';
import { parseStoredPlayerData } from '@/player/migrate';
import { readPlayerJson, writePlayerJson } from '@/player/storage';
import { type PlayerData } from '@/player/types';

/**
 * The player document's single in-memory home. Components read it through `useSyncExternalStore`
 * (see `@/hooks/use-player`) and change it only through `updatePlayer` (see `@/player/actions`).
 * Changes are saved to storage after a short pause, and at once when the app leaves the foreground.
 */

/** Quiet time after the last change before the document is written. */
export const PERSIST_DEBOUNCE_MS = 500;

/** A placeholder until hydration replaces it; the UI waits for hydration, so it is never shown. */
let data: PlayerData = createDefaultPlayerData(Date.now(), Math.random);
let isReady = false;
/** False until hydration, and for the whole session when the stored document must not be overwritten. */
let canPersist = false;
let hasStartedHydration = false;
/** The JSON most recently written successfully, so an unchanged document is not written again. */
let lastSavedJson: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
/** Writes run one after another on this chain. Each step handles its own errors, so it never rejects. */
let writeQueue: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

export function getPlayerSnapshot(): PlayerData {
  return data;
}

export function subscribePlayer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getIsPlayerReady(): boolean {
  return isReady;
}

/**
 * True when this session saves the player document: false before hydration, and for the whole
 * session when the stored document comes from a newer schema or could not be read.
 */
export function getCanSavePlayer(): boolean {
  return canPersist;
}

function notify(): void {
  for (const listener of [...listeners]) {
    listener();
  }
}

function hasUnsavedChanges(): boolean {
  return JSON.stringify(data) !== lastSavedJson;
}

async function writeLatest(): Promise<void> {
  if (!canPersist) {
    return;
  }
  const json = JSON.stringify(data);
  if (json === lastSavedJson) {
    return;
  }
  try {
    await writePlayerJson(json);
    lastSavedJson = json;
  } catch (error: unknown) {
    reportWarning('Could not save player data; it will be retried on the next change', error);
  }
}

/** Queues a write of the current document behind any write already running. */
function flush(): void {
  writeQueue = writeQueue.then(writeLatest);
}

function cancelTimer(): void {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
}

function scheduleSave(): void {
  if (!canPersist) {
    return;
  }
  cancelTimer();
  timer = setTimeout(() => {
    timer = null;
    flush();
  }, PERSIST_DEBOUNCE_MS);
}

/**
 * Saves the current document now: cancels the pending debounce, queues a write on the write queue
 * and resolves once that write has run. When saving is off for the session (before hydration, or a
 * newer or unreadable stored document) it resolves at once and writes nothing. It never rejects: a
 * failed write is caught and warned by `writeLatest`.
 */
export function savePlayerNow(): Promise<void> {
  if (!canPersist) {
    return Promise.resolve();
  }
  cancelTimer();
  flush();
  return writeQueue;
}

/** Leaving the foreground (iOS inactive or background, Android background, a hidden web tab) saves now. */
function handleAppStateChange(state: AppStateStatus): void {
  if (state === 'active') {
    return;
  }
  cancelTimer();
  if (hasUnsavedChanges()) {
    flush();
  }
}

function enablePersistence(): void {
  canPersist = true;
  AppState.addEventListener('change', handleAppStateChange);
}

/** Puts the stored document in memory and decides whether this session may save over it. */
function applyStoredJson(json: string | null): void {
  const { data: parsed, status } = parseStoredPlayerData(json, Date.now(), Math.random);
  data = parsed;
  if (status === 'newer') {
    reportWarning(
      'Saved player data comes from a newer version of the game; this session will not be saved',
    );
    return;
  }
  if (status === 'corrupt') {
    reportWarning('Saved player data could not be read; starting with fresh player data');
  }
  enablePersistence();
  if (status === 'current') {
    lastSavedJson = json;
  } else {
    scheduleSave();
  }
}

/** The stored JSON (null when nothing is stored), or undefined when the read fails. */
async function readStoredJson(): Promise<string | null | undefined> {
  try {
    return await readPlayerJson();
  } catch (error: unknown) {
    reportWarning('Could not read saved player data; this session will not be saved', error);
    return undefined;
  }
}

/**
 * Loads the stored document, then marks the store ready whatever happened. A failed read leaves
 * defaults in memory and saving off for the session, so a passing storage error can never wipe
 * saved progress.
 */
async function hydrate(): Promise<void> {
  try {
    const json = await readStoredJson();
    if (json === undefined) {
      data = createDefaultPlayerData(Date.now(), Math.random);
    } else {
      applyStoredJson(json);
    }
  } finally {
    isReady = true;
    notify();
  }
}

/** Loads the stored document once. Later calls do nothing. It never throws or rejects. */
export function startPlayerHydration(): void {
  if (hasStartedHydration) {
    return;
  }
  hasStartedHydration = true;
  hydrate().catch((error: unknown) => {
    reportWarning('Player data setup failed', error);
  });
}

/**
 * Replaces the document with a new player's (a new generated name, the starting coins and hearts,
 * level 1, no stars, the default settings and pop-up counters, no No Ads, `createdAt` equal to
 * `updatedAt`), notifies subscribers and queues a write at once, as `savePlayerNow` does. Returns
 * false, changing nothing, before hydration or when saving is off for the session. Sign-out and
 * account deletion use it, so this phone starts over as a fresh guest.
 */
export function resetPlayerData(): boolean {
  if (!isReady || !canPersist) {
    return false;
  }
  data = createDefaultPlayerData(Date.now(), Math.random);
  notify();
  cancelTimer();
  flush();
  return true;
}

/**
 * Commits the document `recipe` returns, stamped with `updatedAt: now`, notifies subscribers and
 * schedules a save. Returns false, changing nothing, before hydration or when the recipe returns
 * `current` itself.
 */
export function updatePlayer(recipe: (current: PlayerData, now: number) => PlayerData): boolean {
  if (!isReady) {
    return false;
  }
  const now = Date.now();
  const next = recipe(data, now);
  if (next === data) {
    return false;
  }
  data = { ...next, updatedAt: now };
  notify();
  scheduleSave();
  return true;
}
