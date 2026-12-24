import { STARTING_COINS } from '@/player/coins';
import { generateDisplayName } from '@/player/display-name';
import { MAX_LIVES } from '@/player/lives';
import { copyPrompts, DEFAULT_PROMPTS } from '@/player/prompts';
import { copyRewards, DEFAULT_REWARDS } from '@/player/rewards';
import { CURRENT_SCHEMA_VERSION, type PlayerData, type PlayerSettings } from '@/player/types';

/** The level a new player starts on. */
export const FIRST_LEVEL = 1;

/** Every setting starts on. */
export const DEFAULT_SETTINGS: Readonly<PlayerSettings> = {
  sound: true,
  music: true,
  vibration: true,
};

/** A new player's document, with a generated display name. */
export function createDefaultPlayerData(now: number, random: () => number): PlayerData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    displayName: generateDisplayName(random),
    coins: STARTING_COINS,
    currentLevel: FIRST_LEVEL,
    bestStars: {},
    lives: MAX_LIVES,
    livesUpdatedAt: now,
    settings: { ...DEFAULT_SETTINGS },
    noAds: false,
    piggyCoins: 0,
    prompts: copyPrompts(DEFAULT_PROMPTS),
    rewards: copyRewards(DEFAULT_REWARDS),
    freeUndosUsed: 0,
    createdAt: now,
    updatedAt: now,
  };
}
