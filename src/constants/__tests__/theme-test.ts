import { MAX_COLOURS } from '../../game/constants';
import { LiquidColors } from '../theme';

describe('LiquidColors', () => {
  it('has one entry per engine colour', () => {
    expect(LiquidColors).toHaveLength(12);
    expect(LiquidColors).toHaveLength(MAX_COLOURS);
  });

  it('uses six-digit uppercase hex colours', () => {
    for (const { color } of LiquidColors) {
      expect(color).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('has distinct colours', () => {
    expect(new Set(LiquidColors.map(({ color }) => color)).size).toBe(LiquidColors.length);
  });

  it('has distinct names', () => {
    expect(new Set(LiquidColors.map(({ name }) => name)).size).toBe(LiquidColors.length);
  });
});
