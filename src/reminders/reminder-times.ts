/**
 * When the comeback reminders fire. Pure: no React Native or notifications module, so every case
 * (before and after 7 pm, month ends, daylight saving days) is unit-tested.
 */

/** Reminders are on unless remote settings turn them off (`reminders_on` 0). */
export const REMINDERS_ON = 1;

/**
 * The local hour (24-hour clock) every reminder fires at: 7 pm wherever the phone is. Remote
 * settings can move it (`reminder_hour`).
 */
export const REMINDER_HOUR = 19;

/**
 * The reminders after one open, as days counted from the first: day 1, day 3 and day 7. After day 7
 * nothing more is sent until the player opens the game again.
 */
export const REMINDER_DAYS = [1, 3, 7] as const;

export type ReminderDay = (typeof REMINDER_DAYS)[number];

/** The first reminder waits more than this long after the last open. */
export const MIN_AWAY_MS = 24 * 60 * 60 * 1000;

export type ReminderTime = Readonly<{ day: ReminderDay; at: number }>;

/** `time` moved by `days` calendar days at `hour`:00 local time, so DST changes keep the hour. */
function atLocalHour(time: number, days: number, hour: number): number {
  const date = new Date(time);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.getTime();
}

/**
 * The first `hour`:00 local time more than 24 hours after `openedAt`. Opened Monday 10:00 or 18:30:
 * Tuesday 19:00. Opened Monday 20:00: Wednesday 19:00, because Tuesday 19:00 is only 23 hours away.
 * The 24 hours are real time, so across a daylight saving change the clock can show 23 or 25.
 */
export function getFirstReminderTime(openedAt: number, hour: number = REMINDER_HOUR): number {
  const earliest = openedAt + MIN_AWAY_MS;
  const sameDay = atLocalHour(earliest, 0, hour);
  return sameDay > earliest ? sameDay : atLocalHour(earliest, 1, hour);
}

/**
 * Every reminder after an open at `openedAt`, in order: the first `hour`:00 more than 24 hours
 * later (day 1), then the same hour 2 and 6 calendar days after it (days 3 and 7).
 */
export function getReminderTimes(
  openedAt: number,
  hour: number = REMINDER_HOUR,
): readonly ReminderTime[] {
  const first = getFirstReminderTime(openedAt, hour);
  return REMINDER_DAYS.map((day) => ({ day, at: atLocalHour(first, day - 1, hour) }));
}
