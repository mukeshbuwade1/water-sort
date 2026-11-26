/** A liquid colour: an integer from 0 to `MAX_COLOURS - 1`, and the index into `LiquidColors`. */
export type ColourId = number;

/** One bottle's liquid units, listed bottom to top. */
export type Bottle = readonly ColourId[];

/** Every bottle on the board, in board order. */
export type Bottles = readonly Bottle[];

/** A pour from bottle index `from` into bottle index `to`. */
export type Move = { from: number; to: number };

/** The board after a pour, and how many units moved. */
export type PourResult = { bottles: Bottles; moved: number };

/** Difficulty tier, from easiest to hardest. */
export type Tier = 'easy' | 'medium' | 'hard' | 'pro';

/** Difficulty settings for a level number. `timeLimitSeconds` is null for untimed levels. */
export type LevelConfig = {
  tier: Tier;
  isBonus: boolean;
  colours: number;
  timeLimitSeconds: number | null;
};

/** A generated, solvable level: its settings plus the starting layout. */
export type Level = {
  level: number;
  tier: Tier;
  isBonus: boolean;
  colours: number;
  capacity: number;
  bottles: Bottles;
  timeLimitSeconds: number | null;
};
