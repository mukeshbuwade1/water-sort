import {
  GRANTED,
  IDS,
  launch,
  mock,
  MONDAY_10,
  native,
  NOT_ASKED,
  scheduledAt,
  setUpRemindersHarness,
  settle,
  started,
} from '@/reminders/__fixtures__/reminders-harness';
import { getReminderTimes } from '@/reminders/reminder-times';

setUpRemindersHarness();

describe('parseStoredChoice', () => {
  it.each([
    [null, { wanted: true, asked: false }],
    ['not json', { wanted: true, asked: false }],
    ['[]', { wanted: true, asked: false }],
    ['{}', { wanted: true, asked: false }],
    ['{"wanted":false}', { wanted: false, asked: false }],
    ['{"wanted":true,"asked":true}', { wanted: true, asked: true }],
    ['{"wanted":"no","asked":"yes"}', { wanted: true, asked: false }],
  ])('reads %p', (raw, choice) => {
    expect(launch(null).parseStoredChoice(raw)).toEqual(choice);
  });
});

describe('startReminders', () => {
  it('does nothing on iOS, web or without the module, and never offers the ask', async () => {
    const reminders = await started(null);
    expect(reminders.getRemindersState()).toMatchObject({ isAvailable: false, isLoaded: true });
    expect(reminders.canOfferReminderPrompt(3)).toBe(false);
    expect(mock.appActive).toBeNull();
  });

  it('schedules days 1, 3 and 7 at 7 pm from this open, naming the level', async () => {
    await started(GRANTED);
    expect(native().schedule).toHaveBeenCalledTimes(1);
    expect(native().schedule.mock.calls[0]?.[0]).toEqual([
      {
        id: 'comeback-day-1',
        day: 1,
        at: new Date(2027, 0, 5, 19).getTime(),
        title: 'Your daily reward is ready 🎁',
        body: 'Collect your coins, then take on level 42.',
      },
      {
        id: 'comeback-day-3',
        day: 3,
        at: new Date(2027, 0, 7, 19).getTime(),
        title: 'Level 42 is waiting 🧪',
        body: 'Your bottles are right where you left them.',
      },
      {
        id: 'comeback-day-7',
        day: 7,
        at: new Date(2027, 0, 11, 19).getTime(),
        title: 'We kept your spot',
        body: 'Level 42 is still here whenever you want a calm sort.',
      },
    ]);
    expect(native().cancel).not.toHaveBeenCalled();
  });

  it('clears reminders already in the notification shade', async () => {
    await started(GRANTED);
    expect(native().dismissShown).toHaveBeenCalledTimes(1);
  });

  it('uses the hour from remote settings', async () => {
    mock.settings = { remindersOn: 1, reminderHour: 9 };
    await started(GRANTED);
    expect(scheduledAt()).toEqual(getReminderTimes(MONDAY_10, 9).map(({ at }) => at));
  });

  it.each([
    ['Android has not allowed notifications', NOT_ASKED, null, 1],
    ['the player turned reminders off', GRANTED, '{"wanted":false,"asked":true}', 1],
    ['remote settings turned them off', GRANTED, null, 0],
  ])('cancels them when %s', async (_when, permission, stored, remindersOn) => {
    mock.settings = { remindersOn, reminderHour: 19 };
    await started(permission, stored);
    expect(native().cancel).toHaveBeenCalledWith(IDS);
    expect(native().schedule).not.toHaveBeenCalled();
  });

  it('starts once', async () => {
    const reminders = await started(GRANTED);
    reminders.startReminders();
    await settle();
    expect(native().schedule).toHaveBeenCalledTimes(1);
    expect(native().subscribeTaps).toHaveBeenCalledTimes(1);
  });
});

describe('opening the game again', () => {
  it('schedules again from the new open and clears the shade', async () => {
    await started(GRANTED);
    const later = new Date(2027, 0, 5, 21).getTime();
    jest.spyOn(Date, 'now').mockReturnValue(later);
    mock.appActive?.(true);
    await settle();
    expect(scheduledAt()).toEqual(getReminderTimes(later).map(({ at }) => at));
    expect(native().dismissShown).toHaveBeenCalledTimes(2);
  });

  it('schedules again from the same open when the game goes to the background, with the new level', async () => {
    await started(GRANTED);
    mock.level = 50;
    jest.spyOn(Date, 'now').mockReturnValue(new Date(2027, 0, 4, 11).getTime());
    mock.appActive?.(false);
    await settle();
    expect(scheduledAt()).toEqual(getReminderTimes(MONDAY_10).map(({ at }) => at));
    const requests = native().schedule.mock.calls.at(-1)?.[0] as readonly { body: string }[];
    expect(requests[0]?.body).toBe('Collect your coins, then take on level 50.');
  });

  it('follows a permission changed in the phone settings', async () => {
    const reminders = await started(NOT_ASKED);
    native().permission = GRANTED;
    mock.appActive?.(true);
    await settle();
    expect(native().schedule).toHaveBeenCalledTimes(1);
    expect(reminders.getRemindersState().permission).toEqual(GRANTED);
  });

  it('keeps working after a failed update', async () => {
    await started(GRANTED);
    native().schedule.mockRejectedValueOnce(new Error('alarm manager'));
    mock.appActive?.(true);
    await settle();
    mock.appActive?.(true);
    await settle();
    expect(native().schedule).toHaveBeenCalledTimes(3);
  });
});

describe('tapping a reminder', () => {
  it('logs the day once per tap, even when reported twice', async () => {
    await started(GRANTED);
    native().tap?.({ key: 'comeback-day-3@1', day: 3 });
    native().tap?.({ key: 'comeback-day-3@1', day: 3 });
    native().tap?.({ key: 'comeback-day-1@2', day: 1 });
    expect(mock.logEvent.mock.calls).toEqual([
      ['reminder_opened', { day: 3 }],
      ['reminder_opened', { day: 1 }],
    ]);
  });

  it('logs nothing for another notification', async () => {
    await started(GRANTED);
    native().tap?.({ key: 'other@1', day: null });
    expect(mock.logEvent).not.toHaveBeenCalled();
  });
});
