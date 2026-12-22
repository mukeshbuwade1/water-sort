/**
 * What the daily reward popup, its Home card and the auto-open show and decide. Pure: no React,
 * React Native, player store, remote settings store or analytics, so every row of the panel's
 * tables is unit-tested. Nothing here mentions a missed day: after one, the track simply starts
 * again at Day 1.
 */
import { DAILY_REWARD_DAYS, type PlayerRewards } from '@/player/rewards';
import { type DailyRewardSettings, getDailyRewardStatus } from '@/rewards/daily-reward';
import { formatCoins, groupThousands } from '@/utils/format';
import { isLocalDateString } from '@/utils/local-date';

export const DAILY_REWARD_TITLE = 'Daily reward';
export const DAILY_REWARD_OK_LABEL = 'OK';

/** `claimed`: paid in this run; `today`: claimable now; `next`: tomorrow's; `upcoming`: later. */
export type DailyRewardTileState = 'claimed' | 'today' | 'next' | 'upcoming';

export type DailyRewardTile = Readonly<{
  /** 0 is Day 1 and 6 is Day 7. */
  dayIndex: number;
  /** `DAY 1` to `DAY 7`. */
  dayLabel: string;
  coins: number;
  /** The amount as the tile shows it: `formatCoins` (`10K` for 10,000). */
  amountText: string;
  state: DailyRewardTileState;
  /** `TODAY` or `NEXT`, or null for no tag. */
  tag: string | null;
  /** Day 7, drawn as the big treasure tile. */
  isTreasure: boolean;
  /** The whole tile, read as one element. */
  accessibilityLabel: string;
}>;

/**
 * The panel's one button: "Claim 50 coins" while today's reward can be claimed, otherwise OK. The
 * kit's Button reads its text aloud, so the text says what it pays.
 */
export type DailyRewardAction = Readonly<{
  kind: 'claim' | 'ok';
  label: string;
}>;

export type DailyRewardView = Readonly<{
  canClaim: boolean;
  /** The claimable day, or the stored next day when nothing can be claimed. */
  dayIndex: number;
  /** That day's amount. */
  coins: number;
  message: string;
  /** Exactly seven, Day 1 to Day 7. */
  tiles: readonly DailyRewardTile[];
  action: DailyRewardAction;
}>;

/** What a claim paid, as the reward action reports it. */
export type DailyRewardPayoutText = Readonly<{ dayIndex: number; coins: number }>;

const TREASURE_DAY_INDEX = DAILY_REWARD_DAYS - 1;

const TAGS: Readonly<Record<DailyRewardTileState, string | null>> = {
  claimed: null,
  today: 'Today',
  next: 'Next',
  upcoming: null,
};

const STATE_SUFFIXES: Readonly<Record<DailyRewardTileState, string>> = {
  claimed: ', claimed',
  today: ", today's reward",
  next: ', next reward',
  upcoming: '',
};

/** An amount in words for screen readers: `1 coin`, `50 coins`, `10,000 coins`. */
function coinsWords(coins: number): string {
  return `${groupThousands(coins)} ${coins === 1 ? 'coin' : 'coins'}`;
}

function dayNumber(dayIndex: number): number {
  return dayIndex + 1;
}

/** The Home card's gift button's label, which carries whether a reward is waiting. */
export function dailyRewardButtonLabel(canClaim: boolean): string {
  return canClaim ? 'Daily reward, ready to claim' : 'Daily reward, come back tomorrow';
}

/** Announced after a successful claim: `Day 4 claimed: 50 coins`. */
export function dailyRewardClaimedAnnouncement({ dayIndex, coins }: DailyRewardPayoutText): string {
  return `Day ${dayNumber(dayIndex)} claimed: ${coinsWords(coins)}`;
}

function tileAccessibilityLabel(
  dayIndex: number,
  coins: number,
  state: DailyRewardTileState,
): string {
  const day =
    dayIndex === TREASURE_DAY_INDEX ? 'Day 7 treasure chest' : `Day ${dayNumber(dayIndex)}`;
  return `${day}: ${coinsWords(coins)}${STATE_SUFFIXES[state]}`;
}

type TrackPosition = { canClaim: boolean; dayIndex: number; isWeekComplete: boolean };

