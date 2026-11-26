/**
 * The maths behind the animated coin counter: the whole number shown at a point in a count, and the
 * width to reserve for a coin value so the pill does not resize while it counts. Pure: no React,
 * React Native or Reanimated, so both are unit-tested.
 */

/**
 * Advance widths in Lilita One, in em, rounded up. Every digit counts as "0", the widest one, and
 * any character not listed counts as a digit.
 */
const DIGIT_WIDTH_EM = 0.64;
const CHARACTER_WIDTH_EM: Readonly<Record<string, number>> = {
  ',': 0.31,
  K: 0.62,
  M: 0.91,
};

/**
 * The whole number shown at `progress` (0 to 1) of a count from `from` to `to`. Before the start,
 * or for NaN, it is `from`; at or past the end it is exactly `to`. A worklet, so a Reanimated
 * reaction can call it on the UI thread.
 */
export function countUpValue(from: number, to: number, progress: number): number {
  'worklet';
  if (Number.isNaN(progress) || progress <= 0) {
    return from;
  }
  if (progress >= 1) {
    return to;
  }
  return Math.round(from + (to - from) * progress);
}

/** The width, in em, that fits a `formatCoins` string ("9,999", "10K", "1M") at its widest. */
export function coinValueWidthEm(text: string): number {
  let width = 0;
  for (const character of text) {
    width += CHARACTER_WIDTH_EM[character] ?? DIGIT_WIDTH_EM;
  }
  return width;
}
