import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Linking } from 'react-native';

import { logEvent } from '@/analytics/analytics';
import { getPlayerSnapshot } from '@/player/store';
import { loadNotifications } from '@/reminders/load-notifications';
import { buildReminderRequests, getReminderId } from '@/reminders/reminder-content';
import { REMINDER_DAYS } from '@/reminders/reminder-times';
import { type NativeReminders, type ReminderPermission, type ReminderTap } from '@/reminders/types';
import { getRemoteSettings } from '@/remote-settings';
import { subscribeAppActive } from '@/utils/app-active';

/**
 * The comeback reminders on this phone. Each time the game opens, the three reminders (days 1, 3
 * and 7 at 7 pm, see `reminder-times.ts`) are scheduled again from that open, so they only fire
 * after a day away. Nothing leaves the phone: no server, no push token.
 *
 * The player's choice is kept on this phone only (like the notifications themselves), not in the
 * player document.
 */

/** The player's Reminders choice and whether they were asked, as JSON, on this phone only. */
export const REMINDERS_STORAGE_KEY = 'watersort:reminders';

/** The first level whose win can bring the ask: it shows after this level or any later one. */
export const REMINDER_PROMPT_LEVEL = 3;

/** Every reminder's fixed id. */
export const REMINDER_IDS: readonly string[] = REMINDER_DAYS.map(getReminderId);

export type RemindersState = Readonly<{
  /** This build can schedule reminders: Android, with the notifications module. */
  isAvailable: boolean;
  /** The stored choice has loaded. */
  isLoaded: boolean;
  /** The Reminders switch; on until the player turns it off. */
  isWanted: boolean;
  /** The ask (after a win, or Android's prompt from Settings) has shown; it never shows again by itself. */
  wasAsked: boolean;
  /** Android's notification permission, as last read. */
  permission: ReminderPermission;
}>;

export type ReminderPromptAnswer = 'allow' | 'later';

type StoredChoice = Readonly<{ wanted: boolean; asked: boolean }>;

const NOT_READ_PERMISSION: ReminderPermission = Object.freeze({
  granted: false,
  canAskAgain: false,
});

let state: RemindersState = {
  isAvailable: false,
  isLoaded: false,
  isWanted: true,
  wasAsked: false,
  permission: NOT_READ_PERMISSION,
};
const listeners = new Set<() => void>();

let native: NativeReminders | null = null;
let hasStarted = false;
/** When the game last came to the foreground: the reminders count from here. */
let openedAt = 0;
/** Updates run one at a time, after the stored choice has loaded. */
let queue: Promise<void> = Promise.resolve();
const handledTaps = new Set<string>();

function setState(next: RemindersState): void {
  state = next;
  for (const listener of [...listeners]) {
    listener();
  }
}

function warn(message: string): (error: unknown) => void {
  return (error) => console.warn(message, error);
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The stored JSON; anything missing or unreadable counts as wanted and never asked. */
export function parseStoredChoice(raw: string | null): StoredChoice {
  if (raw !== null) {
    try {
      const value: unknown = JSON.parse(raw);
      if (isRecord(value)) {
        return { wanted: value.wanted !== false, asked: value.asked === true };
      }
    } catch {
      // Falls through to the defaults.
    }
  }
  return { wanted: true, asked: false };
}

async function loadStoredChoice(): Promise<void> {
  const raw = await AsyncStorage.getItem(REMINDERS_STORAGE_KEY).catch((error: unknown) => {
    console.warn('Could not read the reminders choice', error);
    return null;
  });
  const stored = parseStoredChoice(raw);
  setState({ ...state, isLoaded: true, isWanted: stored.wanted, wasAsked: stored.asked });
}

function saveChoice(change: Partial<Pick<RemindersState, 'isWanted' | 'wasAsked'>>): void {
  setState({ ...state, ...change });
  const stored: StoredChoice = { wanted: state.isWanted, asked: state.wasAsked };
  AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(stored)).catch(
    warn('Could not store the reminders choice'),
  );
}

/**
 * Reads the permission again, then schedules the three reminders from the last open when the
 * player wants them, Android allows them and remote settings haven't turned them off; otherwise
 * cancels them.
 */
async function update(reminders: NativeReminders): Promise<void> {
  const permission = await reminders.getPermission();
  setState({ ...state, permission });
  const settings = getRemoteSettings();
  if (state.isWanted && permission.granted && settings.remindersOn === 1) {
    const level = getPlayerSnapshot().currentLevel;
    await reminders.schedule(buildReminderRequests(openedAt, settings.reminderHour, level));
  } else {
    await reminders.cancel(REMINDER_IDS);
  }
}

