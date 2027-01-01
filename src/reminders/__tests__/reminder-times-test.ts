import {
  getFirstReminderTime,
  getReminderTimes,
  MIN_AWAY_MS,
  REMINDER_DAYS,
  REMINDER_HOUR,
} from '@/reminders/reminder-times';

/** A local time on the test clock, from an ISO date-time with no offset (which reads as local). */
function local(isoDateTime: string): number {
  return new Date(isoDateTime).getTime();
}

// 4 January 2027 is a Monday.
const MONDAY = '2027-01-04';

function onMonday(time: string): number {
  return local(`${MONDAY}T${time}`);
}

/** 7 pm (or `hour`) on that day of January 2027. */
function onJanuary(day: number, hour = REMINDER_HOUR): number {
  return new Date(2027, 0, day, hour).getTime();
}

describe('the reminder rules', () => {
  it('fires at 7 pm on days 1, 3 and 7, more than 24 hours after the last open', () => {
    expect(REMINDER_HOUR).toBe(19);
    expect(REMINDER_DAYS).toEqual([1, 3, 7]);
    expect(MIN_AWAY_MS).toBe(24 * 60 * 60 * 1000);
  });
});

describe('getFirstReminderTime', () => {
  it.each([
    { when: 'just after midnight', time: '00:05', weekday: 'Tuesday', day: 5 },
    { when: 'in the morning', time: '10:00', weekday: 'Tuesday', day: 5 },
    { when: 'at 6:30 pm', time: '18:30', weekday: 'Tuesday', day: 5 },
    { when: 'at 6:59 pm', time: '18:59', weekday: 'Tuesday', day: 5 },
    {
      when: 'at 7 pm exactly (Tuesday 7 pm is not more than 24 hours away)',
      time: '19:00',
      weekday: 'Wednesday',
      day: 6,
    },
    {
      when: 'at 8 pm (Tuesday 7 pm is only 23 hours away)',
      time: '20:00',
      weekday: 'Wednesday',
      day: 6,
    },
    { when: 'at 11:59 pm', time: '23:59', weekday: 'Wednesday', day: 6 },
  ])('opened on Monday $when: $weekday 7 pm', ({ time, day }) => {
    expect(getFirstReminderTime(onMonday(time))).toBe(onJanuary(day));
  });

  it('is always more than 24 hours and at most 48 hours after the open, at 7 pm', () => {
    for (let minutes = 0; minutes < 24 * 60; minutes += 7) {
      const openedAt = onMonday('00:00') + minutes * 60 * 1000;
      const first = getFirstReminderTime(openedAt);
      expect(first - openedAt).toBeGreaterThan(MIN_AWAY_MS);
      expect(first - openedAt).toBeLessThanOrEqual(2 * MIN_AWAY_MS);
      expect(new Date(first).getHours()).toBe(19);
    }
  });

  it('crosses a month and a year end', () => {
    expect(getFirstReminderTime(local('2027-01-31T21:00'))).toBe(local('2027-02-02T19:00'));
    expect(getFirstReminderTime(local('2027-12-31T08:00'))).toBe(local('2028-01-01T19:00'));
  });

  it('takes another hour', () => {
    expect(getFirstReminderTime(onMonday('10:00'), 9)).toBe(onJanuary(6, 9));
    expect(getFirstReminderTime(onMonday('08:00'), 9)).toBe(onJanuary(5, 9));
  });
});

describe('getReminderTimes', () => {
  it('gives day 1, then 2 and 6 days after it, all at 7 pm', () => {
    expect(getReminderTimes(onMonday('10:00'))).toEqual([
      { day: 1, at: onJanuary(5) },
      { day: 3, at: onJanuary(7) },
      { day: 7, at: onJanuary(11) },
    ]);
  });

  it('counts the days from the first reminder, not from the open', () => {
    expect(getReminderTimes(onMonday('20:00'))).toEqual([
      { day: 1, at: onJanuary(6) },
      { day: 3, at: onJanuary(8) },
      { day: 7, at: onJanuary(12) },
    ]);
  });

  it('crosses a year end', () => {
    expect(getReminderTimes(local('2027-12-30T21:00')).map(({ at }) => at)).toEqual([
      local('2028-01-01T19:00'),
      local('2028-01-03T19:00'),
      local('2028-01-07T19:00'),
    ]);
  });
});

// jest.global-setup.js runs every test in New York time.
describe('across daylight saving changes (America/New_York)', () => {
  it('uses a zone with daylight saving in this run', () => {
    // Clocks go forward on 14 March 2027 and back on 7 November 2027.
    expect(new Date(local('2027-03-13T12:00')).getTimezoneOffset()).toBe(300);
    expect(new Date(local('2027-03-15T12:00')).getTimezoneOffset()).toBe(240);
  });

  it('keeps 7 pm on the clock when the clocks go forward', () => {
    const times = getReminderTimes(local('2027-03-13T10:00'));
    expect(times.map(({ at }) => at)).toEqual([
      local('2027-03-14T19:00'),
      local('2027-03-16T19:00'),
      local('2027-03-20T19:00'),
    ]);
    for (const { at } of times) {
      expect(new Date(at).getHours()).toBe(19);
    }
  });

  it('counts real hours: 24 hours after Saturday 7:30 pm is Sunday 8:30 pm once the clocks go forward', () => {
    expect(getFirstReminderTime(local('2027-03-13T19:30'))).toBe(local('2027-03-15T19:00'));
  });

  it('counts real hours: 24 hours after Saturday 7:30 pm is Sunday 6:30 pm once the clocks go back', () => {
    expect(getFirstReminderTime(local('2027-11-06T19:30'))).toBe(local('2027-11-07T19:00'));
  });
});
