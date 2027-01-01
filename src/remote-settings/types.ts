/**
 * The remote settings types, in a leaf module so the definition modules (`definitions.ts` and
 * `reward-definitions.ts`) and the pure reward rules can share them without an import cycle.
 */
import type { DailyRewardCoins } from '@/constants/economy';
import type { Tier } from '@/game';

/** The game, ad, pop-up and reward values the Firebase console can tune. Fixed for an app session. */
export type RemoteSettings = Readonly<{
  /** Free undos per player, in total across every level (not per level or attempt). */
  freeUndosPerPlayer: number;
  undoCostCoins: number;
  /** Price of one hint, for a player who can pay it (else a rewarded ad pays). */
  hintCostCoins: number;
  refillLivesCostCoins: number;
  levelRewardCoins: Readonly<Record<Tier, number>>;
  bonusLevelExtraCoins: number;
  interstitialEveryNLevels: number;
  firstInterstitialLevel: number;
  interstitialMinSeconds: number;
  rewardedCoinMultiplier: number;
  ratePromptDelayWins: number;
  ratePromptRetryWins: number;
  /** 0 turns the rate pop-up off. */
  ratePromptMaxShows: number;
  /** 1 sends the comeback reminders; 0 sends none (the next open cancels any scheduled). */
  remindersOn: number;
  /** The local hour, 0 to 23, the comeback reminders fire at. */
  reminderHour: number;
  /** Coins for Day 1 to Day 7 of the daily reward track. */
  dailyRewardCoins: DailyRewardCoins;
  /** 0 pays no bonus at a streak of 3. */
  streakBonus3WinsCoins: number;
  /** 0 pays no bonus at a streak of 5. */
  streakBonus5WinsCoins: number;
  /** 0 pays no bonus at a streak of 10. */
  streakBonus10WinsCoins: number;
  /** Paid at 15, 20, 25 and so on; 0 pays no bonus there. */
  streakBonusEvery5WinsCoins: number;
  levelChestEveryLevels: number;
  levelChestCoins: number;
  bigChestEveryLevels: number;
  bigChestCoins: number;
  streakSaverCostCoins: number;
  streakSaverMinStreak: number;
}>;

/** An index into `dailyRewardCoins`: Day 1 is 0 and Day 7 is 6. */
export type DailyRewardDayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** A `RemoteSettings` field, one tier of `levelRewardCoins` or one day of `dailyRewardCoins`. */
export type RemoteSettingField =
  | Exclude<keyof RemoteSettings, 'levelRewardCoins' | 'dailyRewardCoins'>
  | `levelRewardCoins.${Tier}`
  | `dailyRewardCoins.${DailyRewardDayIndex}`;

export type RemoteSettingDefinition = Readonly<{
  /** The Remote Config parameter key. */
  key: string;
  field: RemoteSettingField;
  defaultValue: number;
  /** Smallest accepted value, inclusive. */
  min: number;
  /** Largest accepted value, inclusive. */
  max: number;
}>;
