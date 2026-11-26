/**
 * The water sort rules engine: pure TypeScript with no React Native, clock or randomness access.
 * Engine modules import each other directly; only callers outside `src/game` use this index.
 */
export type {
  Bottle,
  Bottles,
  ColourId,
  Level,
  LevelConfig,
  Move,
  PourResult,
  Tier,
} from './types';
export * from './constants';
export * from './rules';
export * from './solver';
export * from './random';
export * from './tiers';
export * from './generator';
