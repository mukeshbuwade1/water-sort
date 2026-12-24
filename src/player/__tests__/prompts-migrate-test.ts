import { createDefaultPlayerData } from '@/player/defaults';
import { parseStoredPlayerData } from '@/player/migrate';
import { DEFAULT_PROMPTS, MAX_PROMPT_SHOWS, MAX_PROMPT_WINS } from '@/player/prompts';
import { DEFAULT_REWARDS } from '@/player/rewards';
import { CURRENT_SCHEMA_VERSION, type PlayerData } from '@/player/types';

const NOW = 50_000;
const random = () => 0.5;

/** A clean stored schema 1 document, as a schema 1 build wrote it. */
const SCHEMA_1 = {
  schemaVersion: 1,
  displayName: 'Old Player',
  coins: 340,
  currentLevel: 40,
  bestStars: { '1': 3, '39': 2 },
  lives: 4,
  livesUpdatedAt: 1000,
  settings: { sound: true, music: false, vibration: true },
  noAds: true,
  piggyCoins: 25,
  createdAt: 100,
  updatedAt: 2000,
};

function parse(value: unknown) {
  return parseStoredPlayerData(JSON.stringify(value), NOW, random);
}

function current(prompts: unknown): Record<string, unknown> {
  return { ...SCHEMA_1, schemaVersion: 2, prompts };
}

describe('schema 2 defaults (AC-26)', () => {
  it('is schema 4, with prompts after piggyCoins and before rewards', () => {
    expect(CURRENT_SCHEMA_VERSION).toBe(4);
    const data = createDefaultPlayerData(NOW, random);
    expect(data.prompts).toEqual({
      wins: 0,
      signInShown: 0,
      signInLastLevel: 0,
      rateShown: 0,
      rateDueWin: 0,
      rateDone: false,
    });
    expect(data.prompts).not.toBe(DEFAULT_PROMPTS);
    const keys = Object.keys(data);
    expect(keys.indexOf('prompts')).toBe(keys.indexOf('piggyCoins') + 1);
    expect(keys.indexOf('rewards')).toBe(keys.indexOf('prompts') + 1);
  });

  it('has the limits and frozen defaults', () => {
    expect(MAX_PROMPT_WINS).toBe(999_999_999);
    expect(MAX_PROMPT_SHOWS).toBe(10);
    expect(Object.isFrozen(DEFAULT_PROMPTS)).toBe(true);
  });
});

describe('local migration of prompts (AC-27)', () => {
  it('repairs a schema 1 document into schema 4, keeping every other field', () => {
    const { data, status } = parse(SCHEMA_1);
    expect(status).toBe('repaired');
    expect(data).toEqual({
      ...SCHEMA_1,
      schemaVersion: 4,
      prompts: DEFAULT_PROMPTS,
      rewards: DEFAULT_REWARDS,
      freeUndosUsed: 0,
    });
  });

  it('reads a clean schema 4 document as current', () => {
    const stored: PlayerData = { ...createDefaultPlayerData(NOW, random), coins: 77 };
    const json = JSON.stringify(stored);
    expect(parseStoredPlayerData(json, NOW, random)).toEqual({ data: stored, status: 'current' });
  });

  it('reads each counter like the other counts: floored and clamped', () => {
    const { data, status } = parse(
      current({
        wins: 12.9,
        signInShown: 99,
        signInLastLevel: 20_000,
        rateShown: -3,
        rateDueWin: 2_000_000_000,
        rateDone: true,
      }),
    );
    expect(status).toBe('repaired');
    expect(data.prompts).toEqual({
      wins: 12,
      signInShown: MAX_PROMPT_SHOWS,
      signInLastLevel: 9999,
      rateShown: 0,
      rateDueWin: MAX_PROMPT_WINS,
      rateDone: true,
    });
  });

  it('uses the default for each invalid counter and a non-boolean rateDone', () => {
    const { data } = parse(
      current({ wins: '5', signInShown: null, rateShown: 2, rateDueWin: Infinity, rateDone: 1 }),
    );
    expect(data.prompts).toEqual({ ...DEFAULT_PROMPTS, rateShown: 2 });
  });

  it.each(['x', 5, null, []])('gives the defaults for a non-object prompts %p', (prompts) => {
    expect(parse(current(prompts)).data.prompts).toEqual(DEFAULT_PROMPTS);
  });

  it('drops unknown keys inside prompts and keeps canonical order', () => {
    const { data } = parse(current({ rateDone: true, wins: 3, extra: 'x' }));
    expect(Object.keys(data.prompts)).toEqual(Object.keys(DEFAULT_PROMPTS));
    expect(data.prompts).toEqual({ ...DEFAULT_PROMPTS, wins: 3, rateDone: true });
  });

  it('still reads a document from a newer schema as newer', () => {
    expect(parse({ ...SCHEMA_1, schemaVersion: 5 }).status).toBe('newer');
  });
});
