import fs from 'fs';
import path from 'path';

import { canPour, generateLevel, isSolved, pour } from '@/game';

/**
 * The Maestro flow that wins level 1 taps bottles by their screen-reader labels ("Bottle 3: ...").
 * Levels come from a fixed seed, so the taps only work while generateLevel(1) deals the same board.
 * This replays the flow's taps with the game rules, so a generator change fails here, with a clear
 * message, rather than on an emulator.
 */
const FLOW_PATH = path.join(__dirname, '..', '..', '.maestro', 'subflows', 'solve-level-1.yaml');

/** The 0-based bottle index of each `- tapOn: 'Bottle <n>:.*'` step, in order. */
function bottleTaps(flow) {
  return [...flow.matchAll(/^- tapOn: 'Bottle (\d+):\.\*'$/gm)].map(
    (match) => Number(match[1]) - 1,
  );
}

describe('.maestro/subflows/solve-level-1.yaml', () => {
  const flow = fs.readFileSync(FLOW_PATH, 'utf8');
  const taps = bottleTaps(flow);

  it('taps bottles in pairs, one pour per pair', () => {
    expect(taps.length).toBeGreaterThan(0);
    expect(taps.length % 2).toBe(0);
  });

  it('solves level 1 with legal pours only', () => {
    const level = generateLevel(1);
    let bottles = level.bottles;
    for (let step = 0; step < taps.length; step += 2) {
      const [from, to] = [taps[step], taps[step + 1]];
      if (!canPour(bottles, from, to, level.capacity)) {
        throw new Error(
          `Pour ${step / 2 + 1} (bottle ${from + 1} into bottle ${to + 1}) is not legal on level 1. ` +
            'The level generator changed: re-solve level 1 and update the flow.',
        );
      }
      bottles = pour(bottles, from, to, level.capacity).bottles;
    }
    expect(isSolved(bottles, level.capacity)).toBe(true);
  });

  it('lists the five bottles the flow waits for', () => {
    expect(generateLevel(1).bottles).toHaveLength(5);
    expect(flow).toContain("visible: 'Bottle 5:.*'");
  });
});
