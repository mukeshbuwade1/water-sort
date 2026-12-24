import { C, L, RAW } from '@/cloud-save/__fixtures__/player-data';
import { readCloudPlayerData, type CloudReadResult } from '@/cloud-save/validate';
import { MAX_COINS } from '@/player/coins';
import { type PlayerData } from '@/player/types';

const NOW = 10_000_000;
const ALL_FIELDS = [
  'displayName',
  'coins',
  'currentLevel',
  'bestStars',
  'lives',
  'livesUpdatedAt',
  'settings',
  'noAds',
  'piggyCoins',
  'prompts',
  'rewards',
  'freeUndosUsed',
  'createdAt',
  'updatedAt',
];

type OkResult = Extract<CloudReadResult, { status: 'ok' }>;

function read(raw: unknown): CloudReadResult {
  return readCloudPlayerData(raw, L, NOW);
}

function readOk(raw: unknown): OkResult {
  const result = read(raw);
  if (result.status !== 'ok') {
    throw new Error(`expected ok, got ${result.status}`);
  }
  return result;
}

/** RAW with one field replaced, or removed when `value` is `undefined`. */
function withField(key: string, value: unknown): Record<string, unknown> {
  const raw: Record<string, unknown> = { ...RAW };
  if (value === undefined) {
    delete raw[key];
  } else {
    raw[key] = value;
  }
  return raw;
}

describe('readCloudPlayerData: document and scalar fields', () => {
  it('V1: reads a valid cloud document and drops serverUpdatedAt', () => {
    const result = readOk(RAW);
    expect(result.data).toEqual(C);
    expect(result.ignoredFields).toEqual([]);
  });

  it.each([null, undefined, [], 'x', 42])('V2: falls back to local for %p', (raw) => {
    const result = readOk(raw);
    expect(result.data).toEqual({ ...L, schemaVersion: 4 });
    expect(result.ignoredFields).toEqual(ALL_FIELDS);
  });

  it.each([5, 4.5])('V3: reports schemaVersion %p as newer', (schemaVersion) => {
    expect(read(withField('schemaVersion', schemaVersion))).toEqual({ status: 'newer' });
  });

  it.each(['5', undefined, Infinity])('V4: reads schemaVersion %p as version 4', (version) => {
    const result = readOk(withField('schemaVersion', version));
    expect(result.data.schemaVersion).toBe(4);
    expect(result.ignoredFields).toEqual([]);
  });

  it.each([-1, 1_000_000_000, '5', null])('V5: ignores coins %p', (coins) => {
    const result = readOk(withField('coins', coins));
    expect(result.data.coins).toBe(100);
    expect(result.ignoredFields).toEqual(['coins']);
  });

  it.each([
    [12.7, 12],
    [0, 0],
    [MAX_COINS, 999_999_999],
    [999_999_999.5, 999_999_999],
  ])('V6: floors coins %p to %p', (coins, expected) => {
    const result = readOk(withField('coins', coins));
    expect(result.data.coins).toBe(expected);
    expect(result.ignoredFields).toEqual([]);
  });

  it.each([0, 10000])('V7: ignores currentLevel %p', (currentLevel) => {
    const result = readOk(withField('currentLevel', currentLevel));
    expect(result.data.currentLevel).toBe(5);
    expect(result.ignoredFields).toEqual(['currentLevel']);
  });

  it('V7: accepts currentLevel 9999', () => {
    const result = readOk(withField('currentLevel', 9999));
    expect(result.data.currentLevel).toBe(9999);
    expect(result.ignoredFields).toEqual([]);
  });

  it('V8: cleans and checks the display name', () => {
    expect(readOk(withField('displayName', '  Cloud   Name ')).data.displayName).toBe('Cloud Name');
    for (const bad of ['', 'a'.repeat(21), 42]) {
      const result = readOk(withField('displayName', bad));
      expect(result.data.displayName).toBe('Local Name');
      expect(result.ignoredFields).toEqual(['displayName']);
    }
    const emoji = readOk(withField('displayName', '😀'.repeat(20)));
    expect(emoji.data.displayName).toBe('😀'.repeat(20));
    expect(emoji.ignoredFields).toEqual([]);
  });
});

