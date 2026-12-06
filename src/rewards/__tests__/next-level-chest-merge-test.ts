import { C, L, U } from '@/cloud-save/__fixtures__/player-data';
import { mergePlayerData, type MergeMode } from '@/cloud-save/merge';
import { hasCompletedLevel } from '@/player/progress';
import { type PlayerData } from '@/player/types';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { getNextLevelChest } from '@/rewards/level-chest';

/**
 * AC-2: after any merge of a copy that was paid the level 10 chest with one that was not, the Home
 * hint points past the merged `chestLevel`, so it never promises a chest already paid. The pair is
 * the one in `src/cloud-save/__tests__/merge-rewards-test.ts`.
 */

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
    ...base,
    rewards: { ...base.rewards, chestLevel: 10 },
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
    ...base,
    rewards: { ...base.rewards, chestLevel: 0 },
    currentLevel: 6,
    bestStars: completedLevels(5),
    ...times,
  };
}

const OLDER = { createdAt: 500, updatedAt: 4000 };
const NEWER = { createdAt: 1000, updatedAt: 5000 };
const GUEST = { createdAt: 9000, updatedAt: 9500 };

type MergeCase = [string, PlayerData, PlayerData, MergeMode];

const MERGE_CASES: MergeCase[] = [
  ['sync, local newer, local paid', paidCopy(L, NEWER), unpaidCopy(C, OLDER), 'sync'],
  ['sync, local newer, cloud paid', unpaidCopy(L, NEWER), paidCopy(C, OLDER), 'sync'],
  ['sync, cloud newer, cloud paid', unpaidCopy(L, OLDER), paidCopy(C, NEWER), 'sync'],
  ['sync, cloud newer, local paid', paidCopy(L, OLDER), unpaidCopy(C, NEWER), 'sync'],
  ['a reinstall restore (untouched local)', U, paidCopy(C, OLDER), 'sync'],
  [
    "an account switch, the guest's copy paid",
    paidCopy(U, GUEST),
    unpaidCopy(C, OLDER),
    'accountSwitch',
  ],
  [
    "an account switch, the account's copy paid",
    unpaidCopy(U, GUEST),
    paidCopy(C, OLDER),
    'accountSwitch',
  ],
];

describe('getNextLevelChest after a merge (AC-2)', () => {
  it.each(MERGE_CASES)('%s: the next chest is level 20', (_name, local, cloud, mode) => {
    const merged = mergePlayerData(local, cloud, mode);
    const next = getNextLevelChest({
      currentLevel: merged.currentLevel,
      isCurrentLevelCompleted: hasCompletedLevel(merged, merged.currentLevel),
      chestLevel: merged.rewards.chestLevel,
      settings: DEFAULT_REMOTE_SETTINGS,
    });
    expect(merged.rewards.chestLevel).toBe(10);
    expect(next).not.toBeNull();
    expect(next?.level).toBeGreaterThan(merged.rewards.chestLevel);
    expect(next).toMatchObject({ level: 20, kind: 'level' });
  });
});
