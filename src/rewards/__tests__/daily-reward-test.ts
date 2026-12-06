import { DEFAULT_REWARDS, type PlayerRewards } from '@/player/rewards';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import {
  applyDailyClaim,
  canClaimDailyReward,
  type DailyRewardSettings,
  getDailyRewardStatus,
} from '@/rewards/daily-reward';
import { nextLocalDate } from '@/utils/local-date';

/** AC-12: the daily reward track (Table D). */

const SETTINGS: DailyRewardSettings = DEFAULT_REMOTE_SETTINGS;

function rewards(dailyNextDay: number, dailyLastClaimDate: string | null): PlayerRewards {
  return { ...DEFAULT_REWARDS, dailyNextDay, dailyLastClaimDate };
}

/** Table D: row, dailyNextDay, dailyLastClaimDate, today, canClaim, dayIndex. */
const TABLE_D: [string, number, string | null, string, boolean, number][] = [
  ['D1', 0, null, '2026-12-06', true, 0],
  ['D2', 4, null, '2026-12-06', true, 0],
  ['D3', 3, '2026-12-05', '2026-12-06', true, 3],
  ['D4', 3, '2026-12-06', '2026-12-06', false, 3],
  ['D5', 3, '2026-12-04', '2026-12-06', true, 0],
  ['D6', 0, '2026-12-05', '2026-12-06', true, 0],
  ['D7', 6, '2026-12-05', '2026-12-06', true, 6],
  ['D8', 3, '2026-12-07', '2026-12-06', false, 3],
  ['D9', 3, '2027-01-15', '2026-12-06', false, 3],
  ['D10', 5, '2026-12-31', '2027-01-01', true, 5],
  ['D11', 5, '2028-02-28', '2028-02-29', true, 5],
  ['D12', 5, '2028-02-28', '2028-03-01', true, 0],
  ['D13', 5, '2027-02-28', '2027-03-01', true, 5],
  ['D14', 2, '2026-12-05', '2026-02-30', false, 2],
  ['D14', 2, '2026-12-05', '', false, 2],
  ['D14', 2, '2026-12-05', '1970-01-01', false, 2],
];

const TABLE_D_CASES = TABLE_D.map(([row, dailyNextDay, lastClaim, today, canClaim, dayIndex]) => ({
  row,
  dailyNextDay,
  lastClaim,
  today,
  canClaim,
  dayIndex,
}));

describe('getDailyRewardStatus (Table D)', () => {
  it.each(TABLE_D_CASES)(
    '$row: day $dailyNextDay, last claim $lastClaim, today $today: canClaim $canClaim, day $dayIndex',
    ({ dailyNextDay, lastClaim, today, canClaim, dayIndex }) => {
      expect(getDailyRewardStatus(rewards(dailyNextDay, lastClaim), today, SETTINGS)).toEqual({
        canClaim,
        dayIndex,
        coins: SETTINGS.dailyRewardCoins[dayIndex],
      });
    },
  );

  it('D7 pays 150 on Day 7', () => {
    expect(getDailyRewardStatus(rewards(6, '2026-12-05'), '2026-12-06', SETTINGS).coins).toBe(150);
  });

  it('follows non-default settings', () => {
    const settings: DailyRewardSettings = { dailyRewardCoins: [1, 2, 3, 4, 5, 6, 7] };
    expect(getDailyRewardStatus(rewards(3, '2026-12-05'), '2026-12-06', settings).coins).toBe(4);
  });

  it('treats a stored day outside the track as Day 1', () => {
    expect(getDailyRewardStatus(rewards(9, '2026-12-05'), '2026-12-06', SETTINGS)).toEqual({
      canClaim: true,
      dayIndex: 0,
      coins: 20,
    });
  });
});

