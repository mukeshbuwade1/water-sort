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
  'prompts',
  'rewards',
  'freeUndosUsed',
  'createdAt',
  'updatedAt',
];

/** A deep copy, so freezing it leaves the shared fixture alone. */
function copy(data: PlayerData): PlayerData {
  return {
    ...data,
    bestStars: { ...data.bestStars },
    settings: { ...data.settings },
    prompts: { ...data.prompts },
    rewards: { ...data.rewards },
  };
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
    expect(result.schemaVersion).toBe(4);
  });

  it('keeps the larger free undos used, whichever copy is newer, so none come back', () => {
    expect(mergePlayerData(L, C).freeUndosUsed).toBe(3);
    expect(
      mergePlayerData({ ...L, freeUndosUsed: 3 }, { ...C, freeUndosUsed: 1 }).freeUndosUsed,
    ).toBe(3);
    expect(mergePlayerData(L, C, 'accountSwitch').freeUndosUsed).toBe(3);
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

describe('mergePlayerData: prompts (M8)', () => {
  const PROMPT_KEYS = [
    'wins',
    'signInShown',
    'signInLastLevel',
    'rateShown',
    'rateDueWin',
    'rateDone',
  ];

  it('M8: takes the counters from the newer (local) copy, with the larger shown counts', () => {
    const result = mergePlayerData(L, C);
    expect(result.prompts).toEqual({
      wins: 12,
      signInShown: 2,
      signInLastLevel: 5,
      rateShown: 1,
      rateDueWin: 15,
      rateDone: true,
    });
    expect(Object.keys(result.prompts)).toEqual(PROMPT_KEYS);
  });

  it('M8: takes the counters from a newer cloud copy, with the larger shown counts', () => {
    const local = { ...L, prompts: { ...L.prompts, signInShown: 3, rateShown: 2 } };
    const cloud = { ...C, updatedAt: 6000, prompts: { ...C.prompts, rateDone: false } };
    expect(mergePlayerData(local, cloud).prompts).toEqual({
      wins: 30,
      signInShown: 3,
      signInLastLevel: 15,
      rateShown: 2,
      rateDueWin: 28,
      rateDone: false,
    });
  });

  it.each([
    [false, false, false],
    [true, false, true],
    [false, true, true],
  ])('M8: rateDone local %p and cloud %p gives %p', (localDone, cloudDone, expected) => {
    const result = mergePlayerData(
      { ...L, prompts: { ...L.prompts, rateDone: localDone } },
      { ...C, prompts: { ...C.prompts, rateDone: cloudDone } },
    );
    expect(result.prompts.rateDone).toBe(expected);
  });

  it("M8: an untouched local copy takes the account's counters (M0)", () => {
    const result = mergePlayerData(U, C);
    expect(result.prompts).toEqual(C.prompts);
    expect(result.prompts).not.toBe(C.prompts);
  });

  it('M8: never mutates either copy', () => {
    const local = deepFreeze(copy(L));
    const cloud = deepFreeze(copy(C));
    expect(() => mergePlayerData(local, cloud)).not.toThrow();
    expect(local.prompts).toEqual(L.prompts);
    expect(cloud.prompts).toEqual(C.prompts);
  });
});

describe('mergePlayerData: coins on an account switch (M9 in docs/firebase.md)', () => {
  const guest = (coins: number, updatedAt = 9_500): PlayerData => ({ ...U, coins, updatedAt });

  it("adds the guest's gain since its 200 starting coins to the account's coins", () => {
    expect(mergePlayerData(guest(350), C, 'accountSwitch').coins).toBe(C.coins + 150);
  });

  it("takes what the guest spent of its starting coins off the account's coins", () => {
    expect(mergePlayerData(guest(50), C, 'accountSwitch').coins).toBe(C.coins - 150);
  });

  it("keeps the account's coins for a fresh guest, newer or not", () => {
    expect(mergePlayerData(U, C, 'accountSwitch').coins).toBe(C.coins);
    expect(mergePlayerData(guest(200), C, 'accountSwitch').coins).toBe(C.coins);
  });

  it('never goes below 0 or above the coin cap', () => {
    expect(mergePlayerData(guest(0), { ...C, coins: 100 }, 'accountSwitch').coins).toBe(0);
    expect(mergePlayerData(guest(999_999_999), C, 'accountSwitch').coins).toBe(999_999_999);
  });

  it('the default mode is a plain sync, where the newer copy wins the coins', () => {
    expect(mergePlayerData(guest(350), C).coins).toBe(350);
  });
});

describe('mergePlayerData: the account wins on an account switch (M11 in docs/firebase.md)', () => {
  // A guest changed after the account's copy, as when DAILY REWARD was claimed right after install.
  const guest: PlayerData = {
    ...U,
    displayName: 'Player 1000',
    coins: 220,
    currentLevel: 3,
    bestStars: { '1': 3, '2': 1 },
    lives: 1,
    livesUpdatedAt: 9400,
    settings: { sound: true, music: true, vibration: false },
    noAds: false,
    piggyCoins: 0,
    updatedAt: 9500,
  };

  it("keeps the account's name, hearts, settings and piggy coins although the guest is newer", () => {
    const result = mergePlayerData(guest, C, 'accountSwitch');
    expect(result).toMatchObject(newerCopyFields({ ...C, coins: result.coins }));
    // The plain sync rule would take them from the newer guest copy instead.
    expect(mergePlayerData(guest, C)).toMatchObject(newerCopyFields(guest));
  });

  it('still keeps what the guest gained: progress is the union and its coin gain is added (M9)', () => {
    const result = mergePlayerData(guest, C, 'accountSwitch');
    expect(result.currentLevel).toBe(Math.max(guest.currentLevel, C.currentLevel));
    expect(result.bestStars).toEqual(mergePlayerData(guest, C).bestStars);
    expect(result.noAds).toBe(C.noAds);
    expect(result.coins).toBe(C.coins + 20);
    expect(result.createdAt).toBe(C.createdAt);
    expect(result.updatedAt).toBe(guest.updatedAt);
  });

  it("takes the account's pop-up counters, with the larger shown counts of both (M8)", () => {
    const shown = { ...guest, prompts: { ...guest.prompts, signInShown: 9, rateShown: 9 } };
    const { prompts } = mergePlayerData(shown, C, 'accountSwitch');
    expect(prompts).toEqual({
      ...C.prompts,
      signInShown: 9,
      rateShown: 9,
      rateDone: C.prompts.rateDone,
    });
  });

  it('gives the same result for an untouched guest', () => {
    const { coins: _a, ...touched } = mergePlayerData(guest, C, 'accountSwitch');
    const untouchedGuest = { ...guest, updatedAt: guest.createdAt };
    const { coins: _b, ...untouched } = mergePlayerData(untouchedGuest, C, 'accountSwitch');
    expect(touched).toEqual({ ...untouched, updatedAt: touched.updatedAt });
  });
});

describe('mergePlayerData: coins on an account switch, never mutating (M9)', () => {
  it('never mutates either copy', () => {
    const local = deepFreeze(copy({ ...U, coins: 350, updatedAt: 9_500 }));
    const cloud = deepFreeze(copy(C));
    expect(() => mergePlayerData(local, cloud, 'accountSwitch')).not.toThrow();
  });
});

describe('playerContentJson', () => {
  it('leaves out updatedAt only', () => {
    expect(playerContentJson({ ...L, updatedAt: 1 })).toBe(playerContentJson(L));
    expect(playerContentJson({ ...L, coins: 101 })).not.toBe(playerContentJson(L));
    expect(JSON.parse(playerContentJson(L))).toEqual({ ...L, updatedAt: undefined });
  });
});
