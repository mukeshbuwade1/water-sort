import { DEFAULT_PROMPTS } from '@/player/prompts';
import { DEFAULT_REWARDS } from '@/player/rewards';
import { getPlayerStats } from '@/player/stats';
import { type PlayerData } from '@/player/types';

/** Freezes an object and every object inside it. */
function deepFreeze<T extends object>(value: T): Readonly<T> {
  for (const child of Object.values(value)) {
    if (typeof child === 'object' && child !== null) {
      deepFreeze(child);
    }
  }
  return Object.freeze(value);
}

describe('getPlayerStats (Table T2)', () => {
  it('gives zeros for a new player', () => {
    expect(getPlayerStats({ currentLevel: 1, bestStars: {}, coins: 200 })).toEqual({
      currentLevel: 1,
      levelsCompleted: 0,
      totalStars: 0,
      threeStarLevels: 0,
      coins: 200,
    });
  });

  it('totals the best stars', () => {
    const bestStars = { '1': 3, '2': 1, '3': 2, '4': 3 };
    expect(getPlayerStats({ currentLevel: 5, bestStars, coins: 1250 })).toEqual({
      currentLevel: 5,
      levelsCompleted: 4,
      totalStars: 9,
      threeStarLevels: 2,
      coins: 1250,
    });
  });

  it('counts only valid star ratings', () => {
    const bestStars = { '1': 3, '2': 0, '3': 4, '4': '3', '5': null, '6': 2.5 };
    expect(getPlayerStats({ currentLevel: 7, bestStars, coins: 0 })).toEqual({
      currentLevel: 7,
      levelsCompleted: 1,
      totalStars: 3,
      threeStarLevels: 1,
      coins: 0,
    });
  });

  it('handles every level at three stars', () => {
    const bestStars: Record<string, number> = {};
    for (let level = 1; level <= 9999; level += 1) {
      bestStars[String(level)] = 3;
    }
    expect(getPlayerStats({ currentLevel: 9999, bestStars, coins: 999_999_999 })).toEqual({
      currentLevel: 9999,
      levelsCompleted: 9999,
      totalStars: 29_997,
      threeStarLevels: 9999,
      coins: 999_999_999,
    });
  });

  it('does not mutate a frozen input', () => {
    const input = deepFreeze({ currentLevel: 3, bestStars: { '1': 2, '2': 3 }, coins: 50 });
    const before = JSON.stringify(input);
    expect(() => getPlayerStats(input)).not.toThrow();
    expect(JSON.stringify(input)).toBe(before);
  });

  it('accepts a player document', () => {
    const data: PlayerData = {
      schemaVersion: 4,
      displayName: 'Player 4821',
      coins: 320,
      currentLevel: 3,
      bestStars: { '1': 3, '2': 2 },
      lives: 5,
      livesUpdatedAt: 0,
      settings: { sound: true, music: true, vibration: true },
      noAds: false,
      piggyCoins: 0,
      prompts: { ...DEFAULT_PROMPTS },
      rewards: { ...DEFAULT_REWARDS },
      freeUndosUsed: 0,
      createdAt: 0,
      updatedAt: 0,
    };
    expect(getPlayerStats(data)).toEqual({
      currentLevel: 3,
      levelsCompleted: 2,
      totalStars: 5,
      threeStarLevels: 1,
      coins: 320,
    });
  });
});
