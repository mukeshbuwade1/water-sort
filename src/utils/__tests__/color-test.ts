import { lightenHex, mixHex } from '@/utils/color';

describe('mixHex', () => {
  it('returns the ends at 0 and 1', () => {
    expect(mixHex('#9B6BFF', '#5B2FC4', 0)).toBe('#9b6bff');
    expect(mixHex('#9B6BFF', '#5B2FC4', 1)).toBe('#5b2fc4');
  });

  it('blends each channel and rounds', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixHex('#9B6BFF', '#5B2FC4', 0.5)).toBe('#7b4de2');
  });

  it('clamps the amount', () => {
    expect(mixHex('#102030', '#ffffff', -1)).toBe('#102030');
    expect(mixHex('#102030', '#ffffff', 2)).toBe('#ffffff');
  });

  it('keeps leading zeros', () => {
    expect(mixHex('#000000', '#000010', 1)).toBe('#000010');
  });
});

describe('lightenHex', () => {
  it('moves toward white', () => {
    expect(lightenHex('#E5483B', 0)).toBe('#e5483b');
    expect(lightenHex('#000000', 0.25)).toBe('#404040');
  });
});
