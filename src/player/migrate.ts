import { MAX_COINS, STARTING_COINS } from '@/player/coins';
import { createDefaultPlayerData, DEFAULT_SETTINGS, FIRST_LEVEL } from '@/player/defaults';
import { generateDisplayName, normalizeDisplayName } from '@/player/display-name';
import { MAX_FREE_UNDOS } from '@/player/free-undos';
import { MAX_LIVES } from '@/player/lives';
import { isStarRating } from '@/player/progress';
import {
  DEFAULT_PROMPTS,
  MAX_PROMPT_SHOWS,
  MAX_PROMPT_WINS,
  type PlayerPrompts,
} from '@/player/prompts';
import {
  DAILY_REWARD_DAYS,
  DEFAULT_REWARDS,
  MAX_WIN_STREAK,
  type PlayerRewards,
} from '@/player/rewards';
import {
  CURRENT_SCHEMA_VERSION,
  type PlayerData,
  type PlayerSettings,
  type StarRating,
} from '@/player/types';
import { MAX_LEVEL, parseLevelParam } from '@/utils/level';
import { isLocalDateString } from '@/utils/local-date';

/**
 * - `current`: the stored JSON was already a clean, current document.
 * - `missing`: nothing was stored.
 * - `corrupt`: the stored value was not JSON, or not a JSON object.
 * - `repaired`: an older or partly invalid document; every valid field was kept.
 * - `newer`: a document from a newer schema, read best-effort.
 */
export type StoredPlayerStatus = 'current' | 'missing' | 'corrupt' | 'repaired' | 'newer';

export type ParsedPlayerData = { data: PlayerData; status: StoredPlayerStatus };

type PlainObject = Readonly<Record<string, unknown>>;

const EMPTY_OBJECT: PlainObject = {};

export function isPlainObject(value: unknown): value is PlainObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** A finite number, floored and clamped to `min`..`max`; anything else gives `fallback`. */
function readCount(value: unknown, min: number, max: number, fallback: number): number {
  if (!isFiniteNumber(value)) {
    return fallback;
  }
  return Math.min(Math.max(Math.floor(value), min), max);
}

