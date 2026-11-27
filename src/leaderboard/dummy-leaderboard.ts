/**
 * A made-up leaderboard that stands in until the online one exists: 25 fixed nicknames plus the
 * player at a random rank from 1st to 5th. Levels are built outwards from the player's level, so
 * higher ranks always have higher levels and the order looks believable.
 *
 * Pure: no React, clock, storage or `Math.random`. Randomness comes in through `random`, so the
 * same values always give the same board.
 */
import { mulberry32 } from '@/game';
import { type LeaderboardRow } from '@/leaderboard/types';

/** The dummy players, top to bottom. Made-up, 9 to 12 letters, valid display names. */
export const DUMMY_PLAYER_NAMES = [
  'AquaQueen',
  'BubbleBoss',
  'PourMaster',
  'SplashKing',
  'DropDuchess',
  'TideTamer',
  'FizzWizard',
  'WaveRider',
  'JellyJuggler',
  'PuddleJumper',
  'RippleRascal',
  'SodaSorcerer',
  'MintMixer',
  'SlurpHero',
  'LagoonLegend',
  'CoralCrafter',
  'FrostFlask',
  'TwistyTubes',
  'NeonNectar',
  'GlassGuru',
  'SyrupSprite',
  'DrizzleDash',
  'MangoMarvel',
  'VialViking',
  'PotionPilot',
] as const;

export const DUMMY_PLAYER_COUNT = 25;
/** The dummies plus the player. */
export const LEADERBOARD_SIZE = 26;
export const PLAYER_RANK_MIN = 1;
export const PLAYER_RANK_MAX = 5;
/** Each rank above the player is this many levels above the rank below it. */
export const LEVEL_GAP_ABOVE_MIN = 1;
export const LEVEL_GAP_ABOVE_MAX = 3;
/** Each rank below the player is 0 to this many levels below the rank above it (never below 1). */
export const LEVEL_GAP_BELOW_MAX = 2;

export type DummyLeaderboardInput = {
  playerName: string;
  playerLevel: number;
  /** Returns floats in [0, 1); called exactly `LEADERBOARD_SIZE` times per build. */
  random: () => number;
};

/**
 * An integer from `min` to `max` from the next `random()` value. Values outside [0, 1) are
 * clamped to the ends, and a non-finite value counts as 0.
 */
function pick(random: () => number, min: number, max: number): number {
  const value = random();
  const u = Number.isFinite(value) ? value : 0;
  const span = max - min;
  return min + Math.min(Math.max(Math.floor(u * (span + 1)), 0), span);
}

/** The player's level as a whole number of at least 1; non-finite input counts as 1. */
function cleanLevel(level: number): number {
  return Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
}

/**
 * Every rank's level. The player's rank is the first draw; then each rank above the player, nearest
 * first, adds 1 to 3 levels, and each rank below, nearest first, drops 0 to 2 levels (to at least 1).
 */
function buildLevels(
  random: () => number,
  playerLevel: number,
): { rank: number; levels: number[] } {
  const rank = pick(random, PLAYER_RANK_MIN, PLAYER_RANK_MAX);
  const levels = new Array<number>(LEADERBOARD_SIZE).fill(playerLevel);
  for (let index = rank - 2; index >= 0; index -= 1) {
    levels[index] = levels[index + 1] + pick(random, LEVEL_GAP_ABOVE_MIN, LEVEL_GAP_ABOVE_MAX);
  }
  for (let index = rank; index < LEADERBOARD_SIZE; index += 1) {
    levels[index] = Math.max(1, levels[index - 1] - pick(random, 0, LEVEL_GAP_BELOW_MAX));
  }
  return { rank, levels };
}

/**
 * The 26-row board: the player at rank 1 to 5 with their own name and level, and the dummies in
 * `DUMMY_PLAYER_NAMES` order in the other ranks.
 */
export function buildDummyLeaderboard({
  playerName,
  playerLevel,
  random,
}: DummyLeaderboardInput): readonly LeaderboardRow[] {
  const { rank: playerRank, levels } = buildLevels(random, cleanLevel(playerLevel));
  let dummyIndex = 0;
  return levels.map((level, index) => {
    const rank = index + 1;
    if (rank === playerRank) {
      return { rank, name: playerName, level, isPlayer: true };
    }
    const name = DUMMY_PLAYER_NAMES[dummyIndex];
    dummyIndex += 1;
    return { rank, name, level, isPlayer: false };
  });
}

/** The board for one seed, using a fresh mulberry32 generator for every call. */
export function buildSeededLeaderboard({
  playerName,
  playerLevel,
  seed,
}: {
  playerName: string;
  playerLevel: number;
  seed: number;
}): readonly LeaderboardRow[] {
  return buildDummyLeaderboard({ playerName, playerLevel, random: mulberry32(seed) });
}
