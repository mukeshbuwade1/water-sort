import { C, deepFreeze, L, U } from '@/cloud-save/__fixtures__/player-data';
import { mergePlayerData, type MergeMode } from '@/cloud-save/merge';
import { hasCompletedLevel } from '@/player/progress';
import { type PlayerRewards } from '@/player/rewards';
import { type PlayerData } from '@/player/types';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { getLevelChest } from '@/rewards/level-chest';

/** AC-5 and AC-6: merging `rewards` (rule M10) and proving no level chest pays twice. */

function withRewards(data: PlayerData, rewards: Partial<PlayerRewards>): PlayerData {
  return { ...data, rewards: { ...data.rewards, ...rewards } };
}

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

describe('mergePlayerData: rewards (M10)', () => {
  it('takes the daily pair and winStreak from the newer (local) copy', () => {
    const result = mergePlayerData(L, C);
    expect(result.rewards).toEqual({
      dailyNextDay: L.rewards.dailyNextDay,
      dailyLastClaimDate: L.rewards.dailyLastClaimDate,
      winStreak: L.rewards.winStreak,
      bestWinStreak: Math.max(L.rewards.bestWinStreak, C.rewards.bestWinStreak),
      chestLevel: 0,
    });
  });

  it('takes the daily pair and winStreak from a newer cloud copy', () => {
    const cloud = { ...C, updatedAt: 6000 };
    expect(mergePlayerData(L, cloud).rewards).toEqual({
      dailyNextDay: C.rewards.dailyNextDay,
      dailyLastClaimDate: C.rewards.dailyLastClaimDate,
      winStreak: C.rewards.winStreak,
      bestWinStreak: 9,
      chestLevel: 0,
    });
  });

  it('takes the daily pair as one, even when the newer copy never claimed', () => {
    const local = withRewards(L, { dailyNextDay: 0, dailyLastClaimDate: null });
    const result = mergePlayerData(local, withRewards(C, { dailyNextDay: 5 }));
    expect(result.rewards.dailyNextDay).toBe(0);
    expect(result.rewards.dailyLastClaimDate).toBeNull();
  });

  it('keeps the best streak of either copy, and never below the merged winStreak', () => {
    const local = withRewards(L, { winStreak: 2, bestWinStreak: 3 });
    expect(mergePlayerData(local, withRewards(C, { bestWinStreak: 40 })).rewards).toMatchObject({
      winStreak: 2,
      bestWinStreak: 40,
    });
    // Inputs always have bestWinStreak >= winStreak; the merge holds that even if one did not.
    const odd = withRewards(L, { winStreak: 12, bestWinStreak: 5 });
    expect(mergePlayerData(odd, C).rewards).toMatchObject({ winStreak: 12, bestWinStreak: 12 });
  });

  it('keeps the larger chestLevel, whichever copy is newer', () => {
    const local = withRewards(L, { chestLevel: 20 });
    const cloud = withRewards(C, { chestLevel: 50 });
    expect(mergePlayerData(local, cloud).rewards.chestLevel).toBe(50);
    expect(mergePlayerData(local, { ...cloud, updatedAt: 6000 }).rewards.chestLevel).toBe(50);
    expect(mergePlayerData(cloud, local).rewards.chestLevel).toBe(50);
  });

  it("an untouched local copy takes the account's daily pair and streak (M0)", () => {
    const result = mergePlayerData(U, C);
    expect(result.rewards).toEqual(C.rewards);
    expect(result.rewards).not.toBe(C.rewards);
  });

  it("takes the account's daily pair and streak on an account switch, although the guest is newer (M11)", () => {
    // The guest claimed Day 1 right after install and won 4 levels; the account was on Day 6.
    const guest = withRewards(
      { ...U, coins: 350, updatedAt: 9_500 },
      {
        dailyNextDay: 1,
        dailyLastClaimDate: '2026-12-07',
        winStreak: 4,
        bestWinStreak: 4,
        chestLevel: 0,
      },
    );
    const account = withRewards(C, { winStreak: 12, bestWinStreak: 12, chestLevel: 30 });
    expect(mergePlayerData(guest, account, 'accountSwitch').rewards).toEqual({
      dailyNextDay: account.rewards.dailyNextDay,
      dailyLastClaimDate: account.rewards.dailyLastClaimDate,
      winStreak: 12,
      bestWinStreak: 12,
      chestLevel: 30,
    });
    // A plain sync of the same copies follows M0: the newer guest copy's pair and streak.
    expect(mergePlayerData(guest, account, 'sync').rewards).toMatchObject({
      dailyNextDay: 1,
      winStreak: 4,
    });
  });

  it("keeps the guest's larger best streak and chest level on an account switch", () => {
    const guest = withRewards(
      { ...U, updatedAt: 9_500 },
      { winStreak: 15, bestWinStreak: 15, chestLevel: 40 },
    );
    const account = withRewards(C, { winStreak: 2, bestWinStreak: 9, chestLevel: 10 });
    expect(mergePlayerData(guest, account, 'accountSwitch').rewards).toMatchObject({
      winStreak: 2,
      bestWinStreak: 15,
      chestLevel: 40,
    });
  });

  it('returns a new object in canonical order and never mutates either copy', () => {
    const local = deepFreeze(copy(L));
    const cloud = deepFreeze(copy(C));
    const result = mergePlayerData(local, cloud);
    expect(result.rewards).not.toBe(local.rewards);
    expect(Object.keys(result.rewards)).toEqual([
      'dailyNextDay',
      'dailyLastClaimDate',
      'winStreak',
      'bestWinStreak',
      'chestLevel',
    ]);
    expect(local.rewards).toEqual(L.rewards);
    expect(cloud.rewards).toEqual(C.rewards);
  });
});

