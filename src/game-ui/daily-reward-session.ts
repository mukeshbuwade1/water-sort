import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { reportWarning } from '@/monitoring';

/** The device-local date (YYYY-MM-DD) the DAILY REWARD panel last opened. Kept on the device only. */
export const DAILY_REWARD_SHOWN_ON_KEY = 'watersort:daily-reward-shown-on';

type ShownOnState = Readonly<{ isLoaded: boolean; shownOn: string | null }>;

let state: ShownOnState = { isLoaded: false, shownOn: null };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setState(next: ShownOnState) {
  state = next;
  for (const listener of [...listeners]) {
    listener();
  }
}

/**
 * Loads the stored date once, so the panel opens by itself only on the first launch of each day.
 * A date marked before the load finishes wins over the stored one. A failed read counts as never
 * shown.
 */
export function startDailyRewardSession(): Promise<void> {
  loading ??= AsyncStorage.getItem(DAILY_REWARD_SHOWN_ON_KEY)
    .catch((error: unknown) => {
      reportWarning('Could not read the daily reward date', error);
      return null;
    })
    .then((stored) => {
      setState({ isLoaded: true, shownOn: state.shownOn ?? stored });
      return undefined;
    });
  return loading;
}

/** The date the panel last opened, or null when it has not opened (or isn't loaded yet). */
export function getDailyRewardShownOn(): string | null {
  return state.shownOn;
}

/** Records that the panel opened on `date`, in memory at once and on the device. */
export function markDailyRewardShownOn(date: string): void {
  setState({ isLoaded: state.isLoaded, shownOn: date });
  AsyncStorage.setItem(DAILY_REWARD_SHOWN_ON_KEY, date).catch((error: unknown) =>
    reportWarning('Could not store the daily reward date', error),
  );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getState(): ShownOnState {
  return state;
}

/** The stored date and whether it has loaded; Home waits for the load before opening the panel. */
export function useDailyRewardShownOn(): ShownOnState {
  return useSyncExternalStore(subscribe, getState, getState);
}
