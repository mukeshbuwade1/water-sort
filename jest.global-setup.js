/**
 * Runs once before Jest starts its workers, which inherit the time zone. Every test runs in New
 * York time: the same on every machine and in CI, and a zone with daylight saving, so the reminder
 * times are checked across clock changes (src/reminders/__tests__/reminder-times-test.ts).
 */
module.exports = () => {
  process.env.TZ = 'America/New_York';
};
