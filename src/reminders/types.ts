import { type ReminderDay } from '@/reminders/reminder-times';

/** Whether the phone lets the game post notifications, and whether it may still ask. */
export type ReminderPermission = Readonly<{ granted: boolean; canAskAgain: boolean }>;

/** One reminder to schedule: its fixed id, which of the three it is, when and what it says. */
export type ReminderRequest = Readonly<{
  id: string;
  day: ReminderDay;
  /** Epoch milliseconds. */
  at: number;
  title: string;
  body: string;
}>;

/**
 * The player tapped a reminder. `key` tells two taps apart (the same tap can be reported twice at
 * a cold start); `day` is null for a notification that isn't one of the reminders.
 */
export type ReminderTap = Readonly<{ key: string; day: ReminderDay | null }>;

/** The notifications module, narrowed to what the reminders use. Android only. */
export type NativeReminders = Readonly<{
  getPermission: () => Promise<ReminderPermission>;
  /** Shows Android's notification permission prompt when it still can. */
  requestPermission: () => Promise<ReminderPermission>;
  /** Schedules `requests`; each replaces any scheduled reminder with the same id. */
  schedule: (requests: readonly ReminderRequest[]) => Promise<void>;
  /** Cancels the scheduled reminders with these ids. */
  cancel: (ids: readonly string[]) => Promise<void>;
  /** Clears reminders already shown in the notification shade: the player is back. */
  dismissShown: () => Promise<void>;
  /** Calls `listener` for each tap, including the one that opened the app, until unsubscribed. */
  subscribeTaps: (listener: (tap: ReminderTap) => void) => () => void;
}>;
