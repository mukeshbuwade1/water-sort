/** Highest level number a route or deep link may ask for. */
export const MAX_LEVEL = 9999;

/**
 * A whole number from 1 to MAX_LEVEL, written the one canonical way: digits only, no leading zero,
 * sign, decimal point, exponent or whitespace.
 */
const LEVEL_PATTERN = /^[1-9][0-9]{0,3}$/;

/**
 * Reads the `level` route segment. Returns the level number for a canonical "1" to "9999", and null
 * for anything else (missing, repeated, malformed or out of range), so the caller can redirect.
 * The pattern runs before any number conversion, so values like "1e3" or " 5" cannot slip through.
 */
export function parseLevelParam(value: string | string[] | undefined): number | null {
  if (typeof value !== 'string' || !LEVEL_PATTERN.test(value)) {
    return null;
  }
  const level = Number(value);
  return level <= MAX_LEVEL ? level : null;
}
