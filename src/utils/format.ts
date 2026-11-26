/**
 * Pure number formatters for the game HUD. They use integer maths only (no `Intl`), so the output
 * is the same on every device locale. Negative or non-finite input counts as 0 and fractions are
 * floored, because real values will come from stored player data.
 */

const SECONDS_PER_MINUTE = 60;
/** The countdown shows at most 99:59. */
const MAX_COUNTDOWN_SECONDS = 99 * SECONDS_PER_MINUTE + 59;
const THOUSAND = 1_000;
const MILLION = 1_000_000;
/** Below this, coins show in full ("9,999"); from here they are abbreviated ("10K"). */
const ABBREVIATE_COINS_FROM = 10 * THOUSAND;

/** Floors `value` to a whole number of at least 0; NaN and infinities become 0. */
export function toWholeCount(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.min(Math.floor(value), Number.MAX_SAFE_INTEGER);
}

/** Groups digits in threes with commas: 1234567 becomes "1,234,567". */
export function groupThousands(value: number): string {
  const digits = String(toWholeCount(value));
  let grouped = '';
  for (let index = 0; index < digits.length; index += 1) {
    const remaining = digits.length - index;
    if (index > 0 && remaining % 3 === 0) {
      grouped += ',';
    }
    grouped += digits[index];
  }
  return grouped;
}

/** Short coin amount for the HUD: "9,999", then "10K" to "999K", then "1M" and up. */
export function formatCoins(value: number): string {
  const coins = toWholeCount(value);
  if (coins < ABBREVIATE_COINS_FROM) {
    return groupThousands(coins);
  }
  if (coins < MILLION) {
    return `${Math.floor(coins / THOUSAND)}K`;
  }
  return `${groupThousands(Math.floor(coins / MILLION))}M`;
}

function splitCountdown(seconds: number): { minutes: number; seconds: number } {
  const total = Math.min(toWholeCount(seconds), MAX_COUNTDOWN_SECONDS);
  return {
    minutes: Math.floor(total / SECONDS_PER_MINUTE),
    seconds: total % SECONDS_PER_MINUTE,
  };
}

/** "MM:SS", clamped to 99:59. */
export function formatCountdown(seconds: number): string {
  const parts = splitCountdown(seconds);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${pad(parts.minutes)}:${pad(parts.seconds)}`;
}

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

/**
 * A duration in words for screen readers, clamped like the countdown: 65 gives
 * "1 minute 5 seconds" and 1 gives "0 minutes 1 second".
 */
export function formatDurationWords(seconds: number): string {
  const parts = splitCountdown(seconds);
  return `${plural(parts.minutes, 'minute')} ${plural(parts.seconds, 'second')}`;
}

/**
 * Screen-reader wording for the lives counter: "Lives: 3. Full" or
 * "Lives: 2. Next life in 12 minutes 34 seconds". `nextLifeInSeconds` is null when lives are full.
 */
export function livesAccessibilityLabel(lives: number, nextLifeInSeconds: number | null): string {
  const count = toWholeCount(lives);
  if (nextLifeInSeconds === null) {
    return `Lives: ${count}. Full`;
  }
  return `Lives: ${count}. Next life in ${formatDurationWords(nextLifeInSeconds)}`;
}
