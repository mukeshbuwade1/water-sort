import { pour } from '@/game';
import { findHintMove, hintLabelSuffix, hintRoleFor } from '@/game-ui/hint';

describe('findHintMove', () => {
  it('returns the first pour of a solution, and that pour is legal', () => {
    const bottles = [[1, 2], [2, 1], []];
    const move = findHintMove(bottles, 2);
    expect(move).not.toBeNull();
    expect(move === null ? null : pour(bottles, move.from, move.to, 2)).not.toBeNull();
  });

  it('returns null on a solved board', () => {
    expect(findHintMove([[1, 1], [2, 2], []], 2)).toBeNull();
  });

  it('returns null when no sequence of pours wins', () => {
    // Every bottle is full, and no top matches another bottle's free space.
    expect(
      findHintMove(
        [
          [1, 2],
          [2, 1],
        ],
        2,
      ),
    ).toBeNull();
  });
});

describe('hintRoleFor and hintLabelSuffix', () => {
  const hint = { from: 2, to: 0 };

  it.each([
    [2, 'from', ', hint: pour from this bottle'],
    [0, 'to', ', hint: pour into this bottle'],
    [1, null, ''],
  ] as const)('bottle %i is %s', (index, role, suffix) => {
    expect(hintRoleFor(hint, index)).toBe(role);
    expect(hintLabelSuffix(role)).toBe(suffix);
  });

  it('gives no role without a hint', () => {
    expect(hintRoleFor(null, 0)).toBeNull();
  });
});
