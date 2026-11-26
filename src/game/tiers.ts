import {
  BONUS_LEVEL_INTERVAL,
  HARD_SECONDS_PER_COLOUR,
  MAX_COLOURS,
  PRO_SECONDS_PER_COLOUR,
} from './constants';
import type { LevelConfig, Tier } from './types';

/** A run of level numbers, up to and including `maxLevel`, that share a base tier and colour count. */
type TierStep = { readonly maxLevel: number; readonly tier: Tier; readonly colours: number };

const TOP_STEP: TierStep = { maxLevel: Infinity, tier: 'pro', colours: MAX_COLOURS };

/** Base tier and colour count by level number, in ascending order. */
const TIER_STEPS: readonly TierStep[] = [
  { maxLevel: 4, tier: 'easy', colours: 3 },
  { maxLevel: 9, tier: 'easy', colours: 4 },
  { maxLevel: 15, tier: 'easy', colours: 5 },
  { maxLevel: 27, tier: 'medium', colours: 6 },
  { maxLevel: 39, tier: 'medium', colours: 7 },
  { maxLevel: 50, tier: 'medium', colours: 8 },
  { maxLevel: 75, tier: 'hard', colours: 9 },
  { maxLevel: 100, tier: 'hard', colours: 10 },
  { maxLevel: 150, tier: 'pro', colours: 11 },
  TOP_STEP,
];

/** Tiers from easiest to hardest; a bonus level moves one step along. */
const TIER_ORDER: readonly Tier[] = ['easy', 'medium', 'hard', 'pro'];

/** The colour count a bonus level takes when it is promoted into a tier. */
const TIER_MIN_COLOURS: Readonly<Record<Tier, number>> = {
  easy: 3,
  medium: 6,
  hard: 9,
  pro: 11,
};

/** Timer seconds per colour, or null for an untimed tier. */
const SECONDS_PER_COLOUR: Readonly<Record<Tier, number | null>> = {
  easy: null,
  medium: null,
  hard: HARD_SECONDS_PER_COLOUR,
  pro: PRO_SECONDS_PER_COLOUR,
};

function baseStep(level: number): TierStep {
  return TIER_STEPS.find((step) => level <= step.maxLevel) ?? TOP_STEP;
}

function promote(tier: Tier): Tier {
  const index = Math.min(TIER_ORDER.indexOf(tier) + 1, TIER_ORDER.length - 1);
  return TIER_ORDER[index];
}

/**
 * The tier, bonus flag, colour count and time limit for a level number. Every
 * `BONUS_LEVEL_INTERVAL`th level is a bonus level, promoted one tier with that tier's minimum
 * colour count; a Pro bonus level stays Pro and keeps its colour count.
 *
 * @throws RangeError when `level` is not a safe integer of at least 1.
 */
export function getLevelConfig(level: number): LevelConfig {
  if (!Number.isSafeInteger(level) || level < 1) {
    throw new RangeError(`level must be a safe integer of at least 1, got ${String(level)}`);
  }
  const base = baseStep(level);
  const isBonus = level % BONUS_LEVEL_INTERVAL === 0;
  const tier = isBonus ? promote(base.tier) : base.tier;
  const colours = tier === base.tier ? base.colours : TIER_MIN_COLOURS[tier];
  const perColour = SECONDS_PER_COLOUR[tier];
  return {
    tier,
    isBonus,
    colours,
    timeLimitSeconds: perColour === null ? null : perColour * colours,
  };
}
