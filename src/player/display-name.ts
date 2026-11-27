/** Shortest name the PROFILE panel accepts, in code points. */
export const DISPLAY_NAME_MIN_LENGTH = 3;

/** Longest accepted display name, in code points. */
export const DISPLAY_NAME_MAX_LENGTH = 20;

const NAME_NUMBER_MIN = 1000;
const NAME_NUMBER_COUNT = 9000;

/**
 * Invisible code points, as inclusive ranges: controls, zero-width and bidi-override characters,
 * fillers that render as blank (Hangul, braille, Khmer), format and annotation controls, tag
 * characters, lone surrogates and the byte-order mark. They are removed because they make a name
 * look blank or render misleadingly to other players. Variation selectors U+FE00 to U+FE0F stay,
 * because emoji need them.
 */
const INVISIBLE_RANGES: readonly (readonly [number, number])[] = [
  [0x0000, 0x001f],
  [0x007f, 0x009f],
  [0x00ad, 0x00ad],
  [0x034f, 0x034f],
  [0x061c, 0x061c],
  [0x115f, 0x1160],
  [0x17b4, 0x17b5],
  [0x180b, 0x180f],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x206f],
  [0x2800, 0x2800],
  [0x3164, 0x3164],
  [0xd800, 0xdfff],
  [0xfeff, 0xfeff],
  [0xffa0, 0xffa0],
  [0xfff9, 0xfffb],
  [0x1bca0, 0x1bca3],
  [0x1d173, 0x1d17a],
  [0xe0000, 0xe0fff],
];

const WHITESPACE = /\s/g;
const SPACE_RUNS = / {2,}/g;

/** Why a display name was refused: nothing left after cleaning, too short or too long. */
export type DisplayNameError = 'empty' | 'tooShort' | 'tooLong';

/** The cleaned name when it is accepted, otherwise the reason it is not. */
export type DisplayNameCheck = { ok: true; name: string } | { ok: false; reason: DisplayNameError };

/** A name such as "Player 4821", with the number from 1000 to 9999. */
export function generateDisplayName(random: () => number): string {
  const offset = Math.min(NAME_NUMBER_COUNT - 1, Math.floor(random() * NAME_NUMBER_COUNT));
  return `Player ${NAME_NUMBER_MIN + offset}`;
}

function isInvisible(character: string): boolean {
  const codePoint = character.codePointAt(0) ?? 0;
  return INVISIBLE_RANGES.some(([first, last]) => codePoint >= first && codePoint <= last);
}

/**
 * Cleans a display name: whitespace becomes plain spaces, invisible characters (INVISIBLE_RANGES)
 * are removed, runs of spaces collapse to one and the ends are trimmed. It never truncates.
 */
export function cleanDisplayName(value: string): string {
  const visible = Array.from(value.replace(WHITESPACE, ' '))
    .filter((character) => !isInvisible(character))
    .join('');
  return visible.replace(SPACE_RUNS, ' ').trim();
}

/**
 * The PROFILE panel's rules for a new name: the cleaned name must be DISPLAY_NAME_MIN_LENGTH to
 * DISPLAY_NAME_MAX_LENGTH code points long. It never truncates, so a long name is refused rather
 * than cut short.
 */
export function validateDisplayName(value: string): DisplayNameCheck {
  const name = cleanDisplayName(value);
  const length = Array.from(name).length;
  if (length === 0) {
    return { ok: false, reason: 'empty' };
  }
  if (length < DISPLAY_NAME_MIN_LENGTH) {
    return { ok: false, reason: 'tooShort' };
  }
  if (length > DISPLAY_NAME_MAX_LENGTH) {
    return { ok: false, reason: 'tooLong' };
  }
  return { ok: true, name };
}

/**
 * Cleans a stored or incoming display name with `cleanDisplayName`. Returns null for a non-string,
 * or when the result is empty or longer than DISPLAY_NAME_MAX_LENGTH code points. It accepts names
 * from 1 code point, so the loader never regenerates an existing name; the PROFILE panel applies the
 * stricter `validateDisplayName` before saving. It never truncates.
 */
export function normalizeDisplayName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const name = cleanDisplayName(value);
  const length = Array.from(name).length;
  return length >= 1 && length <= DISPLAY_NAME_MAX_LENGTH ? name : null;
}
