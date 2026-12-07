import { updateIfAccepted, withLevelCompletion } from '@/player/action-helpers';
import { addToBalance, spendFromBalance } from '@/player/coins';
import { getLivesStatus, MAX_LIVES } from '@/player/lives';
import { hasCompletedLevel } from '@/player/progress';
import { copyRewards, MAX_WIN_STREAK } from '@/player/rewards';
import { updatePlayer } from '@/player/store';
import { type PlayerData } from '@/player/types';
import { getRemoteSettings } from '@/remote-settings';
import { applyDailyClaim } from '@/rewards/daily-reward';
import { getLevelChest, type LevelChest } from '@/rewards/level-chest';
import { getStreakSaverOffer } from '@/rewards/streak-saver';
import { addWinToStreak, getStreakBonus, resetWinStreak } from '@/rewards/win-streak';
import { toLocalDateString } from '@/utils/local-date';

/**
 * The reward actions: each one applies a pure rule from `@/rewards` in exactly one `updatePlayer`
 * commit, so coins, hearts and `rewards` change together and are saved once. Remote settings are
 * read when an action is called. Before hydration every action changes nothing and returns null or
 * false. Coins are added capped at the coin limit, and hearts never go above `MAX_LIVES`.
 */

/** What a daily reward claim paid: `dayIndex` 0 is Day 1 and 6 is Day 7. */
export type DailyRewardPayout = { dayIndex: number; coins: number };

/** The streak after a win, and the bonus it paid (0 for none). */
export type StreakWinResult = { winStreak: number; bonusCoins: number };

/** Whether the completion was recorded, and the chest it paid (null for none). */
export type LevelCompletionResult = { accepted: boolean; chest: LevelChest | null };

/**
 * Claims today's daily reward (today is the device-local date of the commit) and adds its coins,
 * capped; the claim is recorded even when the balance is at the cap. Null, changing nothing, when
 * it cannot be claimed (already claimed today, or the clock moved back).
 */
export function claimDailyReward(): DailyRewardPayout | null {
  const settings = getRemoteSettings();
  let payout: DailyRewardPayout | null = null;
  updatePlayer((current, now) => {
    const claim = applyDailyClaim(current.rewards, toLocalDateString(now), settings);
    if (claim === null) {
      return current;
    }
    payout = { dayIndex: claim.dayIndex, coins: claim.coins };
    return { ...current, coins: addToBalance(current.coins, claim.coins), rewards: claim.rewards };
  });
  return payout;
}

/**
 * Counts a won level in the win streak and adds the streak bonus it reaches, if any, capped. At
 * `MAX_WIN_STREAK` nothing changes and the result pays no bonus.
 */
export function recordStreakWin(): StreakWinResult | null {
  const settings = getRemoteSettings();
  let result: StreakWinResult | null = null;
  updatePlayer((current) => {
    if (current.rewards.winStreak >= MAX_WIN_STREAK) {
      result = { winStreak: MAX_WIN_STREAK, bonusCoins: 0 };
      return current;
    }
    const rewards = addWinToStreak(current.rewards);
    const bonusCoins = getStreakBonus(rewards.winStreak, settings);
    result = { winStreak: rewards.winStreak, bonusCoins };
    return { ...current, coins: addToBalance(current.coins, bonusCoins), rewards };
  });
  return result;
}

/** Breaks the win streak (the best streak is kept). False, changing nothing, when it is already 0. */
export function breakWinStreak(): boolean {
  return updatePlayer((current) =>
    current.rewards.winStreak === 0
      ? current
      : { ...current, rewards: resetWinStreak(current.rewards) },
  );
}

/**
 * Pays the streak saver's price and gives back `streak`, the win streak the failed attempt broke
 * (the failure resets the stored streak as soon as the saver is offered, so closing the app on
 * FAILED! never keeps it for free). The stored streak becomes the larger of `streak` and its
 * current value, and `bestWinStreak` is raised to it. False, changing nothing, when the saver is
 * not offered for `streak` or the player cannot afford it.
 */
export function buyStreakSaver(streak: number): boolean {
  const settings = getRemoteSettings();
  return updatePlayer((current) => {
    const offer = getStreakSaverOffer(streak, current.coins, settings);
    if (!offer.isOffered || !offer.isAffordable || streak > MAX_WIN_STREAK) {
      return current;
    }
    const coins = spendFromBalance(current.coins, offer.costCoins);
    if (coins === null) {
      return current;
    }
    const winStreak = Math.max(current.rewards.winStreak, streak);
    const rewards = {
      ...copyRewards(current.rewards),
      winStreak,
      bestWinStreak: Math.max(current.rewards.bestWinStreak, winStreak),
    };
    return { ...current, coins, rewards };
  });
}

/**
 * `data` with a chest paid for `level`: its coins (capped), `rewards.chestLevel` set to the level,
 * and for a big chest full hearts from `now` (hearts and their timer stay as they are when already
 * full).
 */
function withChest(data: PlayerData, chest: LevelChest, level: number, now: number): PlayerData {
  const refillsHearts = chest.refillsHearts && getLivesStatus(data, now).nextLifeInMs !== null;
  return {
    ...data,
    coins: addToBalance(data.coins, chest.coins),
    lives: refillsHearts ? MAX_LIVES : data.lives,
    livesUpdatedAt: refillsHearts ? now : data.livesUpdatedAt,
    rewards: { ...copyRewards(data.rewards), chestLevel: level },
  };
}

/**
 * Records an unlocked level's completion exactly as `completeLevel` does and, in the same commit,
 * pays the level chest it earns, if any (`getLevelChest`). `accepted` is false, changing nothing,
 * for a locked or invalid level or stars. A replay that improves nothing and pays no chest is
 * accepted without a commit.
 */
export function completeLevelWithChest(level: number, stars: number): LevelCompletionResult {
  const settings = getRemoteSettings();
  let chest: LevelChest | null = null;
  const accepted = updateIfAccepted((current, now) => {
    const isFirstCompletion = !hasCompletedLevel(current, level);
    const completed = withLevelCompletion(current, level, stars);
    if (completed === null) {
      return null;
    }
    chest = getLevelChest({
      level,
      isFirstCompletion,
      chestLevel: current.rewards.chestLevel,
      settings,
    });
    return chest === null ? completed : withChest(completed, chest, level, now);
  });
  return { accepted, chest };
}
