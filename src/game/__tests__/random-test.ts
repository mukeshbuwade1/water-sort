import { levelSeed, mulberry32 } from '../random';

describe('mulberry32', () => {
  it('matches the reference outputs for seed 1', () => {
    const rng = mulberry32(1);
    expect(rng()).toBe(0.6270739405881613);
    expect(rng()).toBe(0.002735721180215478);
    expect(rng()).toBe(0.5274470399599522);
  });

  it('stays in [0, 1) over 10 000 calls', () => {
    const rng = mulberry32(123456789);
    let outside = 0;
    for (let call = 0; call < 10_000; call += 1) {
      const value = rng();
      if (!(value >= 0 && value < 1)) {
        outside += 1;
      }
    }
    expect(outside).toBe(0);
  });

  it('gives the same sequence for the same seed', () => {
    const first = mulberry32(42);
    const second = mulberry32(42);
    const a = Array.from({ length: 100 }, () => first());
    const b = Array.from({ length: 100 }, () => second());
    expect(a).toEqual(b);
  });
});

describe('levelSeed', () => {
  it('matches the reference vectors', () => {
    expect(levelSeed(1, 0)).toBe(857305552);
    expect(levelSeed(1, 1)).toBe(2300179481);
    expect(levelSeed(2, 0)).toBe(706246470);
    expect(levelSeed(1000, 0)).toBe(841788874);
  });

  it('returns unsigned 32-bit integers', () => {
    for (let level = 1; level <= 100; level += 1) {
      const seed = levelSeed(level, 0);
      expect(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff).toBe(true);
    }
  });

  it("keeps level n's retry seeds apart from level n + 1's seeds", () => {
    const collisions: string[] = [];
    for (let level = 1; level <= 100; level += 1) {
      for (let attempt = 0; attempt <= 3; attempt += 1) {
        if (levelSeed(level, attempt + 1) === levelSeed(level + 1, attempt)) {
          collisions.push(`${String(level)}/${String(attempt)}`);
        }
      }
    }
    expect(collisions).toEqual([]);
  });
});
