import { getLevelConfig } from '../tiers';
import type { LevelConfig, Tier } from '../types';

type ConfigRow = [number, Tier, boolean, number, number | null];

const TABLE_T: ConfigRow[] = [
  [1, 'easy', false, 3, null],
  [4, 'easy', false, 3, null],
  [5, 'easy', false, 4, null],
  [9, 'easy', false, 4, null],
  [10, 'medium', true, 6, null],
  [11, 'easy', false, 5, null],
  [15, 'easy', false, 5, null],
  [16, 'medium', false, 6, null],
  [20, 'hard', true, 9, 225],
  [27, 'medium', false, 6, null],
  [28, 'medium', false, 7, null],
  [39, 'medium', false, 7, null],
  [40, 'hard', true, 9, 225],
  [41, 'medium', false, 8, null],
  [50, 'hard', true, 9, 225],
  [51, 'hard', false, 9, 225],
  [60, 'pro', true, 11, 198],
  [75, 'hard', false, 9, 225],
  [76, 'hard', false, 10, 250],
  [99, 'hard', false, 10, 250],
  [100, 'pro', true, 11, 198],
  [101, 'pro', false, 11, 198],
  [150, 'pro', true, 11, 198],
  [151, 'pro', false, 12, 216],
  [1000, 'pro', true, 12, 216],
];

function config([, tier, isBonus, colours, timeLimitSeconds]: ConfigRow): LevelConfig {
  return { tier, isBonus, colours, timeLimitSeconds };
}

describe('Table T', () => {
  it.each(TABLE_T)('level %i is %s (bonus %s), %i colours, %p s', (...row) => {
    expect(getLevelConfig(row[0])).toEqual(config(row));
  });
});

/** Each boundary, as consecutive level numbers with their expected configs. */
const BOUNDARIES: ConfigRow[][] = [
  [
    [4, 'easy', false, 3, null],
    [5, 'easy', false, 4, null],
  ],
  [
    [9, 'easy', false, 4, null],
    [10, 'medium', true, 6, null],
    [11, 'easy', false, 5, null],
  ],
  [
    [15, 'easy', false, 5, null],
    [16, 'medium', false, 6, null],
  ],
  [
    [27, 'medium', false, 6, null],
    [28, 'medium', false, 7, null],
  ],
  [
    [39, 'medium', false, 7, null],
    [40, 'hard', true, 9, 225],
    [41, 'medium', false, 8, null],
  ],
  [
    [50, 'hard', true, 9, 225],
    [51, 'hard', false, 9, 225],
  ],
  [
    [75, 'hard', false, 9, 225],
    [76, 'hard', false, 10, 250],
  ],
  [
    [100, 'pro', true, 11, 198],
    [101, 'pro', false, 11, 198],
  ],
  [
    [150, 'pro', true, 11, 198],
    [151, 'pro', false, 12, 216],
  ],
];

describe('tier boundaries', () => {
  it.each(BOUNDARIES.map((rows) => [rows.map((row) => row[0]).join('/'), rows] as const))(
    '%s',
    (_name, rows) => {
      for (const row of rows) {
        expect(getLevelConfig(row[0])).toEqual(config(row));
      }
    },
  );
});

type Range = { first: number; last: number; tier: Tier; colours: number; perColour: number | null };

/** Base tier, colours and timer seconds per colour by range, as the spec's Table T lists them. */
const RANGES: Range[] = [
  { first: 1, last: 4, tier: 'easy', colours: 3, perColour: null },
  { first: 5, last: 9, tier: 'easy', colours: 4, perColour: null },
  { first: 10, last: 15, tier: 'easy', colours: 5, perColour: null },
  { first: 16, last: 27, tier: 'medium', colours: 6, perColour: null },
  { first: 28, last: 39, tier: 'medium', colours: 7, perColour: null },
  { first: 40, last: 50, tier: 'medium', colours: 8, perColour: null },
  { first: 51, last: 75, tier: 'hard', colours: 9, perColour: 25 },
  { first: 76, last: 100, tier: 'hard', colours: 10, perColour: 25 },
  { first: 101, last: 150, tier: 'pro', colours: 11, perColour: 18 },
  { first: 151, last: 400, tier: 'pro', colours: 12, perColour: 18 },
];

describe('non-bonus levels', () => {
  it.each(RANGES)('levels $first to $last are $tier with $colours colours', (range) => {
    const { first, last, tier, colours, perColour } = range;
    for (let level = first; level <= last; level += 1) {
      if (level % 10 !== 0) {
        expect(getLevelConfig(level)).toEqual({
          tier,
          isBonus: false,
          colours,
          timeLimitSeconds: perColour === null ? null : perColour * colours,
        });
      }
    }
  });
});

describe('bad levels', () => {
  it.each([0, -1, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'throws a RangeError for %p',
    (level) => {
      expect(() => getLevelConfig(level)).toThrow(RangeError);
    },
  );
});
