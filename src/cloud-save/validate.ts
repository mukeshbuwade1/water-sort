import { type CloudFields, isFieldExpected, readCount, readTime } from '@/cloud-save/cloud-fields';
import { readCloudRewards } from '@/cloud-save/validate-rewards';
import { MAX_COINS } from '@/player/coins';
import { FIRST_LEVEL } from '@/player/defaults';
import { normalizeDisplayName } from '@/player/display-name';
import { MAX_FREE_UNDOS } from '@/player/free-undos';
import { MAX_LIVES } from '@/player/lives';
import { isNewerSchema, isPlainObject, readBestStars } from '@/player/migrate';
import {
  copyPrompts,
  MAX_PROMPT_SHOWS,
  MAX_PROMPT_WINS,
  type PlayerPrompts,
} from '@/player/prompts';
import {
  CURRENT_SCHEMA_VERSION,
  type PlayerData,
  type PlayerSettings,
  type SettingKey,
} from '@/player/types';
import { MAX_LEVEL } from '@/utils/level';

/**
 * Reads the cloud copy of the player document, which is untrusted. Pure: no Firebase, React or
 * React Native, and it shares the local loader's rules (`@/player/migrate`). Unlike the loader, an
 * out-of-range number is ignored rather than clamped, so a bad cloud value never replaces a good
 * local one. `rewards` is read by `validate-rewards.ts`.
 */

/** Every player field the cloud copy carries, apart from `schemaVersion`. */
export type CloudPlayerField = Exclude<keyof PlayerData, 'schemaVersion'>;

/**
 * - `newer`: the cloud copy comes from a newer schema, so it must not be merged.
 * - `ok`: `data` holds each valid cloud field, and local's value for each field listed in
 *   `ignoredFields` (bad, missing or out of range), in canonical order.
 */
export type CloudReadResult =
  | { status: 'newer' }
  | { status: 'ok'; data: PlayerData; ignoredFields: readonly CloudPlayerField[] };

/** Canonical order, as in `createDefaultPlayerData`. */
const ALL_FIELDS: readonly CloudPlayerField[] = [
  'displayName',
  'coins',
  'currentLevel',
  'bestStars',
  'lives',
  'livesUpdatedAt',
  'settings',
  'noAds',
  'piggyCoins',
  'prompts',
  'rewards',
  'freeUndosUsed',
  'createdAt',
  'updatedAt',
];

const SETTING_KEYS: readonly SettingKey[] = ['sound', 'music', 'vibration'];

/** The cloud value when it is valid (not null); otherwise lists the field and uses local's value. */
function pick<T>(
  field: CloudPlayerField,
  value: T | null,
  localValue: T,
  ignored: CloudPlayerField[],
): T {
  if (value === null) {
    ignored.push(field);
    return localValue;
  }
  return value;
}

/** Valid entries only; the field is listed when it is not a plain object or any entry was dropped. */
function readCloudBestStars(
  value: unknown,
  local: PlayerData,
  ignored: CloudPlayerField[],
): PlayerData['bestStars'] {
  if (!isPlainObject(value)) {
    ignored.push('bestStars');
    return local.bestStars;
  }
  const bestStars = readBestStars(value);
  if (Object.keys(bestStars).length !== Object.keys(value).length) {
    ignored.push('bestStars');
  }
  return bestStars;
}

/** `lives` and `livesUpdatedAt` are one pair: if either is bad, both come from local. */
function readCloudLives(
  raw: CloudFields,
  local: PlayerData,
  now: number,
  ignored: CloudPlayerField[],
): Pick<PlayerData, 'lives' | 'livesUpdatedAt'> {
  const lives = readCount(raw.lives, 0, MAX_LIVES);
  const livesUpdatedAt = readTime(raw.livesUpdatedAt);
  if (lives === null || livesUpdatedAt === null) {
    ignored.push('lives', 'livesUpdatedAt');
    return { lives: local.lives, livesUpdatedAt: local.livesUpdatedAt };
  }
  // A future time only restarts the regeneration clock, so it is clamped, as the local loader does.
  return { lives, livesUpdatedAt: Math.min(livesUpdatedAt, now) };
}

/** Each setting on its own: a missing or non-boolean key takes local's value. */
function readCloudSettings(
  value: unknown,
  local: PlayerData['settings'],
  ignored: CloudPlayerField[],
): PlayerData['settings'] {
  if (!isPlainObject(value)) {
    ignored.push('settings');
    return local;
  }
  let usedLocal = false;
  const settings: PlayerSettings = { ...local };
  for (const key of SETTING_KEYS) {
    const setting = value[key];
    if (typeof setting === 'boolean') {
      settings[key] = setting;
    } else {
      usedLocal = true;
    }
  }
  if (usedLocal) {
    ignored.push('settings');
  }
  return { sound: settings.sound, music: settings.music, vibration: settings.vibration };
}

/** The first schema whose documents carry `prompts`. */
const PROMPTS_SCHEMA_VERSION = 2;

type PromptCounter = Exclude<keyof PlayerPrompts, 'rateDone'>;

/** Each counter's largest valid value, in canonical order. */
const PROMPT_COUNTER_MAX: Readonly<Record<PromptCounter, number>> = {
  wins: MAX_PROMPT_WINS,
  signInShown: MAX_PROMPT_SHOWS,
  signInLastLevel: MAX_LEVEL,
  rateShown: MAX_PROMPT_SHOWS,
  rateDueWin: MAX_PROMPT_WINS,
};

