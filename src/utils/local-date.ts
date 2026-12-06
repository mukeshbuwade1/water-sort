/**
 * Calendar dates as `YYYY-MM-DD` strings, for the daily reward. Pure: no React, React Native or
 * storage access. A "local date" is the device's calendar date in its own timezone.
 */

/**
 * A `YYYY-MM-DD` date from 2000-01-01 to 9999-12-31, zero-padded. It does not check the day against
 * the month: `isLocalDateString` does. `firestore.rules` repeats this regex, and the rules tests
 * check that it matches, so drift fails them.
 */
export const LOCAL_DATE_PATTERN = /^[2-9][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;

type DateParts = { year: number; month: number; day: number };

/** The parts of a string that matches `LOCAL_DATE_PATTERN`, with a 1-based month. */
function readDateParts(date: string): DateParts {
  return {
    year: Number(date.slice(0, 4)),
    month: Number(date.slice(5, 7)),
    day: Number(date.slice(8, 10)),
  };
}

/** Days in a month (1-based) of a Gregorian year. */
function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this one.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

function formatDate({ year, month, day }: DateParts): string {
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/**
 * True only for a string that matches `LOCAL_DATE_PATTERN` and is a real Gregorian date:
 * `2028-02-29` is one, while `2027-02-29`, `2026-04-31` and `1999-12-31` are not.
 */
export function isLocalDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !LOCAL_DATE_PATTERN.test(value)) {
    return false;
  }
  const { year, month, day } = readDateParts(value);
  return day <= daysInMonth(year, month);
}

/**
 * The device-local calendar date of an instant, as `YYYY-MM-DD`; `''` for a time that is not a
 * date. The result can still fail `isLocalDateString` (a clock reset to 1970, for example), and
 * callers treat that as an invalid date.
 */
export function toLocalDateString(epochMs: number): string {
  if (!Number.isFinite(epochMs)) {
    return '';
  }
  const date = new Date(epochMs);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return formatDate({ year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() });
}

/**
 * The calendar date after `date`, rolling over months, years and leap days. It uses UTC arithmetic,
 * so daylight-saving changes never matter. Null for an invalid `date`, and after 9999-12-31.
 */
export function nextLocalDate(date: string): string | null {
  if (!isLocalDateString(date)) {
    return null;
  }
  const { year, month, day } = readDateParts(date);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  const result = formatDate({
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
  });
  return LOCAL_DATE_PATTERN.test(result) ? result : null;
}
