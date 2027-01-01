/**
 * What each comeback reminder says. Pure, so the text is unit-tested. It is written when the game
 * opens, from the level the player has reached then. The daily reward can always be claimed by day
 * 1, since the reminder comes on a later calendar day than the last open.
 */
import { getReminderTimes, type ReminderDay } from '@/reminders/reminder-times';
import { type ReminderRequest } from '@/reminders/types';

export type ReminderContent = Readonly<{ title: string; body: string }>;

/** The reminder for `day`, naming `level`, the player's highest unlocked level. */
export function getReminderContent(day: ReminderDay, level: number): ReminderContent {
  switch (day) {
    case 1:
      return {
        title: 'Your daily reward is ready 🎁',
        body: `Collect your coins, then take on level ${level}.`,
      };
    case 3:
      return {
        title: `Level ${level} is waiting 🧪`,
        body: 'Your bottles are right where you left them.',
      };
    case 7:
      return {
        title: 'We kept your spot',
        body: `Level ${level} is still here whenever you want a calm sort.`,
      };
  }
}

/** The fixed id of each day's reminder, so scheduling it again replaces the old one. */
export function getReminderId(day: ReminderDay): string {
  return `comeback-day-${day}`;
}

/**
 * The three reminders after an open at `openedAt`: days 1, 3 and 7 at `hour`:00, each naming
 * `level`.
 */
export function buildReminderRequests(
  openedAt: number,
  hour: number,
  level: number,
): readonly ReminderRequest[] {
  return getReminderTimes(openedAt, hour).map(({ day, at }) => ({
    id: getReminderId(day),
    day,
    at,
    ...getReminderContent(day, level),
  }));
}
