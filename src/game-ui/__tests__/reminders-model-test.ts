import { formatReminderHour, reminderPromptBody } from '@/game-ui/reminders-model';

describe('formatReminderHour', () => {
  it.each([
    [0, '12 am'],
    [1, '1 am'],
    [11, '11 am'],
    [12, '12 pm'],
    [13, '1 pm'],
    [19, '7 pm'],
    [23, '11 pm'],
  ])('says %p as %p', (hour, text) => {
    expect(formatReminderHour(hour)).toBe(text);
  });
});

describe('reminderPromptBody', () => {
  it('names the hour and where to turn it off', () => {
    expect(reminderPromptBody(19)).toBe(
      "If you haven't played for a day, we'll remind you at 7 pm that your daily reward is ready. You can turn this off in Settings.",
    );
  });
});
