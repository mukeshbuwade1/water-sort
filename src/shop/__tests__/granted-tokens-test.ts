import { GrantedTokenSet } from '@/shop/granted-token-set';
import {
  GRANTED_TOKENS_STORAGE_KEY,
  MAX_GRANTED_TOKENS,
  parseGrantedTokens,
  readGrantedTokens,
  writeGrantedTokens,
} from '@/shop/granted-tokens';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn() },
}));

type StorageMock = { default: { getItem: jest.Mock; setItem: jest.Mock } };

function storage() {
  return jest.requireMock<StorageMock>('@react-native-async-storage/async-storage').default;
}

beforeEach(() => {
  storage().getItem.mockReset();
  storage().setItem.mockReset();
});

describe('readGrantedTokens (AC-17)', () => {
  it('reads the stored list under its key, oldest first', async () => {
    storage().getItem.mockResolvedValue(JSON.stringify({ v: 1, tokens: ['a', 'b'] }));
    await expect(readGrantedTokens()).resolves.toEqual({ tokens: ['a', 'b'], status: 'ok' });
    expect(storage().getItem).toHaveBeenCalledWith('watersort:iap-granted-tokens');
    expect(GRANTED_TOKENS_STORAGE_KEY).toBe('watersort:iap-granted-tokens');
  });

  it('is empty when nothing is stored', async () => {
    storage().getItem.mockResolvedValue(null);
    await expect(readGrantedTokens()).resolves.toEqual({ tokens: [], status: 'empty' });
  });

  it('rejects only when AsyncStorage rejects', async () => {
    storage().getItem.mockRejectedValue(new Error('disk'));
    await expect(readGrantedTokens()).rejects.toThrow('disk');
  });
});

describe('parseGrantedTokens (AC-17)', () => {
  it.each([
    ['not JSON', '{nope'],
    ['an array', '["a"]'],
    ['null', 'null'],
    ['a number', '7'],
    ['a wrong version', JSON.stringify({ v: 2, tokens: ['a'] })],
    ['no version', JSON.stringify({ tokens: ['a'] })],
    ['tokens not an array', JSON.stringify({ v: 1, tokens: 'a' })],
  ])('resets %s', (_case, json) => {
    expect(parseGrantedTokens(json)).toEqual({ tokens: [], status: 'reset' });
  });

  it('drops entries that are not non-empty strings of at most 4096 characters', () => {
    const json = JSON.stringify({
      v: 1,
      tokens: ['a', '', 7, null, { t: 'x' }, 'x'.repeat(4097), 'y'.repeat(4096), 'a', 'b'],
    });
    expect(parseGrantedTokens(json)).toEqual({
      tokens: ['a', 'y'.repeat(4096), 'b'],
      status: 'ok',
    });
  });

  it('keeps only the newest 200', () => {
    const tokens = Array.from({ length: 205 }, (_, index) => `t${index}`);
    const read = parseGrantedTokens(JSON.stringify({ v: 1, tokens }));
    expect(read.tokens).toHaveLength(MAX_GRANTED_TOKENS);
    expect(read.tokens[0]).toBe('t5');
  });
});

describe('writeGrantedTokens (AC-17)', () => {
  it('writes the whole list as version 1', async () => {
    storage().setItem.mockResolvedValue(undefined);
    await writeGrantedTokens(['a', 'b']);
    expect(storage().setItem).toHaveBeenCalledWith(
      'watersort:iap-granted-tokens',
      '{"v":1,"tokens":["a","b"]}',
    );
  });
});

describe('GrantedTokenSet', () => {
  it('records a token, dropping the oldest past the cap', async () => {
    const set = new GrantedTokenSet(Array.from({ length: 200 }, (_, index) => `t${index}`));
    const write = jest.fn(() => Promise.resolve());
    await set.record('new', write);
    expect(set.has('new')).toBe(true);
    expect(set.has('t0')).toBe(false);
    expect(set.list()).toHaveLength(200);
    expect(write).toHaveBeenCalledWith(set.list());
  });

  it('rolls back when the write rejects', async () => {
    const set = new GrantedTokenSet(['a']);
    await expect(set.record('b', () => Promise.reject(new Error('disk')))).rejects.toThrow('disk');
    expect(set.has('b')).toBe(false);
    expect(set.list()).toEqual(['a']);
  });
});
