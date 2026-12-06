import {
  isLocalDateString,
  LOCAL_DATE_PATTERN,
  nextLocalDate,
  toLocalDateString,
} from '@/utils/local-date';

describe('LOCAL_DATE_PATTERN', () => {
  it('is the regex firestore.rules repeats', () => {
    expect(LOCAL_DATE_PATTERN.source).toBe(
      '^[2-9][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$',
    );
    expect(LOCAL_DATE_PATTERN.flags).toBe('');
  });
});

describe('isLocalDateString', () => {
  it.each([
    '2000-01-01',
    '2026-12-06',
    '2026-12-31',
    '2026-04-30',
    '2028-02-29',
    '2000-02-29',
    '2027-02-28',
    '9999-12-31',
  ])('accepts %p', (value) => {
    expect(isLocalDateString(value)).toBe(true);
  });

  it.each([
    ['2027-02-29', 'not a leap year'],
    ['2100-02-29', 'a century that is not a leap year'],
    ['2026-04-31', 'April has 30 days'],
    ['2026-02-30', 'February never has 30 days'],
    ['2026-13-01', 'month 13'],
    ['2026-00-10', 'month 0'],
    ['2026-12-00', 'day 0'],
    ['2026-12-32', 'day 32'],
    ['1999-12-31', 'before 2000'],
    ['1970-01-01', 'a clock reset to 1970'],
    ['26-12-06', 'a two-digit year'],
    ['2026-12-6', 'an unpadded day'],
    ['2026-1-06', 'an unpadded month'],
    [' 2026-12-06', 'a leading space'],
    ['2026-12-06 ', 'a trailing space'],
    ['2026/12/06', 'slashes'],
    ['10000-01-01', 'a five-digit year'],
    ['', 'empty'],
  ])('rejects %p (%s)', (value) => {
    expect(isLocalDateString(value)).toBe(false);
  });

  it.each([20261206, null, undefined, true, {}, ['2026-12-06']])(
    'rejects the non-string %p',
    (value) => {
      expect(isLocalDateString(value)).toBe(false);
    },
  );
});

describe('toLocalDateString', () => {
  it('gives the local calendar date, zero-padded', () => {
    expect(toLocalDateString(new Date(2026, 0, 5, 12, 0, 0).getTime())).toBe('2026-01-05');
    expect(toLocalDateString(new Date(2026, 11, 6, 9, 30, 0).getTime())).toBe('2026-12-06');
  });

  it('gives consecutive dates at 23:59:59 and 00:00:00 local', () => {
    const lastSecond = new Date(2026, 11, 31, 23, 59, 59).getTime();
    const firstSecond = new Date(2027, 0, 1, 0, 0, 0).getTime();
    expect(toLocalDateString(lastSecond)).toBe('2026-12-31');
    expect(toLocalDateString(firstSecond)).toBe('2027-01-01');
    expect(nextLocalDate(toLocalDateString(lastSecond))).toBe(toLocalDateString(firstSecond));
  });

  it('gives the leap day locally', () => {
    expect(toLocalDateString(new Date(2028, 1, 29, 23, 59, 59).getTime())).toBe('2028-02-29');
    expect(toLocalDateString(new Date(2028, 2, 1, 0, 0, 0).getTime())).toBe('2028-03-01');
  });

  it.each([NaN, Infinity, -Infinity, 1e20])('gives an empty string for %p', (epochMs) => {
    expect(toLocalDateString(epochMs)).toBe('');
  });

  it('can give a date that isLocalDateString rejects, such as 1970', () => {
    const date = toLocalDateString(new Date(1970, 0, 2, 12, 0, 0).getTime());
    expect(date).toBe('1970-01-02');
    expect(isLocalDateString(date)).toBe(false);
  });
});

describe('nextLocalDate', () => {
  it.each([
    ['2026-12-06', '2026-12-07'],
    ['2026-04-30', '2026-05-01'],
    ['2026-01-31', '2026-02-01'],
    ['2026-12-31', '2027-01-01'],
    ['2028-02-28', '2028-02-29'],
    ['2028-02-29', '2028-03-01'],
    ['2027-02-28', '2027-03-01'],
    ['2000-02-28', '2000-02-29'],
    ['2100-02-28', '2100-03-01'],
    ['2026-03-28', '2026-03-29'],
    ['2026-10-24', '2026-10-25'],
  ])('gives the day after %p: %p', (date, expected) => {
    expect(nextLocalDate(date)).toBe(expected);
  });

  it.each(['9999-12-31', '2027-02-29', '1999-12-31', '2026-12-6', ''])(
    'gives null for %p',
    (date) => {
      expect(nextLocalDate(date)).toBeNull();
    },
  );
});
