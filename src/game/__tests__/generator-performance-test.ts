/**
 * AC-18: generating any level from 1 to 1000 takes under 100 ms.
 *
 * How it was measured:
 * - Command: `pnpm test generator-performance` (or `npm test -- generator-performance`).
 * - Method: one Jest process, sequential `generateLevel(n)` calls for n = 1 … 1000, each timed on
 *   its own, after one untimed warm-up call.
 * - Clock: `Date.now()`, because jest-expo's React Native setup replaces `performance.now` with a
 *   mock that wraps `Date.now`, so it has no finer resolution here.
 * - Builder's run (2026-11-26): Node v26.13.1, Jest 30.5.2 with jest-expo 58.0.15, on an Apple
 *   silicon MacBook Pro (M1, 8 cores) under a load average of about 6 from other work. Six runs of
 *   this loop, instrumented to print its numbers, gave a slowest level of 288 in four of them (at
 *   21–26 ms) and 830 or 624 in the others (26–28 ms); the mean was 0.69–0.83 ms per level.
 *   A representative run: slowest level 288 at 25 ms, mean 0.73 ms.
 */
import { generateLevel } from '../generator';

const MAX_MS_PER_LEVEL = 100;
const LAST_LEVEL = 1000;
const TIMEOUT_MS = 60_000;

describe('generateLevel performance', () => {
  it(
    `generates each of levels 1 to ${String(LAST_LEVEL)} in under ${String(MAX_MS_PER_LEVEL)} ms`,
    () => {
      generateLevel(1);
      let slowest = { level: 0, ms: 0 };
      for (let level = 1; level <= LAST_LEVEL; level += 1) {
        const start = Date.now();
        generateLevel(level);
        const ms = Date.now() - start;
        if (ms > slowest.ms) {
          slowest = { level, ms };
        }
      }
      expect(slowest.ms).toBeLessThan(MAX_MS_PER_LEVEL);
    },
    TIMEOUT_MS,
  );
});
