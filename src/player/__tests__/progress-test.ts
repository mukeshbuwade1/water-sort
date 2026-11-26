import { hasCompletedLevel } from '@/player/progress';

describe('hasCompletedLevel', () => {
  const progress = { bestStars: { '1': 3, '2': 1 } } as const;

  it('is true for a level with a best-stars record', () => {
    expect(hasCompletedLevel(progress, 1)).toBe(true);
    expect(hasCompletedLevel(progress, 2)).toBe(true);
  });

  it('is false for a level never completed', () => {
    expect(hasCompletedLevel(progress, 3)).toBe(false);
    expect(hasCompletedLevel({ bestStars: {} }, 1)).toBe(false);
  });

  it('ignores inherited object keys', () => {
    expect(hasCompletedLevel({ bestStars: {} }, Number.NaN)).toBe(false);
    expect(hasCompletedLevel(progress, 0)).toBe(false);
  });
});
