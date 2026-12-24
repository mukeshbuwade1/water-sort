import { MAX_COINS, STARTING_COINS } from '@/player/coins';
import { type PlayerPrompts } from '@/player/prompts';
import { type PlayerRewards } from '@/player/rewards';
import { CURRENT_SCHEMA_VERSION, type PlayerData, type StarRating } from '@/player/types';

/**
 * The one merge policy for the local and cloud copies of the player document, rules M0 to M12 (see
 * `docs/firebase.md`, section 7). Pure: no Firebase, React or React Native, so it is unit-tested on
 * its own.
 */

type BestStars = PlayerData['bestStars'];

/**
 * `sync`: both copies belong to the same uid. `accountSwitch`: a Google sign-in switched this
 * phone's guest to an existing account, so the local copy is the guest's and the cloud copy the
 * account's (M9).
 */
export type MergeMode = 'sync' | 'accountSwitch';

/**
 * M0: the cloud copy is newer when it was changed later, or when the local copy is untouched
 * (never changed since it was created, such as a fresh install or a reset save) and the cloud copy
 * is not. Ties go to the local copy.
 */
function isCloudNewer(local: PlayerData, cloud: PlayerData): boolean {
  if (cloud.updatedAt > local.updatedAt) {
    return true;
  }
  return local.updatedAt === local.createdAt && cloud.updatedAt !== cloud.createdAt;
}

/**
 * The copy the "newer copy" rules take their values from. M11: on an account switch it is always
 * the account's (cloud) copy, since the guest was only this phone's stand-in for the returning
 * player. A guest copy is nearly always changed within seconds (DAILY REWARD opens by itself on
 * Home), so by M0 it would otherwise replace the account's name, hearts, settings, win streak and
 * daily track. What the guest gained still counts: progress is the union, the coins follow M9, and
 * the larger-of values (M8, M10) look at both copies. In a plain sync, M0 decides.
 */
function pickNewer(local: PlayerData, cloud: PlayerData, mode: MergeMode): PlayerData {
  return mode === 'accountSwitch' || isCloudNewer(local, cloud) ? cloud : local;
}

/**
 * M2: the union of both maps, keeping the higher stars for a level in both. Returns `local` itself
 * when no cloud entry is new or higher.
 */
function mergeBestStars(local: BestStars, cloud: BestStars): BestStars {
  let merged: Record<string, StarRating> | null = null;
  for (const [level, stars] of Object.entries(cloud)) {
    const localStars: StarRating | undefined = Object.hasOwn(local, level)
      ? local[level]
      : undefined;
    if (localStars === undefined || stars > localStars) {
      merged ??= { ...local };
      merged[level] = stars;
    }
  }
  return merged ?? local;
}

/**
 * M8: the counters come from the newer copy, except that the shown counts take the larger of the
 * two and `rateDone` is on if either copy has it, so a player who rated on one phone is not asked
 * on another. A new object in canonical key order.
 */
function mergePrompts(
  local: Readonly<PlayerPrompts>,
  cloud: Readonly<PlayerPrompts>,
  newer: Readonly<PlayerPrompts>,
): PlayerPrompts {
  return {
    wins: newer.wins,
    signInShown: Math.max(local.signInShown, cloud.signInShown),
    signInLastLevel: newer.signInLastLevel,
    rateShown: Math.max(local.rateShown, cloud.rateShown),
    rateDueWin: newer.rateDueWin,
    rateDone: local.rateDone || cloud.rateDone,
  };
}

/**
 * M10: the daily reward pair and `winStreak` come from the newer copy (M0, or the account's copy
 * on an account switch, M11), the daily pair as one; `bestWinStreak` is the largest of both
 * copies' and the merged `winStreak`, and `chestLevel` the larger of the two, so a level chest
 * never pays twice. A new object in canonical key order.
 */
function mergeRewards(
  local: Readonly<PlayerRewards>,
  cloud: Readonly<PlayerRewards>,
  newer: Readonly<PlayerRewards>,
): PlayerRewards {
  return {
    dailyNextDay: newer.dailyNextDay,
    dailyLastClaimDate: newer.dailyLastClaimDate,
    winStreak: newer.winStreak,
    bestWinStreak: Math.max(local.bestWinStreak, cloud.bestWinStreak, newer.winStreak),
    chestLevel: Math.max(local.chestLevel, cloud.chestLevel),
  };
}

/**
 * M9: on an account switch the coins are the account's balance plus what the guest gained or spent
 * on this phone since it started with `STARTING_COINS`, kept between 0 and `MAX_COINS`. Coins
 * bought or earned on either side are never dropped for the other's, and signing out and in again
 * adds nothing, because a fresh guest has gained nothing.
 */
function switchCoins(guest: PlayerData, account: PlayerData): number {
  const total = account.coins + (guest.coins - STARTING_COINS);
  return Math.min(Math.max(total, 0), MAX_COINS);
}

/**
 * Merges the two copies into a new document in canonical key order, never mutating either:
 * progress (level, stars, no-ads) is the union, the balances, lives, settings and name come from
 * the newer copy (M0; the account's copy on an account switch, M11), except the coins on an
 * account switch (M9), the pop-up counters follow M8, the reward progress follows M10, the free
 * undos used are the larger of the two, so a restore never gives them back (M12), `createdAt` is
 * the earlier and `updatedAt` the later of the two.
 */
export function mergePlayerData(
  local: PlayerData,
  cloud: PlayerData,
  mode: MergeMode = 'sync',
): PlayerData {
  const newer = pickNewer(local, cloud, mode);
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    displayName: newer.displayName,
    coins: mode === 'accountSwitch' ? switchCoins(local, cloud) : newer.coins,
    currentLevel: Math.max(local.currentLevel, cloud.currentLevel),
    bestStars: mergeBestStars(local.bestStars, cloud.bestStars),
    lives: newer.lives,
    livesUpdatedAt: newer.livesUpdatedAt,
    settings: newer.settings,
    noAds: local.noAds || cloud.noAds,
    piggyCoins: newer.piggyCoins,
    prompts: mergePrompts(local.prompts, cloud.prompts, newer.prompts),
    rewards: mergeRewards(local.rewards, cloud.rewards, newer.rewards),
    freeUndosUsed: Math.max(local.freeUndosUsed, cloud.freeUndosUsed),
    createdAt: Math.min(local.createdAt, cloud.createdAt),
    updatedAt: Math.max(local.updatedAt, cloud.updatedAt),
  };
}

/**
 * The document as JSON with `updatedAt` left out. Two documents with the same content JSON differ
 * only in when they were last stamped, so neither a merge commit nor a cloud write is needed.
 */
export function playerContentJson(data: PlayerData): string {
  const { updatedAt: _updatedAt, ...content } = data;
  return JSON.stringify(content);
}
