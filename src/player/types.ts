import { type PlayerPrompts } from '@/player/prompts';
import { type PlayerRewards } from '@/player/rewards';

/**
 * The player document: everything the game keeps about one player on this device. It is plain JSON
 * (numbers, strings, booleans and plain objects only), so it survives a JSON round trip unchanged
 * and can later be synced to a server as is. Timestamps are integer epoch milliseconds.
 */

/** Version written into every saved document. Raise it together with a migration step. */
export const CURRENT_SCHEMA_VERSION = 4;

/** Stars earned on a completed level. */
export type StarRating = 1 | 2 | 3;

export type PlayerSettings = { sound: boolean; music: boolean; vibration: boolean };

export type SettingKey = keyof PlayerSettings;

/** Fields are listed in the canonical order that saved documents use. */
export type PlayerData = {
  readonly schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  readonly displayName: string;
  readonly coins: number;
  /** Highest unlocked level. */
  readonly currentLevel: number;
  /** Best stars per completed level, keyed by the level number as a decimal string. */
  readonly bestStars: Readonly<Record<string, StarRating>>;
  /** Lives as of `livesUpdatedAt`; regeneration since then is computed, not stored. */
  readonly lives: number;
  readonly livesUpdatedAt: number;
  readonly settings: Readonly<PlayerSettings>;
  readonly noAds: boolean;
  readonly piggyCoins: number;
  /** The between-level pop-up counters (schema 2); see `@/player/prompts`. */
  readonly prompts: Readonly<PlayerPrompts>;
  /** The daily reward, win streak and level chest progress (schema 3); see `@/player/rewards`. */
  readonly rewards: Readonly<PlayerRewards>;
  /**
   * Free undos this player has used, ever (schema 4). The free allowance is per player, not per
   * level or attempt; see `@/player/free-undos`.
   */
  readonly freeUndosUsed: number;
  readonly createdAt: number;
  readonly updatedAt: number;
};