/** Levels 1 to `last`, each with 2 stars. */
function completedLevels(last: number): Record<string, 2> {
  return Object.fromEntries(Array.from({ length: last }, (_, index) => [String(index + 1), 2]));
}

/** A copy that completed level 10 and was paid its chest. */
function paidCopy(
  base: PlayerData,
  times: Pick<PlayerData, 'createdAt' | 'updatedAt'>,
): PlayerData {
  return {
    ...withRewards(base, { chestLevel: 10 }),
    currentLevel: 11,
    bestStars: completedLevels(10),
    ...times,
  };
}

/** A copy that never completed level 10, so it has paid no chest. */
function unpaidCopy(
  base: PlayerData,
  times: Pick<PlayerData, 'createdAt' | 'updatedAt'>,
): PlayerData {
  return {
    ...withRewards(base, { chestLevel: 0 }),
    currentLevel: 6,
    bestStars: completedLevels(5),
    ...times,
  };
}

const OLDER = { createdAt: 500, updatedAt: 4000 };
const NEWER = { createdAt: 1000, updatedAt: 5000 };

type ChestCase = [string, PlayerData, PlayerData, MergeMode];

const CHEST_CASES: ChestCase[] = [
  ['sync, local newer, local paid', paidCopy(L, NEWER), unpaidCopy(C, OLDER), 'sync'],
  ['sync, local newer, cloud paid', unpaidCopy(L, NEWER), paidCopy(C, OLDER), 'sync'],
  ['sync, cloud newer, cloud paid', unpaidCopy(L, OLDER), paidCopy(C, NEWER), 'sync'],
  ['sync, cloud newer, local paid', paidCopy(L, OLDER), unpaidCopy(C, NEWER), 'sync'],
  ['a reinstall restore (untouched local)', U, paidCopy(C, OLDER), 'sync'],
  [
    "an account switch, the guest's copy paid",
    paidCopy(U, { createdAt: 9000, updatedAt: 9500 }),
    unpaidCopy(C, OLDER),
    'accountSwitch',
  ],
  [
    "an account switch, the account's copy paid",
    unpaidCopy(U, { createdAt: 9000, updatedAt: 9500 }),
    paidCopy(C, OLDER),
    'accountSwitch',
  ],
  [
    "an account switch, untouched guest, the account's copy paid",
    U,
    paidCopy(C, OLDER),
    'accountSwitch',
  ],
];

describe('no level chest pays twice after a merge (AC-6)', () => {
  it.each(CHEST_CASES)('%s', (_name, local, cloud, mode) => {
    const merged = mergePlayerData(local, cloud, mode);
    expect(merged.rewards.chestLevel).toBeGreaterThanOrEqual(local.rewards.chestLevel);
    expect(merged.rewards.chestLevel).toBeGreaterThanOrEqual(cloud.rewards.chestLevel);
    for (const level of [...Object.keys(local.bestStars), ...Object.keys(cloud.bestStars)]) {
      expect(merged.bestStars).toHaveProperty(level);
    }
    expect(
      getLevelChest({
        level: 10,
        isFirstCompletion: !hasCompletedLevel(merged, 10),
        chestLevel: merged.rewards.chestLevel,
        settings: DEFAULT_REMOTE_SETTINGS,
      }),
    ).toBeNull();
  });

  it.each(CHEST_CASES)(
    '%s: swapping which copy is newer keeps chestLevel and bestWinStreak',
    (_name, local, cloud, mode) => {
      const localNewer = mergePlayerData({ ...local, ...NEWER }, { ...cloud, ...OLDER }, mode);
      const cloudNewer = mergePlayerData({ ...local, ...OLDER }, { ...cloud, ...NEWER }, mode);
      // The swap took effect: the newer copy's streak wins each time (M0), except on an account
      // switch, where the account's streak always wins (M11).
      const localNewerStreak = mode === 'accountSwitch' ? cloud : local;
      expect(localNewer.rewards.winStreak).toBe(localNewerStreak.rewards.winStreak);
      expect(cloudNewer.rewards.winStreak).toBe(cloud.rewards.winStreak);
      expect(cloudNewer.rewards.chestLevel).toBe(localNewer.rewards.chestLevel);
      expect(cloudNewer.rewards.bestWinStreak).toBe(localNewer.rewards.bestWinStreak);
    },
  );
});
