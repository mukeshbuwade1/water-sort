import {
  BLOCKED,
  GRANTED,
  IDS,
  lastStored,
  launch,
  mock,
  native,
  NOT_ASKED,
  setUpRemindersHarness,
  started,
  storage,
} from '@/reminders/__fixtures__/reminders-harness';

setUpRemindersHarness();

describe('the ask after a win', () => {
  it('can follow the level-3 win or any later one while Android can still ask', async () => {
    const reminders = await started(NOT_ASKED);
    expect(reminders.canOfferReminderPrompt(2)).toBe(false);
    expect(reminders.canOfferReminderPrompt(3)).toBe(true);
    expect(reminders.canOfferReminderPrompt(40)).toBe(true);
  });

  it.each([
    ['Android already allows notifications (Android 12 and older, too)', GRANTED, null],
    ['Android can no longer ask', BLOCKED, null],
    ['it was asked on an earlier launch', NOT_ASKED, '{"wanted":true,"asked":true}'],
    ['the player turned reminders off', NOT_ASKED, '{"wanted":false,"asked":false}'],
  ])('never shows when %s', async (_when, permission, stored) => {
    const reminders = await started(permission, stored);
    expect(reminders.canOfferReminderPrompt(3)).toBe(false);
  });

  it('waits for the stored choice and the permission', () => {
    const reminders = launch(NOT_ASKED);
    reminders.startReminders();
    expect(reminders.canOfferReminderPrompt(3)).toBe(false);
  });

  it('shows once: it counts as asked, on this phone, as soon as it shows', async () => {
    const reminders = await started(NOT_ASKED);
    reminders.markReminderPromptShown(3);
    expect(reminders.canOfferReminderPrompt(4)).toBe(false);
    expect(lastStored()).toEqual({ wanted: true, asked: true });
    expect(mock.logEvent).toHaveBeenCalledWith('reminder_prompt_shown', { level: 3 });
  });

  it('Remind me asks Android, then schedules the reminders once allowed', async () => {
    const reminders = await started(NOT_ASKED);
    native().answer = GRANTED;
    await reminders.answerReminderPrompt('allow');
    expect(native().requestPermission).toHaveBeenCalledTimes(1);
    expect(native().schedule).toHaveBeenCalledTimes(1);
    expect(reminders.isRemindersOn(reminders.getRemindersState())).toBe(true);
    expect(mock.logEvent.mock.calls).toEqual([
      ['reminder_prompt_result', { result: 'allow' }],
      ['reminder_permission', { result: 'granted', placement: 'prompt' }],
    ]);
  });

  it('Remind me schedules nothing when Android says no', async () => {
    const reminders = await started(NOT_ASKED);
    native().answer = BLOCKED;
    await reminders.answerReminderPrompt('allow');
    expect(native().schedule).not.toHaveBeenCalled();
    expect(mock.logEvent).toHaveBeenCalledWith('reminder_permission', {
      result: 'denied',
      placement: 'prompt',
    });
  });

  it('Remind me resolves even when the prompt fails', async () => {
    const reminders = await started(NOT_ASKED);
    native().requestPermission.mockRejectedValueOnce(new Error('no activity'));
    await expect(reminders.answerReminderPrompt('allow')).resolves.toBeUndefined();
    expect(native().schedule).not.toHaveBeenCalled();
  });

  it('Not now asks nothing', async () => {
    const reminders = await started(NOT_ASKED);
    await reminders.answerReminderPrompt('later');
    expect(native().requestPermission).not.toHaveBeenCalled();
    expect(mock.logEvent.mock.calls).toEqual([['reminder_prompt_result', { result: 'later' }]]);
  });
});

describe('the Reminders switch', () => {
  it('is on while the player wants reminders and Android allows them', async () => {
    const reminders = await started(GRANTED);
    expect(reminders.isRemindersOn(reminders.getRemindersState())).toBe(true);
  });

  it('is off until Android allows notifications', async () => {
    const reminders = await started(NOT_ASKED);
    expect(reminders.isRemindersOn(reminders.getRemindersState())).toBe(false);
  });

  it('off cancels the reminders and is stored', async () => {
    const reminders = await started(GRANTED);
    await reminders.setRemindersWanted(false);
    expect(native().cancel).toHaveBeenCalledWith(IDS);
    expect(lastStored()).toEqual({ wanted: false, asked: false });
    expect(reminders.isRemindersOn(reminders.getRemindersState())).toBe(false);
    expect(mock.logEvent).toHaveBeenCalledWith('setting_changed', {
      key: 'reminders',
      value: 'off',
    });
  });

  it('on schedules them again without asking when Android allows them', async () => {
    const reminders = await started(GRANTED, '{"wanted":false,"asked":false}');
    await reminders.setRemindersWanted(true);
    expect(native().requestPermission).not.toHaveBeenCalled();
    expect(native().schedule).toHaveBeenCalledTimes(1);
    expect(lastStored()).toEqual({ wanted: true, asked: false });
  });

  it('on asks Android first when it still can', async () => {
    const reminders = await started(NOT_ASKED);
    native().answer = GRANTED;
    await reminders.setRemindersWanted(true);
    expect(native().requestPermission).toHaveBeenCalledTimes(1);
    expect(native().schedule).toHaveBeenCalledTimes(1);
    expect(mock.logEvent).toHaveBeenCalledWith('reminder_permission', {
      result: 'granted',
      placement: 'settings',
    });
    expect(reminders.canOfferReminderPrompt(3)).toBe(false);
  });

  it('on opens the phone settings when Android can no longer ask', async () => {
    const reminders = await started(BLOCKED);
    await reminders.setRemindersWanted(true);
    expect(native().requestPermission).not.toHaveBeenCalled();
    expect(mock.openSettings).toHaveBeenCalledTimes(1);
    expect(native().schedule).not.toHaveBeenCalled();
  });

  it('on leaves the phone settings closed right after a no to the prompt', async () => {
    const reminders = await started(NOT_ASKED);
    native().answer = BLOCKED;
    await reminders.setRemindersWanted(true);
    expect(mock.openSettings).not.toHaveBeenCalled();
    expect(native().schedule).not.toHaveBeenCalled();
    expect(reminders.isRemindersOn(reminders.getRemindersState())).toBe(false);
  });

  it('does nothing without the module', async () => {
    const reminders = await started(null);
    await reminders.setRemindersWanted(false);
    expect(storage().setItem).not.toHaveBeenCalled();
    expect(mock.logEvent).not.toHaveBeenCalled();
  });
});