function tileState(
  index: number,
  { canClaim, dayIndex, isWeekComplete }: TrackPosition,
): DailyRewardTileState {
  if (isWeekComplete || index < dayIndex) {
    return 'claimed';
  }
  if (index > dayIndex) {
    return 'upcoming';
  }
  return canClaim ? 'today' : 'next';
}

function buildTile(dayIndex: number, coins: number, state: DailyRewardTileState): DailyRewardTile {
  return {
    dayIndex,
    dayLabel: `Day ${dayNumber(dayIndex)}`,
    coins,
    amountText: formatCoins(coins),
    state,
    tag: TAGS[state],
    isTreasure: dayIndex === TREASURE_DAY_INDEX,
    accessibilityLabel: tileAccessibilityLabel(dayIndex, coins, state),
  };
}

function viewMessage(
  { canClaim, dayIndex, isWeekComplete }: TrackPosition,
  hasClaimed: boolean,
): string {
  if (canClaim) {
    if (!hasClaimed) {
      return 'Claim a reward every day!';
    }
    return dayIndex > 0 ? `Day ${dayNumber(dayIndex)} is ready!` : 'A new week starts today!';
  }
  return isWeekComplete
    ? 'Week complete! Come back tomorrow.'
    : `Come back tomorrow for Day ${dayNumber(dayIndex)}!`;
}

function viewAction(canClaim: boolean, coins: number): DailyRewardAction {
  return canClaim
    ? { kind: 'claim', label: `Claim ${coinsWords(coins)}` }
    : { kind: 'ok', label: DAILY_REWARD_OK_LABEL };
}

/**
 * The panel for the stored reward progress on `today`. When a reward can be claimed, the days
 * before it are ticked, it is TODAY and the rest are plain. When none can, the days before the
 * stored next day are ticked and that day is NEXT; right after Day 7 (stored day 1 again, with a
 * claim on record) all seven are ticked.
 */
export function getDailyRewardView(
  rewards: Pick<PlayerRewards, 'dailyNextDay' | 'dailyLastClaimDate'>,
  today: string,
  settings: DailyRewardSettings,
): DailyRewardView {
  const { canClaim, dayIndex, coins } = getDailyRewardStatus(rewards, today, settings);
  const hasClaimed = rewards.dailyLastClaimDate !== null;
  const position: TrackPosition = {
    canClaim,
    dayIndex,
    isWeekComplete: !canClaim && dayIndex === 0 && hasClaimed,
  };
  const tiles = Array.from({ length: DAILY_REWARD_DAYS }, (_, index) =>
    buildTile(index, settings.dailyRewardCoins[index], tileState(index, position)),
  );
  return {
    canClaim,
    dayIndex,
    coins,
    message: viewMessage(position, hasClaimed),
    tiles,
    action: viewAction(canClaim, coins),
  };
}

export type DailyRewardAutoOpenInput = Readonly<{
  /** Home is the focused screen. */
  isFocused: boolean;
  /** The app is in the foreground. */
  isAppActive: boolean;
  /** Any Home panel is open. */
  isPanelOpen: boolean;
  /** OUT OF HEARTS was requested and is about to open. */
  isOutOfHeartsPending: boolean;
  /** The ads consent form may be on screen. */
  isGatheringConsent: boolean;
  /** Today's reward can be claimed. */
  canClaim: boolean;
  /** The device-local date now. */
  today: string;
  /** The date the panel last opened in this app session, or null. */
  shownOn: string | null;
  /** The player has won the first level; until then Home teaches the game instead. */
  hasWonFirstLevel: boolean;
}>;

/**
 * Whether DAILY REWARD should open by itself: only on a free, focused Home in the foreground,
 * with no consent form, while today's reward is claimable, on a valid date, at most once per date
 * in the session, and only once the first level is won, so a new player's first sight of Home is
 * the game rather than a popup. Until then the Home card opens it.
 */
export function shouldAutoOpenDailyReward(input: DailyRewardAutoOpenInput): boolean {
  return (
    input.hasWonFirstLevel &&
    input.isFocused &&
    input.isAppActive &&
    input.canClaim &&
    !input.isPanelOpen &&
    !input.isOutOfHeartsPending &&
    !input.isGatheringConsent &&
    isLocalDateString(input.today) &&
    input.shownOn !== input.today
  );
}
