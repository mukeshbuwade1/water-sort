import { type Bottle, type ColourId } from '@/game';

/** A run of one colour: `units` units starting at unit `start` from the bottom. */
export type LiquidRun = { colour: ColourId; units: number; start: number };

/**
 * The first `count` units of `bottle`, bottom to top, grouped into runs of one colour. Each run is
 * drawn as one block, so it shows no seams and gets one light band on top.
 */
export function liquidRuns(bottle: Bottle, count: number): LiquidRun[] {
  const runs: LiquidRun[] = [];
  bottle.slice(0, Math.max(0, count)).forEach((colour, position) => {
    const last = runs.at(-1);
    if (last !== undefined && last.colour === colour) {
      last.units += 1;
    } else {
      runs.push({ colour, units: 1, start: position });
    }
  });
  return runs;
}
