import { type PlayerPrompts } from '@/player/prompts';
import { CURRENT_SCHEMA_VERSION, type PlayerData, type StarRating } from '@/player/types';

/**
 * The one merge policy for the local and cloud copies of the player document. Pure: no Firebase,
 * React or React Native, so it is unit-tested on its own.
 */

type BestStars = PlayerData['bestStars'];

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
 * Merges the two copies into a new document in canonical key order, never mutating either:
 * progress (level, stars, no-ads) is the union, the balances, lives, settings and name come from
 * the newer copy (M0), the pop-up counters follow M8, `createdAt` is the earlier and `updatedAt`
 * the later of the two.
 */
export function mergePlayerData(local: PlayerData, cloud: PlayerData): PlayerData {
  const newer = isCloudNewer(local, cloud) ? cloud : local;
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    displayName: newer.displayName,
    coins: newer.coins,
    currentLevel: Math.max(local.currentLevel, cloud.currentLevel),
    bestStars: mergeBestStars(local.bestStars, cloud.bestStars),
    lives: newer.lives,
    livesUpdatedAt: newer.livesUpdatedAt,
    settings: newer.settings,
    noAds: local.noAds || cloud.noAds,
    piggyCoins: newer.piggyCoins,
    prompts: mergePrompts(local.prompts, cloud.prompts, newer.prompts),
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
