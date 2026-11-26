/**
 * The standard mulberry32 generator. Each call returns a float in [0, 1). It uses only 32-bit
 * integer operations and a division by 2^32, so Hermes, JavaScriptCore and V8 give the same
 * sequence for the same seed.
 */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The seed for one generation attempt of a level, as an unsigned 32-bit integer. The mixing keeps
 * level n's retry seeds apart from level n + 1's seeds.
 */
export function levelSeed(level: number, attempt: number): number {
  let h = Math.imul(level, 0x9e3779b1) ^ Math.imul(attempt + 1, 0x85ebca77);
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}
