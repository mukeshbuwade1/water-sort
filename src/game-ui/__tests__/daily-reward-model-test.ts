import {
  DAILY_REWARD_BUTTON_CAPTION,
  DAILY_REWARD_TITLE,
  type DailyRewardAutoOpenInput,
  dailyRewardButtonLabel,
  dailyRewardClaimedAnnouncement,
  type DailyRewardTileState,
  type DailyRewardView,
  getDailyRewardView,
  shouldAutoOpenDailyReward,
} from '@/game-ui/daily-reward-model';
import { DEFAULT_REMOTE_SETTINGS } from '@/remote-settings/definitions';
import { type DailyRewardSettings } from '@/rewards/daily-reward';

/** The default amounts: 20, 30, 40, 50, 60, 80 and 150. */
const SETTINGS: DailyRewardSettings = DEFAULT_REMOTE_SETTINGS;

const STATES: Readonly<Record<string, DailyRewardTileState>> = {
  C: 'claimed',
  T: 'today',
  N: 'next',
  U: 'upcoming',
};

type ViewRow = {
  row: string;
  next: number;
  last: string | null;
  today: string;
  canClaim: boolean;
  dayIndex: number;
  message: string;
  tiles: string;
};

/** Table V: row, dailyNextDay, dailyLastClaimDate, today, canClaim, dayIndex, message, tiles. */
type ViewTuple = [string, number, string | null, string, boolean, number, string, string];

/** V10 is listed once for each of its two dates. */
const TABLE_V_ROWS: ViewTuple[] = [
  ['V1', 0, null, '2026-12-06', true, 0, 'Claim a reward every day!', 'T U U U U U U'],
  ['V2', 3, '2026-12-05', '2026-12-06', true, 3, 'Day 4 is ready!', 'C C C T U U U'],
  ['V3', 6, '2026-12-05', '2026-12-06', true, 6, 'Day 7 is ready!', 'C C C C C C T'],
  ['V4', 3, '2026-12-04', '2026-12-06', true, 0, 'A new week starts today!', 'T U U U U U U'],
  ['V5', 0, '2026-12-05', '2026-12-06', true, 0, 'A new week starts today!', 'T U U U U U U'],
  ['V6', 4, '2026-12-06', '2026-12-06', false, 4, 'Come back tomorrow for Day 5!', 'C C C C N U U'],
  ['V7', 1, '2026-12-06', '2026-12-06', false, 1, 'Come back tomorrow for Day 2!', 'C N U U U U U'],
  [
    'V8',
    0,
    '2026-12-06',
    '2026-12-06',
    false,
    0,
    'Week complete! Come back tomorrow.',
    'C C C C C C C',
  ],
  ['V9', 3, '2026-12-07', '2026-12-06', false, 3, 'Come back tomorrow for Day 4!', 'C C C N U U U'],
  ['V10', 2, '2026-12-05', '', false, 2, 'Come back tomorrow for Day 3!', 'C C N U U U U'],
  [
    'V10',
    2,
    '2026-12-05',
    '1970-01-01',
    false,
    2,
    'Come back tomorrow for Day 3!',
    'C C N U U U U',
  ],
  ['V11', 0, null, '1970-01-01', false, 0, 'Come back tomorrow for Day 1!', 'N U U U U U U'],
];

const TABLE_V: ViewRow[] = TABLE_V_ROWS.map(
  ([row, next, last, today, canClaim, dayIndex, message, tiles]) => ({
    row,
    next,
    last,
    today,
    canClaim,
    dayIndex,
    message,
    tiles,
  }),
);

function viewFor({ next, last, today }: ViewRow, settings = SETTINGS): DailyRewardView {
  return getDailyRewardView({ dailyNextDay: next, dailyLastClaimDate: last }, today, settings);
}

/** Every player-facing string a view returns. */
function viewStrings(view: DailyRewardView): string[] {
  return [
    view.message,
    view.action.label,
    view.action.accessibilityLabel,
    ...view.tiles.flatMap((tile) => [
      tile.dayLabel,
      tile.amountText,
      tile.accessibilityLabel,
      ...(tile.tag === null ? [] : [tile.tag]),
    ]),
  ];
}

