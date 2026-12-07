import { liquidRuns } from '@/game-ui/liquid-runs';

describe('liquidRuns', () => {
  it('is empty for an empty bottle or a count of 0 or less', () => {
    expect(liquidRuns([], 4)).toEqual([]);
    expect(liquidRuns([1, 2], 0)).toEqual([]);
    expect(liquidRuns([1, 2], -1)).toEqual([]);
  });

  it('groups neighbouring units of one colour, bottom to top', () => {
    expect(liquidRuns([1, 0, 0, 2], 4)).toEqual([
      { colour: 1, units: 1, start: 0 },
      { colour: 0, units: 2, start: 1 },
      { colour: 2, units: 1, start: 3 },
    ]);
  });

  it('keeps separate runs of a colour that comes back', () => {
    expect(liquidRuns([2, 0, 2, 0], 4).map((run) => run.start)).toEqual([0, 1, 2, 3]);
  });

  it('makes one run for a complete bottle', () => {
    expect(liquidRuns([3, 3, 3, 3], 4)).toEqual([{ colour: 3, units: 4, start: 0 }]);
  });

  it('only counts the first `count` units', () => {
    expect(liquidRuns([1, 1, 2, 2], 3)).toEqual([
      { colour: 1, units: 2, start: 0 },
      { colour: 2, units: 1, start: 2 },
    ]);
  });
});
