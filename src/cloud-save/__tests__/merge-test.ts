import { C, deepFreeze, L, U } from '@/cloud-save/__fixtures__/player-data';
import { mergePlayerData, playerContentJson } from '@/cloud-save/merge';
import { type PlayerData } from '@/player/types';

const CANONICAL_KEYS = [
  'schemaVersion',
  'displayName',
  'coins',
  'currentLevel',
  'bestStars',
  'lives',
  'livesUpdatedAt',
  'settings',
  'noAds',
  'piggyCoins',
  'createdAt',
  'updatedAt',
];

/** A deep copy, so freezing it leaves the shared fixture alone. */
function copy(data: PlayerData): PlayerData {
  return { ...data, bestStars: { ...data.bestStars }, settings: { ...data.settings } };
}

/** The fields M4 takes from the newer copy. */
function newerCopyFields(data: PlayerData) {
  return {
    coins: data.coins,
    lives: data.lives,
    livesUpdatedAt: data.livesUpdatedAt,
    settings: data.settings,
    displayName: data.displayName,
    piggyCoins: data.piggyCoins,
  };
}

describe('mergePlayerData', () => {
  it('M1: keeps the local balances when the cloud copy is older, and unions progress', () => {
    const result = mergePlayerData(L, C);
    expect(result.currentLevel).toBe(8);
    expect(result.bestStars).toEqual({ '1': 3, '2': 3, '3': 2, '4': 2 });
    expect(result.noAds).toBe(true);
    expect(result.coins).toBe(100);
    expect(result.lives).toBe(2);
    expect(result.livesUpdatedAt).toBe(4000);
    expect(result.settings).toBe(L.settings);
    expect(result.displayName).toBe('Local Name');
    expect(result.piggyCoins).toBe(10);
    expect(result.createdAt).toBe(500);
    expect(result.updatedAt).toBe(5000);
    expect(result.schemaVersion).toBe(1);
  });

  it('M2: takes the balances, lives, settings and name from a newer cloud copy', () => {
    const cloud = { ...C, updatedAt: 6000 };
    const result = mergePlayerData(L, cloud);
    expect(result.coins).toBe(900);
    expect(result.lives).toBe(4);
    expect(result.livesUpdatedAt).toBe(3000);
    expect(result.settings).toBe(cloud.settings);
    expect(result.displayName).toBe('Cloud Name');
    expect(result.piggyCoins).toBe(50);
    expect(result.currentLevel).toBe(8);
    expect(result.bestStars).toEqual({ '1': 3, '2': 3, '3': 2, '4': 2 });
    expect(result.noAds).toBe(true);
    expect(result.createdAt).toBe(500);
    expect(result.updatedAt).toBe(6000);
  });

  it('M3: gives a tie to the local copy', () => {
    const result = mergePlayerData(L, { ...C, updatedAt: 5000 });
    expect(newerCopyFields(result)).toEqual(newerCopyFields(L));
    expect(result.settings).toBe(L.settings);
  });

  it('M4: keeps the higher level', () => {
    expect(mergePlayerData(L, { ...C, currentLevel: 3 }).currentLevel).toBe(5);
  });

  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
  ])('M5: noAds local %p and cloud %p gives %p', (localNoAds, cloudNoAds, expected) => {
    const result = mergePlayerData({ ...L, noAds: localNoAds }, { ...C, noAds: cloudNoAds });
    expect(result.noAds).toBe(expected);
  });

  it('M6: keeps the earlier createdAt', () => {
    expect(mergePlayerData(L, { ...C, createdAt: 2000 }).createdAt).toBe(1000);
  });

  it('M7: returns the local bestStars object when no cloud entry is new or higher', () => {
    const result = mergePlayerData(L, { ...C, bestStars: { '1': 2, '2': 1 } });
    expect(result.bestStars).toBe(L.bestStars);
  });

  it('M8: merging a copy with itself changes nothing', () => {
    expect(mergePlayerData(L, L)).toEqual(L);
  });

  it('M9: never mutates its inputs', () => {
    const local = deepFreeze(copy(L));
    const cloud = deepFreeze({ ...copy(C), updatedAt: 6000 });
    expect(() => mergePlayerData(local, cloud)).not.toThrow();
    expect(local).toEqual(L);
    expect(cloud).toEqual({ ...C, updatedAt: 6000 });
  });

  it('M10: treats an untouched local copy as older than a changed cloud copy', () => {
    const result = mergePlayerData(U, C);
    expect(result.coins).toBe(900);
    expect(result.displayName).toBe('Cloud Name');
    expect(result.settings).toBe(C.settings);
    expect(result.lives).toBe(4);
    expect(result.livesUpdatedAt).toBe(3000);
    expect(result.currentLevel).toBe(8);
    expect(result.bestStars).toEqual(C.bestStars);
    expect(result.createdAt).toBe(500);
    expect(result.updatedAt).toBe(9000);
  });

  it('M11: keeps the local copy when both are untouched and local is later', () => {
    const cloud = { ...C, createdAt: 4000, updatedAt: 4000 };
    const result = mergePlayerData(U, cloud);
    expect(newerCopyFields(result)).toEqual(newerCopyFields(U));
  });

  it('M12: merges progress the same way in both directions', () => {
    const forward = mergePlayerData(L, C);
    const backward = mergePlayerData(C, L);
    expect(backward.currentLevel).toBe(forward.currentLevel);
    expect(backward.bestStars).toEqual(forward.bestStars);
    expect(backward.noAds).toBe(forward.noAds);
    expect(backward.createdAt).toBe(forward.createdAt);
  });

  it('M13: returns keys in canonical order', () => {
    const result = mergePlayerData(L, C);
    expect(Object.keys(result)).toEqual(CANONICAL_KEYS);
    expect(Object.keys(result.settings)).toEqual(['sound', 'music', 'vibration']);
  });
});

describe('playerContentJson', () => {
  it('leaves out updatedAt only', () => {
    expect(playerContentJson({ ...L, updatedAt: 1 })).toBe(playerContentJson(L));
    expect(playerContentJson({ ...L, coins: 101 })).not.toBe(playerContentJson(L));
    expect(JSON.parse(playerContentJson(L))).toEqual({ ...L, updatedAt: undefined });
  });
});
