import { type NativeReminders } from '@/reminders/types';

/**
 * iOS and web (and Jest by default): the reminders are Android only, so nothing is scheduled.
 * Android uses `load-notifications.android.ts`.
 */
export function loadNotifications(): NativeReminders | null {
  return null;
}
