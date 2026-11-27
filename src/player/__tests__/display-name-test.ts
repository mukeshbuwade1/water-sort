import {
  cleanDisplayName,
  DISPLAY_NAME_MAX_LENGTH,
  DISPLAY_NAME_MIN_LENGTH,
  type DisplayNameError,
  generateDisplayName,
  normalizeDisplayName,
  validateDisplayName,
} from '@/player/display-name';

const TWENTY = 'abcdefghijklmnopqrst';
const SMILE = '\u{1F600}';

/** Table T1 rows that pass: input, then the cleaned name. */
const ACCEPTED: readonly [string, string][] = [
  ['Ann', 'Ann'],
  [TWENTY, TWENTY],
  [`  ${TWENTY}  `, TWENTY],
  ['A  b', 'A b'],
  ['Big\t\n  Bob', 'Big Bob'],
  ['A B C', 'A B C'],
  ['A\u00A0B\u00A0C', 'A B C'],
  ['\u202Eabc', 'abc'],
  ['a\u0007b\u009Fc', 'abc'],
  ['Bo\u00ADb', 'Bob'],
  ['\u{E0041}Bob', 'Bob'],
  ['\uD800abc', 'abc'],
  [SMILE.repeat(3), SMILE.repeat(3)],
];

/** Table T1 rows that are refused: input, then the reason. */
const REFUSED: readonly [string, DisplayNameError][] = [
  [`${TWENTY}u`, 'tooLong'],
  ['Al', 'tooShort'],
  [' ab ', 'tooShort'],
  ['a\u200Bb', 'tooShort'],
  ['', 'empty'],
  ['   ', 'empty'],
  ['\u200B\u200B\u200B', 'empty'],
  ['\u3164\u3164\u3164', 'empty'],
  ['\u2800\u2800\u2800', 'empty'],
  [SMILE.repeat(2), 'tooShort'],
  [SMILE.repeat(21), 'tooLong'],
];

describe('display name limits', () => {
  it('accepts 3 to 20 code points', () => {
    expect(DISPLAY_NAME_MIN_LENGTH).toBe(3);
    expect(DISPLAY_NAME_MAX_LENGTH).toBe(20);
  });
});

describe('validateDisplayName (Table T1)', () => {
  it.each(ACCEPTED)('accepts %j as %j', (input, name) => {
    expect(validateDisplayName(input)).toEqual({ ok: true, name });
  });

  it.each(REFUSED)('refuses %j: %s', (input, reason) => {
    expect(validateDisplayName(input)).toEqual({ ok: false, reason });
  });

  it('counts the space between words', () => {
    expect(validateDisplayName('A b')).toEqual({ ok: true, name: 'A b' });
  });

  it('keeps emoji variation selectors', () => {
    const heart = '\u2764\uFE0F';
    expect(validateDisplayName(`${heart}Bo`)).toEqual({ ok: true, name: `${heart}Bo` });
  });
});

describe('cleanDisplayName', () => {
  it('turns whitespace into single spaces and trims the ends', () => {
    expect(cleanDisplayName('  Big   Bob ')).toBe('Big Bob');
    expect(cleanDisplayName('\u3000Big\u2028Bob\u2003')).toBe('Big Bob');
  });

  it('removes invisible code points before collapsing spaces', () => {
    expect(cleanDisplayName('Big \u200B Bob')).toBe('Big Bob');
  });

  it.each([
    ['soft hyphen', '\u00AD'],
    ['combining grapheme joiner', '\u034F'],
    ['Arabic letter mark', '\u061C'],
    ['Hangul choseong filler', '\u115F'],
    ['Hangul jungseong filler', '\u1160'],
    ['Khmer inherent vowel', '\u17B4'],
    ['Mongolian variation selector', '\u180B'],
    ['Mongolian vowel separator', '\u180E'],
    ['zero-width joiner', '\u200D'],
    ['bidi embedding', '\u202A'],
    ['word joiner', '\u2060'],
    ['deprecated format character', '\u206F'],
    ['braille pattern blank', '\u2800'],
    ['Hangul filler', '\u3164'],
    ['lone low surrogate', '\uDC00'],
    ['halfwidth Hangul filler', '\uFFA0'],
    ['interlinear annotation control', '\uFFFB'],
    ['shorthand format control', '\u{1BCA0}'],
    ['musical symbol format control', '\u{1D17A}'],
    ['last variation selector supplement', '\u{E0FFF}'],
  ])('removes a %s', (_name, character) => {
    expect(cleanDisplayName(`Bo${character}b`)).toBe('Bob');
  });

  it('treats a byte-order mark as whitespace, since \\s matches it first', () => {
    expect(cleanDisplayName('\uFEFFBob\uFEFF')).toBe('Bob');
    expect(cleanDisplayName('Big\uFEFFBob')).toBe('Big Bob');
  });

  it('keeps paired surrogates', () => {
    expect(cleanDisplayName(`a${SMILE}b`)).toBe(`a${SMILE}b`);
  });
});

describe('normalizeDisplayName', () => {
  it('keeps the loader range of 1 to 20 code points', () => {
    expect(normalizeDisplayName('A')).toBe('A');
    expect(normalizeDisplayName(TWENTY)).toBe(TWENTY);
  });

  it.each([42, '', `${TWENTY}u`, null, undefined])('returns null for %j', (value) => {
    expect(normalizeDisplayName(value)).toBeNull();
  });

  it.each(ACCEPTED)('matches validateDisplayName for %j', (input, name) => {
    expect(normalizeDisplayName(input)).toBe(name);
  });
});

describe('generateDisplayName', () => {
  it.each([0, 0.9999])('makes a valid name for random() = %d', (value) => {
    const name = generateDisplayName(() => value);
    expect(validateDisplayName(name)).toEqual({ ok: true, name });
  });
});
