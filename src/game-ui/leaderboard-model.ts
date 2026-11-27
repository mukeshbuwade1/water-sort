/**
 * The text of the Leaderboard tab and its letter avatars: captions, screen-reader labels and each
 * name's letter, colour and letter tone. Pure: no React or React Native, so all of it is
 * unit-tested. Ranks and levels are written with `String(n)`, never grouped, as in "LEVEL 1234".
 */
import { GameColors, LiquidColors } from '@/constants/theme';
import { type LeaderboardRow } from '@/leaderboard/types';

export const LEADERBOARD_TITLE = 'LEADERBOARD';
export const YOUR_RANK_CAPTION = 'YOUR RANK';
export const YOU_TAG_TEXT = 'YOU';
export const LEVEL_CAPTION = 'LEVEL';

/** Shown on an avatar whose name has no visible character. */
const AVATAR_FALLBACK_LETTER = '?';

/** The letter colour that reads best on an avatar: white (`light`) or ink (`dark`). */
export type AvatarLetterTone = 'light' | 'dark';

/** "Rank 3, AquaQueen, level 57"; the player's own entry adds "you": "Rank 2, you, Big Bob, level 4". */
export function rowAccessibilityLabel({ rank, name, level, isPlayer }: LeaderboardRow): string {
  const you = isPlayer ? 'you, ' : '';
  return `Rank ${String(rank)}, ${you}${name}, level ${String(level)}`;
}

/** "Your rank: 2, Big Bob, level 4" */
export function yourRankAccessibilityLabel({ rank, name, level }: LeaderboardRow): string {
  return `Your rank: ${String(rank)}, ${name}, level ${String(level)}`;
}

/** "LEVEL 57", under a podium name. */
export function podiumLevelText(level: number): string {
  return `${LEVEL_CAPTION} ${String(level)}`;
}

/**
 * The avatar's letter: the first code point of the trimmed name, upper-cased, keeping only the
 * first code point of the result (so "ß" gives "S"). A blank name gives "?".
 */
export function avatarLetter(name: string): string {
  const first = name.trim().codePointAt(0);
  if (first === undefined) {
    return AVATAR_FALLBACK_LETTER;
  }
  const upper = String.fromCodePoint(first).toUpperCase();
  return String.fromCodePoint(upper.codePointAt(0) ?? first);
}

/**
 * The avatar's `LiquidColors` index: a 31-multiplier hash over the name's code points, in unsigned
 * 32-bit integer maths, so the same name gets the same colour on every platform.
 */
export function avatarColorIndex(name: string): number {
  let hash = 0;
  for (const character of name) {
    hash = (Math.imul(hash, 31) + (character.codePointAt(0) ?? 0)) >>> 0;
  }
  return hash % LiquidColors.length;
}

/** One sRGB channel (0 to 255) in linear light, as in the WCAG 2 relative-luminance formula. */
function linearChannel(value: number): number {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/** The WCAG 2 relative luminance of a "#RRGGBB" colour. */
function relativeLuminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    linearChannel(parseInt(hex.slice(start, start + 2), 16)),
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The WCAG 2 contrast ratio of two "#RRGGBB" colours, from 1 to 21. */
function contrastRatio(first: string, second: string): number {
  const a = relativeLuminance(first);
  const b = relativeLuminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Ink (`dark`) when ink contrasts more than white with the avatar colour at `colorIndex`, otherwise
 * white (`light`). Computed from the palette, so it follows colour changes.
 */
export function avatarLetterTone(colorIndex: number): AvatarLetterTone {
  const fill = LiquidColors[colorIndex].color;
  return contrastRatio(GameColors.ink, fill) > contrastRatio(GameColors.white, fill)
    ? 'dark'
    : 'light';
}