/** Queues an update; the returned promise never rejects. */
function updateReminders(): Promise<void> {
  const reminders = native;
  if (reminders === null) {
    return Promise.resolve();
  }
  queue = queue.then(() => update(reminders)).catch(warn('Could not update the reminders'));
  return queue;
}

function onTap(tap: ReminderTap): void {
  if (handledTaps.has(tap.key)) {
    return;
  }
  handledTaps.add(tap.key);
  if (tap.day !== null) {
    logEvent('reminder_opened', { day: tap.day });
  }
}

/** The game came back: the reminders count from now, and the shown ones have done their job. */
function onOpen(reminders: NativeReminders): void {
  openedAt = Date.now();
  reminders.dismissShown().catch(warn('Could not clear the shown reminders'));
}

/**
 * Starts the reminders once the player document has loaded (the reminders name its level): loads
 * the stored choice, schedules from this open, and again at every return to the foreground. Going
 * to the background schedules again from the same open, so the text names the level reached. Does
 * nothing on iOS and web, or a second time.
 */
export function startReminders(): void {
  if (hasStarted) {
    return;
  }
  hasStarted = true;
  native = loadNotifications();
  const reminders = native;
  if (reminders === null) {
    setState({ ...state, isLoaded: true });
    return;
  }
  setState({ ...state, isAvailable: true });
  onOpen(reminders);
  reminders.subscribeTaps(onTap);
  subscribeAppActive((isActive) => {
    if (isActive) {
      onOpen(reminders);
    }
    void updateReminders();
  });
  queue = loadStoredChoice();
  void updateReminders();
}

export function getRemindersState(): RemindersState {
  return state;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The reminders state; Settings shows the switch only while `isAvailable`. */
export function useReminders(): RemindersState {
  return useSyncExternalStore(subscribe, getRemindersState, getRemindersState);
}

/** The switch is on: the player wants reminders and Android allows them. */
export function isRemindersOn(reminders: RemindersState): boolean {
  return reminders.isWanted && reminders.permission.granted;
}

/** Shows Android's permission prompt, counts it as the ask, logs the result and returns it. */
async function askPermission(
  reminders: NativeReminders,
  placement: 'prompt' | 'settings',
): Promise<ReminderPermission> {
  saveChoice({ wasAsked: true });
  const permission = await reminders.requestPermission().catch((error: unknown) => {
    console.warn('Could not ask for the notification permission', error);
    return state.permission;
  });
  setState({ ...state, permission });
  logEvent('reminder_permission', { result: permission.granted ? 'granted' : 'denied', placement });
  return permission;
}

/**
 * The Reminders switch in Settings. Off cancels the reminders. On schedules them, asking Android
 * first when it still can; when Android can no longer ask, it opens the game's page in the phone's
 * settings, and the reminders start once the player allows notifications there and comes back. A
 * no to Android's prompt just now doesn't open the settings. Never rejects.
 */
export async function setRemindersWanted(wanted: boolean): Promise<void> {
  const reminders = native;
  if (reminders === null) {
    return;
  }
  await queue;
  saveChoice({ isWanted: wanted });
  logEvent('setting_changed', { key: 'reminders', value: wanted ? 'on' : 'off' });
  if (wanted && !state.permission.granted) {
    if (state.permission.canAskAgain) {
      await askPermission(reminders, 'settings');
    } else {
      await Linking.openSettings().catch(warn('Could not open the phone settings'));
    }
  }
  await updateReminders();
}

/**
 * Whether the ask can follow this win: after level 3 or later, once, while the player hasn't turned
 * reminders off, Android hasn't allowed them yet and can still ask. On Android 12 and older the
 * permission is already granted, so it never shows there.
 */
export function canOfferReminderPrompt(completedLevel: number): boolean {
  return (
    state.isAvailable &&
    state.isLoaded &&
    state.isWanted &&
    !state.wasAsked &&
    !state.permission.granted &&
    state.permission.canAskAgain &&
    completedLevel >= REMINDER_PROMPT_LEVEL
  );
}

/** The ask is showing: it counts as asked at once, so it never shows twice. */
export function markReminderPromptShown(level: number): void {
  saveChoice({ wasAsked: true });
  logEvent('reminder_prompt_shown', { level });
}

/**
 * The ask closed. Remind me shows Android's prompt and, once allowed, schedules the reminders; Not
 * now changes nothing (the switch in Settings can still turn them on). Resolves once Android's
 * prompt has closed; never rejects.
 */
export async function answerReminderPrompt(answer: ReminderPromptAnswer): Promise<void> {
  logEvent('reminder_prompt_result', { result: answer });
  const reminders = native;
  if (answer === 'allow' && reminders !== null) {
    await askPermission(reminders, 'prompt');
    await updateReminders();
  }
}