describe('readCloudPlayerData: maps, pairs and safety', () => {
  it('V9: keeps only valid bestStars entries, dropping __proto__', () => {
    const bestStars: unknown = JSON.parse(
      '{"1":3,"01":2,"2":4,"3":"3","10000":2,"5":2,"__proto__":{"polluted":true}}',
    );
    const result = readOk(withField('bestStars', bestStars));
    expect(result.data.bestStars).toEqual({ '1': 3, '5': 2 });
    expect(Object.getPrototypeOf(result.data.bestStars)).toBe(Object.prototype);
    expect(result.ignoredFields).toEqual(['bestStars']);
  });

  it.each(['x', undefined])('V10: uses the local bestStars object for %p', (bestStars) => {
    const result = readOk(withField('bestStars', bestStars));
    expect(result.data.bestStars).toBe(L.bestStars);
    expect(result.ignoredFields).toEqual(['bestStars']);
  });

  it.each([
    ['lives', 7],
    ['livesUpdatedAt', -5],
    ['livesUpdatedAt', undefined],
  ])('V11: takes both lives fields from local when %s is %p', (key, value) => {
    const result = readOk(withField(key, value));
    expect(result.data.lives).toBe(2);
    expect(result.data.livesUpdatedAt).toBe(4000);
    expect(result.ignoredFields).toEqual(['lives', 'livesUpdatedAt']);
  });

  it('V12: floors lives and clamps a future livesUpdatedAt to now', () => {
    const result = readOk({ ...RAW, lives: 2.9, livesUpdatedAt: 20_000_000 });
    expect(result.data.lives).toBe(2);
    expect(result.data.livesUpdatedAt).toBe(NOW);
    expect(result.ignoredFields).toEqual([]);
  });

  it('V13: checks each setting on its own', () => {
    const result = readOk(withField('settings', { sound: false, music: 'yes' }));
    expect(result.data.settings).toEqual({ sound: false, music: true, vibration: false });
    expect(Object.keys(result.data.settings)).toEqual(['sound', 'music', 'vibration']);
    expect(result.ignoredFields).toEqual(['settings']);
  });

  it('V14: uses the local settings when settings is not an object', () => {
    const result = readOk(withField('settings', 'on'));
    expect(result.data.settings).toEqual(L.settings);
    expect(result.ignoredFields).toEqual(['settings']);
  });

  it('V15: ignores a non-boolean noAds', () => {
    const result = readOk(withField('noAds', 'true'));
    expect(result.data.noAds).toBe(false);
    expect(result.ignoredFields).toEqual(['noAds']);
  });

  it('V16: ignores bad timestamps', () => {
    const created = readOk(withField('createdAt', -1));
    expect(created.data.createdAt).toBe(1000);
    expect(created.ignoredFields).toEqual(['createdAt']);
    const updated = readOk(withField('updatedAt', undefined));
    expect(updated.data.updatedAt).toBe(5000);
    expect(updated.ignoredFields).toEqual(['updatedAt']);
  });

  it('V17: drops unknown keys without listing them', () => {
    const result = readOk({ ...RAW, hacker: true });
    expect(result.ignoredFields).toEqual([]);
    expect(Object.keys(result.data).sort()).toEqual(Object.keys(C).sort());
    expect(result.data).not.toHaveProperty('hacker');
  });

  it('V18: never throws when every field is wrong-typed', () => {
    const raw = Object.fromEntries(Object.keys(RAW).map((key) => [key, {}]));
    const result = readOk(raw);
    expect(result.ignoredFields).toEqual(ALL_FIELDS.filter((field) => field !== 'bestStars'));
    expect(result.data.bestStars).toEqual({});
    expect(result.data.settings).toEqual(L.settings);
  });

  it('never throws for an object whose fields throw when read', () => {
    const raw = new Proxy(
      {},
      {
        get: () => {
          throw new Error('boom');
        },
      },
    );
    const result = readOk(raw);
    expect(result.data).toEqual(L);
    expect(result.ignoredFields).toEqual(ALL_FIELDS);
  });

  it('returns keys in canonical order', () => {
    const data: PlayerData = readOk({ ...RAW, coins: -1 }).data;
    expect(Object.keys(data)).toEqual(['schemaVersion', ...ALL_FIELDS]);
  });
});

