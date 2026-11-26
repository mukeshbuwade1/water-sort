/** Units of liquid a full bottle holds. */
export const BOTTLE_CAPACITY = 4;

/** Empty bottles added to every level, after the full ones. */
export const EMPTY_BOTTLE_COUNT = 2;

/** Most colours a level can use; also the number of entries in `LiquidColors`. */
export const MAX_COLOURS = 12;

/** Every level number divisible by this is a bonus level, promoted one tier. */
export const BONUS_LEVEL_INTERVAL = 10;

/** Timer seconds per colour on Hard levels (tunable). */
export const HARD_SECONDS_PER_COLOUR = 25;

/** Timer seconds per colour on Pro levels (tunable). */
export const PRO_SECONDS_PER_COLOUR = 18;

/** Default cap on the states the solver expands before it gives up. */
export const SOLVER_NODE_BUDGET = 5000;

/** Layouts the generator tries for one level before it throws. */
export const MAX_GENERATION_ATTEMPTS = 100;
