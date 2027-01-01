import { getReminderContent } from '@/reminders/reminder-content';
import { REMINDER_DAYS } from '@/reminders/reminder-times';

describe('getReminderContent', () => {
  it('names the daily reward on day 1', () => {
    expect(getReminderContent(1, 42)).toEqual({
      title: 'Your daily reward is ready 🎁',
      body: 'Collect your coins, then take on level 42.',
    });
  });

  it('names the level on day 3', () => {
    expect(getReminderContent(3, 42)).toEqual({
      title: 'Level 42 is waiting 🧪',
      body: 'Your bottles are right where you left them.',
    });
  });

  it('says the spot is kept on day 7', () => {
    expect(getReminderContent(7, 42)).toEqual({
      title: 'We kept your spot',
      body: 'Level 42 is still here whenever you want a calm sort.',
    });
  });

  it('gives each day its own title', () => {
    const titles = REMINDER_DAYS.map((day) => getReminderContent(day, 1).title);
    expect(new Set(titles).size).toBe(REMINDER_DAYS.length);
  });
});