/** A finite epoch time of at least 0, floored; anything else gives `fallback`. */
function readTimestamp(value: unknown, fallback: number): number {
  return isFiniteNumber(value) && value >= 0 ? Math.floor(value) : fallback;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * Keeps only canonical level keys ("1" to "9999") with a valid star rating. That also drops keys
 * such as `__proto__` and caps the map at MAX_LEVEL entries.
 */
export function readBestStars(value: unknown): Record<string, StarRating> {
  const bestStars: Record<string, StarRating> = {};
  if (!isPlainObject(value)) {
    return bestStars;
  }
  for (const [key, stars] of Object.entries(value)) {
    if (parseLevelParam(key) !== null && isStarRating(stars)) {
      bestStars[key] = stars;
    }
  }
  return bestStars;
}

function readSettings(value: unknown): PlayerSettings {
  const source = isPlainObject(value) ? value : EMPTY_OBJECT;
  return {
    sound: readBoolean(source.sound, DEFAULT_SETTINGS.sound),
    music: readBoolean(source.music, DEFAULT_SETTINGS.music),
    vibration: readBoolean(source.vibration, DEFAULT_SETTINGS.vibration),
  };
}

/**
 * The pop-up counters field by field: each number is clamped like the other counts and `rateDone`
 * must be a boolean; anything invalid (or a missing `prompts`, as in schema 1) takes the default.
 */
function readPrompts(value: unknown): PlayerPrompts {
  const source = isPlainObject(value) ? value : EMPTY_OBJECT;
  return {
    wins: readCount(source.wins, 0, MAX_PROMPT_WINS, DEFAULT_PROMPTS.wins),
    signInShown: readCount(source.signInShown, 0, MAX_PROMPT_SHOWS, DEFAULT_PROMPTS.signInShown),
    signInLastLevel: readCount(
      source.signInLastLevel,
      0,
      MAX_LEVEL,
      DEFAULT_PROMPTS.signInLastLevel,
    ),
    rateShown: readCount(source.rateShown, 0, MAX_PROMPT_SHOWS, DEFAULT_PROMPTS.rateShown),
    rateDueWin: readCount(source.rateDueWin, 0, MAX_PROMPT_WINS, DEFAULT_PROMPTS.rateDueWin),
    rateDone: readBoolean(source.rateDone, DEFAULT_PROMPTS.rateDone),
  };
}

/**
 * The reward progress field by field: each number is clamped like the other counts, an invalid date
 * gives null, and `bestWinStreak` is raised to `winStreak` when lower. Anything invalid (or a missing
 * `rewards`, as in schemas 1 and 2) takes the default; unknown keys are dropped.
 */
function readRewards(value: unknown): PlayerRewards {
  const source = isPlainObject(value) ? value : EMPTY_OBJECT;
  const date = source.dailyLastClaimDate;
  const winStreak = readCount(source.winStreak, 0, MAX_WIN_STREAK, DEFAULT_REWARDS.winStreak);
  const bestWinStreak = readCount(
    source.bestWinStreak,
    0,
    MAX_WIN_STREAK,
    DEFAULT_REWARDS.bestWinStreak,
  );
  return {
    dailyNextDay: readCount(
      source.dailyNextDay,
      0,
      DAILY_REWARD_DAYS - 1,
      DEFAULT_REWARDS.dailyNextDay,
    ),
    dailyLastClaimDate: isLocalDateString(date) ? date : null,
    winStreak,
    bestWinStreak: Math.max(bestWinStreak, winStreak),
    chestLevel: readCount(source.chestLevel, 0, MAX_LEVEL, DEFAULT_REWARDS.chestLevel),
  };
}

/** Builds a valid document in canonical key order, keeping each valid field and dropping the rest. */
function applyFieldRules(source: PlainObject, now: number, random: () => number): PlayerData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    displayName: normalizeDisplayName(source.displayName) ?? generateDisplayName(random),
    coins: readCount(source.coins, 0, MAX_COINS, STARTING_COINS),
    currentLevel: readCount(source.currentLevel, FIRST_LEVEL, MAX_LEVEL, FIRST_LEVEL),
    bestStars: readBestStars(source.bestStars),
    lives: readCount(source.lives, 0, MAX_LIVES, MAX_LIVES),
    livesUpdatedAt: Math.min(readTimestamp(source.livesUpdatedAt, now), now),
    settings: readSettings(source.settings),
    noAds: readBoolean(source.noAds, false),
    piggyCoins: readCount(source.piggyCoins, 0, MAX_COINS, 0),
    prompts: readPrompts(source.prompts),
    rewards: readRewards(source.rewards),
    freeUndosUsed: readCount(source.freeUndosUsed, 0, MAX_FREE_UNDOS, 0),
    createdAt: readTimestamp(source.createdAt, now),
    updatedAt: readTimestamp(source.updatedAt, now),
  };
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

export function isNewerSchema(schemaVersion: unknown): boolean {
  return isFiniteNumber(schemaVersion) && schemaVersion > CURRENT_SCHEMA_VERSION;
}

/**
 * Turns the stored JSON (or null when nothing is stored) into a valid player document and says
 * what was found. It never throws: unreadable input gives a fresh default document.
 */
export function parseStoredPlayerData(
  json: string | null,
  now: number,
  random: () => number,
): ParsedPlayerData {
  if (json === null) {
    return { data: createDefaultPlayerData(now, random), status: 'missing' };
  }
  const parsed = parseJson(json);
  if (!isPlainObject(parsed)) {
    return { data: createDefaultPlayerData(now, random), status: 'corrupt' };
  }
  const data = applyFieldRules(parsed, now, random);
  if (isNewerSchema(parsed.schemaVersion)) {
    return { data, status: 'newer' };
  }
  return { data, status: JSON.stringify(data) === json ? 'current' : 'repaired' };
}
