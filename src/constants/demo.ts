/** Placeholder player values for Home until player data is stored for real. */
export type DemoPlayer = {
  coins: number;
  lives: number;
  /** Seconds until the next life refills, or null when lives are full. */
  nextLifeInSeconds: number | null;
};

export const DEMO_PLAYER: Readonly<DemoPlayer> = {
  coins: 1250,
  lives: 5,
  nextLifeInSeconds: null,
};
