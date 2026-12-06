/**
 * Mixes two `#RRGGBB` colours: `amount` 0 gives `from`, 1 gives `to`, and values in between blend
 * each channel linearly. `amount` is clamped to 0..1. The result is lower-case `#rrggbb`.
 */
export function mixHex(from: string, to: string, amount: number): string {
  const t = Math.min(1, Math.max(0, amount));
  const a = Number.parseInt(from.slice(1), 16);
  const b = Number.parseInt(to.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  const value = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return `#${value.toString(16).padStart(6, '0')}`;
}

/** `color` moved `amount` of the way to white. */
export function lightenHex(color: string, amount: number): string {
  return mixHex(color, '#ffffff', amount);
}
