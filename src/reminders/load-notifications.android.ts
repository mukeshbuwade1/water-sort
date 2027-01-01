import type * as ExpoNotifications from 'expo-notifications';

import { REMINDER_DAYS, type ReminderDay } from '@/reminders/reminder-times';
import {
  type NativeReminders,
  type ReminderPermission,
  type ReminderRequest,
  type ReminderTap,
} from '@/reminders/types';

type Lib = typeof ExpoNotifications;

/** The Android notification channel every reminder is posted on; players can mute it alone. */
export const REMINDER_CHANNEL_ID = 'reminders';

export const REMINDER_CHANNEL_NAME = 'Reminders';

export const REMINDER_CHANNEL_DESCRIPTION = "A reminder when you haven't played for a day";

function isReminderDay(value: unknown): value is ReminderDay {
  return REMINDER_DAYS.some((day) => day === value);
}

function toPermission(status: ExpoNotifications.NotificationPermissionsStatus): ReminderPermission {
  return { granted: status.granted, canAskAgain: status.canAskAgain };
}

function toTap(response: ExpoNotifications.NotificationResponse): ReminderTap {
  const { request, date } = response.notification;
  const day = request.content.data?.reminderDay;
  return { key: `${request.identifier}@${date}`, day: isReminderDay(day) ? day : null };
}

/**
 * Creates (or renames) the reminders channel. Android 13 shows the permission prompt only once the
 * app has a channel, and a reminder needs one to be posted on.
 */
function ensureChannel(lib: Lib): Promise<unknown> {
  return lib.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: REMINDER_CHANNEL_NAME,
    description: REMINDER_CHANNEL_DESCRIPTION,
    importance: lib.AndroidImportance.DEFAULT,
  });
}

function schedule(lib: Lib, request: ReminderRequest): Promise<string> {
  return lib.scheduleNotificationAsync({
    identifier: request.id,
    content: { title: request.title, body: request.body, data: { reminderDay: request.day } },
    // No exact-alarm permission: Android may deliver it a few minutes late to save battery.
    trigger: {
      type: lib.SchedulableTriggerInputTypes.DATE,
      date: request.at,
      channelId: REMINDER_CHANNEL_ID,
    },
  });
}

function createAdapter(lib: Lib): NativeReminders {
  return {
    getPermission: async () => toPermission(await lib.getPermissionsAsync()),
    requestPermission: async () => {
      await ensureChannel(lib);
      return toPermission(await lib.requestPermissionsAsync());
    },
    schedule: async (requests) => {
      await ensureChannel(lib);
      // One at a time, each replacing its own id, so a stop halfway leaves the rest scheduled.
      for (const request of requests) {
        await schedule(lib, request);
      }
    },
    cancel: async (ids) => {
      for (const id of ids) {
        await lib.cancelScheduledNotificationAsync(id);
      }
    },
    dismissShown: () => lib.dismissAllNotificationsAsync(),
    subscribeTaps: (listener) => {
      const onResponse = (response: ExpoNotifications.NotificationResponse) => {
        if (response.actionIdentifier === lib.DEFAULT_ACTION_IDENTIFIER) {
          listener(toTap(response));
        }
      };
      const subscription = lib.addNotificationResponseReceivedListener(onResponse);
      // The tap that opened the app can come before any listener existed.
      const opening = lib.getLastNotificationResponse();
      if (opening !== null) {
        onResponse(opening);
      }
      return () => subscription.remove();
    },
  };
}

/**
 * Android: the notifications module, loaded lazily so a load failure turns into no reminders
 * instead of a crash.
 */
export function loadNotifications(): NativeReminders | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily so a load failure is caught
    const lib = require('expo-notifications') as Lib;
    return createAdapter(lib);
  } catch (error) {
    console.warn('Could not load the notifications module; no reminders', error);
    return null;
  }
}
