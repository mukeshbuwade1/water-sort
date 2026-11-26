/** Longest accepted display name, in code points. */
export const DISPLAY_NAME_MAX_LENGTH = 20;

const NAME_NUMBER_MIN = 1000;
const NAME_NUMBER_COUNT = 9000;

/**
 * Control, zero-width, bidi-override and byte-order-mark code points, as inclusive ranges. They are
 * removed because they are invisible or can make a name render misleadingly to other players.
 */
const INVISIBLE_RANGES: readonly (readonly [number, number])[] = [
  [0x0000, 0x001f],
  [0x007f, 0x009f],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x2069],
  [0xfeff, 0xfeff],
];

const WHITESPACE = /\s/g;
const SPACE_RUNS = / {2,}/g;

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
 * Cleans a display name: whitespace becomes plain spaces, invisible characters are removed, runs of
 * spaces collapse and the ends are trimmed. Returns null for a non-string, or when the result is
 * empty or longer than DISPLAY_NAME_MAX_LENGTH code points. It never truncates.
 */
export function normalizeDisplayName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const visible = Array.from(value.replace(WHITESPACE, ' '))
    .filter((character) => !isInvisible(character))
    .join('');
  const name = visible.replace(SPACE_RUNS, ' ').trim();
  const length = Array.from(name).length;
  return length >= 1 && length <= DISPLAY_NAME_MAX_LENGTH ? name : null;
}