describe('getDailyRewardView (Table V)', () => {
  it.each(TABLE_V)('$row: today $today gives "$message" and $tiles', (row) => {
    const view = viewFor(row);
    expect(view.canClaim).toBe(row.canClaim);
    expect(view.dayIndex).toBe(row.dayIndex);
    expect(view.coins).toBe(SETTINGS.dailyRewardCoins[row.dayIndex]);
    expect(view.message).toBe(row.message);
    expect(view.tiles.map((tile) => tile.state)).toEqual(
      row.tiles.split(' ').map((s) => STATES[s]),
    );
  });

  it('has seven tiles in day order, with amounts from the settings and only Day 7 a treasure', () => {
    const view = viewFor(TABLE_V[1]);
    expect(view.tiles.map((tile) => tile.dayIndex)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(view.tiles.map((tile) => tile.dayLabel)).toEqual([
      'DAY 1',
      'DAY 2',
      'DAY 3',
      'DAY 4',
      'DAY 5',
      'DAY 6',
      'DAY 7',
    ]);
    expect(view.tiles.map((tile) => tile.coins)).toEqual([20, 30, 40, 50, 60, 80, 150]);
    expect(view.tiles.map((tile) => tile.amountText)).toEqual([
      '20',
      '30',
      '40',
      '50',
      '60',
      '80',
      '150',
    ]);
    expect(view.tiles.map((tile) => tile.isTreasure)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  it('shows Day 1 as today with nothing ticked after a missed day (V4)', () => {
    const view = viewFor(TABLE_V[3]);
    expect(view.tiles[0].state).toBe('today');
    expect(view.tiles.some((tile) => tile.state === 'claimed')).toBe(false);
  });
});

describe('the strings (Table L)', () => {
  it('names the panel and the button caption', () => {
    expect(DAILY_REWARD_TITLE).toBe('DAILY REWARD');
    expect(DAILY_REWARD_BUTTON_CAPTION).toBe('DAILY');
  });

  it('labels the calendar button with its state', () => {
    expect(dailyRewardButtonLabel(true)).toBe('Daily reward, ready to claim');
    expect(dailyRewardButtonLabel(false)).toBe('Daily reward, come back tomorrow');
  });

  it('labels the tiles, tags and CLAIM while a reward is claimable (V2)', () => {
    const view = viewFor(TABLE_V[1]);
    expect(view.tiles.map((tile) => tile.accessibilityLabel)).toEqual([
      'Day 1: 20 coins, claimed',
      'Day 2: 30 coins, claimed',
      'Day 3: 40 coins, claimed',
      "Day 4: 50 coins, today's reward",
      'Day 5: 60 coins',
      'Day 6: 80 coins',
      'Day 7 treasure chest: 150 coins',
    ]);
    expect(view.tiles.map((tile) => tile.tag)).toEqual([
      null,
      null,
      null,
      'TODAY',
      null,
      null,
      null,
    ]);
    expect(view.action).toEqual({
      kind: 'claim',
      label: 'CLAIM',
      accessibilityLabel: 'Claim Day 4: 50 coins',
    });
  });

  it('labels the next day and OK when nothing is claimable (V6)', () => {
    const view = viewFor(TABLE_V[5]);
    expect(view.tiles[4].accessibilityLabel).toBe('Day 5: 60 coins, next reward');
    expect(view.tiles[4].tag).toBe('NEXT');
    expect(view.action).toEqual({ kind: 'ok', label: 'OK', accessibilityLabel: 'OK' });
  });

  it('labels Day 7 as today and as claimed', () => {
    expect(viewFor(TABLE_V[2]).tiles[6].accessibilityLabel).toBe(
      "Day 7 treasure chest: 150 coins, today's reward",
    );
    expect(viewFor(TABLE_V[7]).tiles[6].accessibilityLabel).toBe(
      'Day 7 treasure chest: 150 coins, claimed',
    );
  });

  it('announces a claim', () => {
    expect(dailyRewardClaimedAnnouncement({ dayIndex: 3, coins: 50 })).toBe(
      'Day 4 claimed: 50 coins',
    );
  });

  it('says coin for 1, groups thousands in labels and abbreviates on tiles (AC-3)', () => {
    const settings: DailyRewardSettings = { dailyRewardCoins: [1, 10, 15, 20, 25, 30, 10000] };
    const view = viewFor(TABLE_V[0], settings);
    expect(view.tiles[0].accessibilityLabel).toBe("Day 1: 1 coin, today's reward");
    expect(view.tiles[0].amountText).toBe('1');
    expect(view.action.accessibilityLabel).toBe('Claim Day 1: 1 coin');
    expect(view.tiles[6].amountText).toBe('10K');
    expect(view.tiles[6].accessibilityLabel).toBe('Day 7 treasure chest: 10,000 coins');
    expect(dailyRewardClaimedAnnouncement({ dayIndex: 0, coins: 1 })).toBe('Day 1 claimed: 1 coin');
    expect(dailyRewardClaimedAnnouncement({ dayIndex: 6, coins: 10000 })).toBe(
      'Day 7 claimed: 10,000 coins',
    );
  });
});

describe('friendly copy (AC-4)', () => {
  const SCOLDING = /miss|lost|lose|broke|reset|fail|sorry|oops|late/i;

  it.each(TABLE_V)('$row returns no scolding word', (row) => {
    for (const text of viewStrings(viewFor(row))) {
      expect(text).not.toMatch(SCOLDING);
    }
  });

  it('has no scolding word in the other strings', () => {
    const others = [
      DAILY_REWARD_TITLE,
      DAILY_REWARD_BUTTON_CAPTION,
      dailyRewardButtonLabel(true),
      dailyRewardButtonLabel(false),
      dailyRewardClaimedAnnouncement({ dayIndex: 3, coins: 50 }),
    ];
    for (const text of others) {
      expect(text).not.toMatch(SCOLDING);
    }
  });
});

describe('shouldAutoOpenDailyReward (Table A)', () => {
  const BASE: DailyRewardAutoOpenInput = {
    isFocused: true,
    isAppActive: true,
    isPanelOpen: false,
    isOutOfHeartsPending: false,
    isGatheringConsent: false,
    canClaim: true,
    today: '2026-12-06',
    shownOn: null,
  };

  const TABLE_A: [string, Partial<DailyRewardAutoOpenInput>, boolean][] = [
    ['A1', {}, true],
    ['A2', { isFocused: false }, false],
    ['A3', { isAppActive: false }, false],
    ['A4', { isPanelOpen: true }, false],
    ['A5', { isOutOfHeartsPending: true }, false],
    ['A6', { isGatheringConsent: true }, false],
    ['A7', { canClaim: false }, false],
    ['A8', { shownOn: '2026-12-06' }, false],
    ['A9', { shownOn: '2026-12-05' }, true],
    ['A10', { today: '' }, false],
    ['A11', { today: '2026-02-30' }, false],
  ];

  it.each(TABLE_A)('%s: %o gives %p', (_row, change, expected) => {
    expect(shouldAutoOpenDailyReward({ ...BASE, ...change })).toBe(expected);
  });
});