describe('applyDailyClaim', () => {
  it('returns new rewards with the next day and today, every other key unchanged', () => {
    const before: PlayerRewards = {
      dailyNextDay: 3,
      dailyLastClaimDate: '2026-12-05',
      winStreak: 4,
      bestWinStreak: 9,
      chestLevel: 20,
    };
    const frozen = Object.freeze({ ...before });
    expect(applyDailyClaim(frozen, '2026-12-06', SETTINGS)).toEqual({
      rewards: { ...before, dailyNextDay: 4, dailyLastClaimDate: '2026-12-06' },
      dayIndex: 3,
      coins: 50,
    });
    expect(frozen).toEqual(before);
  });

  it('wraps from Day 7 back to index 0', () => {
    const claim = applyDailyClaim(rewards(6, '2026-12-05'), '2026-12-06', SETTINGS);
    expect(claim?.rewards.dailyNextDay).toBe(0);
    expect(claim?.coins).toBe(150);
  });

  it('pays 20, 30, 40, 50, 60, 80 and 150 on seven consecutive dates, then 20 again', () => {
    let state: PlayerRewards = { ...DEFAULT_REWARDS };
    let today = '2026-12-06';
    const paid: number[] = [];
    for (let day = 0; day < 8; day += 1) {
      const claim = applyDailyClaim(state, today, SETTINGS);
      if (claim === null) {
        throw new Error(`no claim on ${today}`);
      }
      paid.push(claim.coins);
      state = claim.rewards;
      today = nextLocalDate(today) ?? '';
    }
    expect(paid).toEqual([20, 30, 40, 50, 60, 80, 150, 20]);
  });

  it('pays 20 after a skipped day following Day 3', () => {
    let state: PlayerRewards = { ...DEFAULT_REWARDS };
    for (const date of ['2026-12-01', '2026-12-02', '2026-12-03']) {
      state = applyDailyClaim(state, date, SETTINGS)?.rewards ?? state;
    }
    expect(state.dailyNextDay).toBe(3);
    const claim = applyDailyClaim(state, '2026-12-05', SETTINGS);
    expect(claim?.coins).toBe(20);
    expect(claim?.dayIndex).toBe(0);
    expect(claim?.rewards.dailyNextDay).toBe(1);
  });

  it('gives null for a second claim on the same date', () => {
    const first = applyDailyClaim({ ...DEFAULT_REWARDS }, '2026-12-06', SETTINGS);
    expect(first).not.toBeNull();
    expect(applyDailyClaim(first?.rewards ?? DEFAULT_REWARDS, '2026-12-06', SETTINGS)).toBeNull();
  });

  it('never pays again after the clock moves back, then pays the next day going forward', () => {
    const claimed = applyDailyClaim(rewards(2, '2026-12-05'), '2026-12-06', SETTINGS);
    const state = claimed?.rewards ?? DEFAULT_REWARDS;
    expect(state).toMatchObject({ dailyNextDay: 3, dailyLastClaimDate: '2026-12-06' });
    expect(applyDailyClaim(state, '2026-12-05', SETTINGS)).toBeNull();
    expect(applyDailyClaim(state, '2026-12-06', SETTINGS)).toBeNull();
    expect(applyDailyClaim(state, '2026-12-07', SETTINGS)).toMatchObject({
      dayIndex: 3,
      coins: 50,
    });
  });

  it.each(['2026-02-30', '', '1970-01-01'])('gives null for the invalid today %p', (today) => {
    expect(applyDailyClaim(rewards(2, '2026-12-05'), today, SETTINGS)).toBeNull();
  });
});

describe('canClaimDailyReward (daily reward calendar AC-1)', () => {
  it.each(TABLE_D_CASES)(
    '$row: day $dailyNextDay, last claim $lastClaim, today $today: $canClaim, as getDailyRewardStatus',
    ({ dailyNextDay, lastClaim, today, canClaim }) => {
      const state = rewards(dailyNextDay, lastClaim);
      expect(canClaimDailyReward(state, today)).toBe(canClaim);
      expect(canClaimDailyReward(state, today)).toBe(
        getDailyRewardStatus(state, today, SETTINGS).canClaim,
      );
    },
  );

  it('ignores the amounts: a stored day outside the track can still be claimed', () => {
    expect(canClaimDailyReward(rewards(9, '2026-12-05'), '2026-12-06')).toBe(true);
  });
});