describe('readCloudPlayerData: prompts (schema 2)', () => {
  it('V19: reads valid prompts as a new object in canonical order', () => {
    const result = readOk(RAW);
    expect(result.data.prompts).toEqual(C.prompts);
    expect(Object.keys(result.data.prompts)).toEqual([
      'wins',
      'signInShown',
      'signInLastLevel',
      'rateShown',
      'rateDueWin',
      'rateDone',
    ]);
  });

  it.each([
    ['wins', -1],
    ['wins', 1_000_000_000],
    ['signInShown', 11],
    ['signInLastLevel', 10_000],
    ['rateShown', '1'],
    ['rateDueWin', null],
  ])("V20: ignores %s %p and takes local's value, unclamped", (key, value) => {
    const result = readOk(withField('prompts', { ...C.prompts, [key]: value }));
    expect(result.data.prompts).toEqual({ ...C.prompts, [key]: L.prompts[key as 'wins'] });
    expect(result.ignoredFields).toEqual(['prompts']);
  });

  it('V20: floors a fractional counter, at the boundaries', () => {
    const prompts = { ...C.prompts, wins: 999_999_999.7, signInShown: 10, signInLastLevel: 9999 };
    const result = readOk(withField('prompts', prompts));
    expect(result.data.prompts.wins).toBe(999_999_999);
    expect(result.data.prompts.signInShown).toBe(10);
    expect(result.data.prompts.signInLastLevel).toBe(9999);
    expect(result.ignoredFields).toEqual([]);
  });

  it('V21: ignores a non-boolean rateDone', () => {
    const result = readOk(withField('prompts', { ...C.prompts, rateDone: 'yes' }));
    expect(result.data.prompts).toEqual({ ...C.prompts, rateDone: false });
    expect(result.ignoredFields).toEqual(['prompts']);
  });

  it.each(['x', 5, null, undefined])("V22: takes local's whole prompts for %p", (prompts) => {
    const result = readOk(withField('prompts', prompts));
    expect(result.data.prompts).toBe(L.prompts);
    expect(result.ignoredFields).toEqual(['prompts']);
  });

  it("V23: a schema 1 copy without prompts takes local's value without listing it", () => {
    const raw = withField('prompts', undefined);
    raw.schemaVersion = 1;
    const result = readOk(raw);
    expect(result.data.prompts).toBe(L.prompts);
    expect(result.data.schemaVersion).toBe(4);
    expect(result.ignoredFields).toEqual([]);
  });

  it('V23: a schema 1 copy with invalid prompts still lists them', () => {
    const raw = withField('prompts', 'x');
    raw.schemaVersion = 1;
    expect(readOk(raw).ignoredFields).toEqual(['prompts']);
  });

  it('V24: drops unknown keys inside prompts', () => {
    const result = readOk(withField('prompts', { ...C.prompts, extra: 1 }));
    expect(result.data.prompts).toEqual(C.prompts);
    expect(result.data.prompts).not.toHaveProperty('extra');
    expect(result.ignoredFields).toEqual([]);
  });
});

describe('readCloudPlayerData: free undos used (schema 4)', () => {
  it('reads a valid count', () => {
    const result = readOk(withField('freeUndosUsed', 2));
    expect(result.data.freeUndosUsed).toBe(2);
    expect(result.ignoredFields).toEqual([]);
  });

  it.each([-1, 11, '2', null, undefined])("ignores %p and takes local's value", (value) => {
    const result = readOk(withField('freeUndosUsed', value));
    expect(result.data.freeUndosUsed).toBe(L.freeUndosUsed);
    expect(result.ignoredFields).toEqual(['freeUndosUsed']);
  });

  it("a schema 3 copy without one takes local's value without listing it", () => {
    const raw = withField('freeUndosUsed', undefined);
    raw.schemaVersion = 3;
    const result = readOk(raw);
    expect(result.data.freeUndosUsed).toBe(L.freeUndosUsed);
    expect(result.ignoredFields).toEqual([]);
  });
});
