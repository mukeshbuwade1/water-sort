/**
 * What the reminders ask and the Settings switch say. Pure, so the text is unit-tested.
 */

export const REMINDER_PROMPT_TITLE = 'Get a reminder?';
export const REMIND_ME_LABEL = 'Remind me';
export const NOT_NOW_LABEL = 'Not now';
export const REMINDERS_SETTING_LABEL = 'Reminders';

/** A whole hour as people say it: 0 is `12 am`, 12 is `12 pm`, 19 is `7 pm`. */
export function formatReminderHour(hour: number): string {
  const suffix = hour < 12 ? 'am' : 'pm';
  const onClock = hour % 12 === 0 ? 12 : hour % 12;
  return `${onClock} ${suffix}`;
}

/** The ask's text, naming the hour the reminders fire at. */
export function reminderPromptBody(hour: number): string {
  return `If you haven't played for a day, we'll remind you at ${formatReminderHour(hour)} that your daily reward is ready. You can turn this off in Settings.`;
}