const PROMPT_COUNTERS = Object.keys(PROMPT_COUNTER_MAX) as readonly PromptCounter[];

/**
 * Each counter on its own: an invalid one takes local's value (never clamped), and the field is
 * listed. A non-object `prompts` takes local's whole value, and so does a schema 1 copy without
 * one, which is not listed.
 */
function readCloudPrompts(
  raw: CloudFields,
  local: PlayerData['prompts'],
  ignored: CloudPlayerField[],
): PlayerData['prompts'] {
  // An older cloud copy (schema 1) has no `prompts`: that is expected, not invalid.
  if (!isFieldExpected(raw, 'prompts', PROMPTS_SCHEMA_VERSION)) {
    return local;
  }
  const value = raw.prompts;
  if (!isPlainObject(value)) {
    ignored.push('prompts');
    return local;
  }
  const prompts = copyPrompts(local);
  let usedLocal = false;
  for (const key of PROMPT_COUNTERS) {
    const count = readCount(value[key], 0, PROMPT_COUNTER_MAX[key]);
    if (count === null) {
      usedLocal = true;
    } else {
      prompts[key] = count;
    }
  }
  if (typeof value.rateDone === 'boolean') {
    prompts.rateDone = value.rateDone;
  } else {
    usedLocal = true;
  }
  if (usedLocal) {
    ignored.push('prompts');
  }
  return prompts;
}

/** The first schema whose documents carry `freeUndosUsed`. */
const FREE_UNDOS_SCHEMA_VERSION = 4;

/** The free undos used; an older copy (schema 3 or below) without one takes local's, unlisted. */
function readCloudFreeUndosUsed(
  raw: CloudFields,
  local: number,
  ignored: CloudPlayerField[],
): number {
  if (!isFieldExpected(raw, 'freeUndosUsed', FREE_UNDOS_SCHEMA_VERSION)) {
    return local;
  }
  return pick('freeUndosUsed', readCount(raw.freeUndosUsed, 0, MAX_FREE_UNDOS), local, ignored);
}

function readFields(raw: CloudFields, local: PlayerData, now: number): CloudReadResult {
  const ignored: CloudPlayerField[] = [];
  // Read in canonical order, so `ignored` is in canonical order too.
  const displayName = pick(
    'displayName',
    normalizeDisplayName(raw.displayName),
    local.displayName,
    ignored,
  );
  const coins = pick('coins', readCount(raw.coins, 0, MAX_COINS), local.coins, ignored);
  const currentLevel = pick(
    'currentLevel',
    readCount(raw.currentLevel, FIRST_LEVEL, MAX_LEVEL),
    local.currentLevel,
    ignored,
  );
  const bestStars = readCloudBestStars(raw.bestStars, local, ignored);
  const lives = readCloudLives(raw, local, now, ignored);
  const settings = readCloudSettings(raw.settings, local.settings, ignored);
  const noAds = pick(
    'noAds',
    typeof raw.noAds === 'boolean' ? raw.noAds : null,
    local.noAds,
    ignored,
  );
  const piggyCoins = pick(
    'piggyCoins',
    readCount(raw.piggyCoins, 0, MAX_COINS),
    local.piggyCoins,
    ignored,
  );
  const prompts = readCloudPrompts(raw, local.prompts, ignored);
  const rewards = readCloudRewards(raw, local.rewards);
  if (rewards.isIgnored) {
    ignored.push('rewards');
  }
  const freeUndosUsed = readCloudFreeUndosUsed(raw, local.freeUndosUsed, ignored);
  const createdAt = pick('createdAt', readTime(raw.createdAt), local.createdAt, ignored);
  const updatedAt = pick('updatedAt', readTime(raw.updatedAt), local.updatedAt, ignored);
  const data: PlayerData = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    displayName,
    coins,
    currentLevel,
    bestStars,
    lives: lives.lives,
    livesUpdatedAt: lives.livesUpdatedAt,
    settings,
    noAds,
    piggyCoins,
    prompts,
    rewards: rewards.rewards,
    freeUndosUsed,
    createdAt,
    updatedAt,
  };
  return { status: 'ok', data, ignoredFields: ignored };
}

/** Nothing usable came from the cloud: local's document, with every field listed. */
function allFieldsFromLocal(local: PlayerData): CloudReadResult {
  const data: PlayerData = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    displayName: local.displayName,
    coins: local.coins,
    currentLevel: local.currentLevel,
    bestStars: local.bestStars,
    lives: local.lives,
    livesUpdatedAt: local.livesUpdatedAt,
    settings: local.settings,
    noAds: local.noAds,
    piggyCoins: local.piggyCoins,
    prompts: local.prompts,
    rewards: local.rewards,
    freeUndosUsed: local.freeUndosUsed,
    createdAt: local.createdAt,
    updatedAt: local.updatedAt,
  };
  return { status: 'ok', data, ignoredFields: ALL_FIELDS };
}

/**
 * Reads the raw cloud document (`snapshot.data()`) field by field against `local`. Unknown keys,
 * such as `serverUpdatedAt`, are dropped. It never throws.
 */
export function readCloudPlayerData(raw: unknown, local: PlayerData, now: number): CloudReadResult {
  if (!isPlainObject(raw)) {
    return allFieldsFromLocal(local);
  }
  try {
    if (isNewerSchema(raw.schemaVersion)) {
      return { status: 'newer' };
    }
    return readFields(raw, local, now);
  } catch {
    // Only an exotic object (a throwing getter or proxy) gets here; treat it as unreadable.
    return allFieldsFromLocal(local);
  }
}
