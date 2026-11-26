import { coinValueWidthEm, countUpValue } from '@/game-ui/coin-count';

describe('countUpValue (Table C)', () => {
  it.each<[number, number, number, number]>([
    [200, 190, 0, 200],
    [200, 190, 0.5, 195],
    [200, 190, 1, 190],
    [200, 50, 0.5, 125],
    [110, 120, 0.25, 113],
    [200, 50, 1.2, 50],
    [200, 50, -0.5, 200],
    [200, 50, NaN, 200],
  ])('from %i to %i at %d: %i', (from, to, progress, expected) => {
    expect(countUpValue(from, to, progress)).toBe(expected);
  });
});

describe('coinValueWidthEm (Table C)', () => {
  it.each<[string, number]>([
    ['', 0],
    ['0', 0.64],
    ['190', 1.92],
    ['9,999', 2.87],
    ['10K', 1.9],
    ['1M', 1.55],
  ])('%p: %d em', (text, expected) => {
    expect(coinValueWidthEm(text)).toBeCloseTo(expected);
  });
});
