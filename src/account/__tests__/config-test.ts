import { parseWebClientId } from '@/account/config';

const VALID = '123456789012-abcdef0123456789abcdef0123456789.apps.googleusercontent.com';

describe('parseWebClientId (AC-9)', () => {
  it('accepts a well-formed web client ID', () => {
    expect(parseWebClientId(VALID)).toBe(VALID);
    expect(parseWebClientId('1-a.apps.googleusercontent.com')).toBe(
      '1-a.apps.googleusercontent.com',
    );
  });

  it('trims surrounding whitespace', () => {
    expect(parseWebClientId(`  ${VALID}\n`)).toBe(VALID);
  });

  it.each([
    undefined,
    '',
    '   ',
    'abc',
    // An iOS or Android client ID's shape is fine; a missing project number is not.
    '-abc.apps.googleusercontent.com',
    '123-ABC.apps.googleusercontent.com',
    '123-abc.apps.googleusercontent.com.evil.com',
    'https://123-abc.apps.googleusercontent.com',
    '123-abc_def.apps.googleusercontent.com',
    `${'1'.repeat(21)}-abc.apps.googleusercontent.com`,
    `123-${'a'.repeat(65)}.apps.googleusercontent.com`,
    '123-abc.apps.googleusercontent.com 456',
    '123-abc.apps.googleusercontentXcom',
  ])('rejects %p', (raw) => {
    expect(parseWebClientId(raw)).toBeNull();
  });
});
