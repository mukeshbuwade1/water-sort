import { createDefaultPlayerData } from '@/player/defaults';
import { CURRENT_SCHEMA_VERSION, type PlayerData } from '@/player/types';

/** Shared player documents for the cloud save tests (spec Table M). Not a test suite. */

/** The local copy: changed at 5000, after the cloud copy. */
export const L: PlayerData = {
  schemaVersion: 4,
  displayName: 'Local Name',
  coins: 100,
  currentLevel: 5,
  bestStars: { '1': 3, '2': 1, '4': 2 },
  lives: 2,
  livesUpdatedAt: 4000,
  settings: { sound: true, music: true, vibration: false },
  noAds: false,
  piggyCoins: 10,
  prompts: {
    wins: 12,
    signInShown: 1,
    signInLastLevel: 5,
    rateShown: 0,
    rateDueWin: 15,
    rateDone: false,
  },
  rewards: {
    dailyNextDay: 3,
    dailyLastClaimDate: '2026-12-05',
    winStreak: 4,
    bestWinStreak: 6,
    chestLevel: 0,
  },
  freeUndosUsed: 1,
  createdAt: 1000,
  updatedAt: 5000,
};

/** The cloud copy: changed at 4000. */
export const C: PlayerData = {
  schemaVersion: 4,
  displayName: 'Cloud Name',
  coins: 900,
  currentLevel: 8,
  bestStars: { '1': 1, '2': 3, '3': 2 },
  lives: 4,
  livesUpdatedAt: 3000,
  settings: { sound: false, music: false, vibration: true },
  noAds: true,
  piggyCoins: 50,
  prompts: {
    wins: 30,
    signInShown: 2,
    signInLastLevel: 15,
    rateShown: 1,
    rateDueWin: 28,
    rateDone: true,
  },
  rewards: {
    dailyNextDay: 6,
    dailyLastClaimDate: '2026-12-02',
    winStreak: 2,
    bestWinStreak: 9,
    chestLevel: 0,
  },
  freeUndosUsed: 3,
  createdAt: 500,
  updatedAt: 4000,
};

/** An untouched local copy (never changed since it was created), as after a fresh install. */
export const U: PlayerData = {
  ...createDefaultPlayerData(9000, () => 0),
  displayName: 'Player 1000',
  coins: 200,
  currentLevel: 1,
  bestStars: {},
  createdAt: 9000,
  updatedAt: 9000,
};

/** C's 14 fields plus the server timestamp, as `snapshot.data()` returns it. */
export const RAW: Readonly<Record<string, unknown>> = {
  ...C,
  serverUpdatedAt: { seconds: 1, nanoseconds: 0 },
};

/** A schema version newer than the app's, as a newer app version would write. */
export const NEWER_SCHEMA_VERSION = CURRENT_SCHEMA_VERSION + 1;

/** Freezes a value and everything inside it. */
export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const inner of Object.values(value)) {
      deepFreeze(inner);
    }
    Object.freeze(value);
  }
  return value;
}
