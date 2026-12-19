import { Layout } from '@/constants/theme';
import { computeBoardLayout } from '@/game-ui/board-layout';
import {
  BOTTLE_ASPECT,
  BOTTLE_GAP_RATIO,
  LIFT_DISTANCE,
  MIN_BOTTLE_ASPECT,
  MIN_TOUCH_BOTTLE_WIDTH,
  ROW_GAP,
} from '@/game-ui/constants';

const EPSILON = 1e-6;

/** Table B: bottles per row for each count. */
const TABLE_B: [number, number[]][] = [
  [1, [1]],
  [2, [2]],
  [3, [3]],
  [4, [4]],
  [5, [5]],
  [6, [3, 3]],
  [7, [4, 3]],
  [8, [4, 4]],
  [9, [5, 4]],
  [10, [5, 5]],
  [11, [4, 3, 4]],
  [12, [4, 4, 4]],
  [13, [4, 5, 4]],
  [14, [5, 4, 5]],
  [15, [5, 5, 5]],
];

/**
 * Table S: area, count and the expected bottle size. Tall tubes are `BOTTLE_ASPECT` times their
 * width; a shortened tube fills its row's height, (height - lift - row gaps) / rows.
 */
const TABLE_S: {
  width: number;
  height: number;
  count: number;
  bottleWidth: number;
  bottleHeight: number;
}[] = [
  { width: 296, height: 428, count: 14, bottleWidth: 34, bottleHeight: 352 / 3 },
  { width: 296, height: 2000, count: 14, bottleWidth: 45, bottleHeight: 45 * BOTTLE_ASPECT },
  { width: 528, height: 900, count: 14, bottleWidth: 72, bottleHeight: 72 * BOTTLE_ASPECT },
  { width: 296, height: 428, count: 5, bottleWidth: 45, bottleHeight: 45 * BOTTLE_ASPECT },
  { width: 296, height: 428, count: 6, bottleWidth: 45, bottleHeight: 45 * BOTTLE_ASPECT },
  { width: 358, height: 637, count: 14, bottleWidth: 50, bottleHeight: 50 * BOTTLE_ASPECT },
  { width: 296, height: 300, count: 14, bottleWidth: 27, bottleHeight: 224 / 3 },
  { width: 1000, height: 300, count: 15, bottleWidth: 27, bottleHeight: 224 / 3 },
  { width: 0, height: 500, count: 14, bottleWidth: 0, bottleHeight: 0 },
];

const AREAS = TABLE_S.map(({ width, height }) => ({ width, height }));
const COUNTS = TABLE_B.map(([count]) => count);

describe('computeBoardLayout rows (Table B)', () => {
  it.each(TABLE_B)('splits %i bottles into %j', (count, rows) => {
    expect(computeBoardLayout(count, { width: 296, height: 428 }).rows).toEqual(rows);
  });

  it('keeps the rows for an empty area', () => {
    expect(computeBoardLayout(14, { width: 0, height: 500 }).rows).toEqual([5, 4, 5]);
  });

  it('has no rows for no bottles', () => {
    expect(computeBoardLayout(0, { width: 296, height: 428 }).rows).toEqual([]);
    expect(computeBoardLayout(-3, { width: 296, height: 428 }).rows).toEqual([]);
  });
});

describe('computeBoardLayout sizing (Table S)', () => {
  it.each(TABLE_S)(
    '$width x $height with $count bottles is $bottleWidth wide',
    ({ width, height, count, bottleWidth, bottleHeight }) => {
      const layout = computeBoardLayout(count, { width, height });
      expect(layout.bottleWidth).toBe(bottleWidth);
      expect(layout.bottleHeight).toBeCloseTo(bottleHeight, 6);
      expect(layout.cellWidth).toBe(bottleWidth * (1 + BOTTLE_GAP_RATIO));
      expect(layout.slots).toHaveLength(bottleWidth === 0 ? 0 : count);
    },
  );

  it('fits 14 bottles plus the Add Bottle slot on a 320pt phone (AC-21)', () => {
    const layout = computeBoardLayout(15, { width: 296, height: 354 });
    expect(layout.rows).toEqual([5, 5, 5]);
    expect(layout.bottleWidth).toBe(34);
    expect(layout.cellWidth).toBeGreaterThanOrEqual(44);
  });

  it('keeps the tall tube while its cells are at least a touch target wide', () => {
    const layout = computeBoardLayout(15, { width: 343, height: 610 });
    expect(layout.bottleWidth).toBe(48);
    expect(layout.bottleHeight).toBeCloseTo(48 * BOTTLE_ASPECT, 6);
  });

  it('shortens the tube instead of letting a cell drop under a touch target', () => {
    expect(MIN_TOUCH_BOTTLE_WIDTH * (1 + BOTTLE_GAP_RATIO)).toBeGreaterThanOrEqual(
      Layout.minTouchTarget,
    );
    const layout = computeBoardLayout(15, { width: 343, height: 440 });
    expect(layout.bottleWidth).toBe(MIN_TOUCH_BOTTLE_WIDTH);
    expect(layout.cellWidth).toBeGreaterThanOrEqual(Layout.minTouchTarget);
    expect(layout.bottleHeight / layout.bottleWidth).toBeLessThan(BOTTLE_ASPECT);
  });

  it('narrows the tube again only once it is at its shortest', () => {
    const area = { width: 296, height: 300 };
    const layout = computeBoardLayout(14, area);
    const rowHeight = (area.height - LIFT_DISTANCE - 2 * ROW_GAP) / 3;
    expect(layout.bottleWidth).toBeLessThan(MIN_TOUCH_BOTTLE_WIDTH);
    expect(layout.bottleWidth).toBe(Math.floor(rowHeight / MIN_BOTTLE_ASPECT));
  });

  it('keeps every tube between its shortest and tallest aspect', () => {
    for (const area of AREAS) {
      for (const count of COUNTS) {
        const { bottleWidth, bottleHeight } = computeBoardLayout(count, area);
        if (bottleWidth === 0) {
          continue;
        }
        expect(bottleHeight / bottleWidth).toBeLessThanOrEqual(BOTTLE_ASPECT + EPSILON);
        expect(bottleHeight / bottleWidth).toBeGreaterThanOrEqual(MIN_BOTTLE_ASPECT - EPSILON);
      }
    }
  });

  it('gives zero sizes and no slots for empty or too-small areas', () => {
    const cases = [
      computeBoardLayout(0, { width: 296, height: 428 }),
      computeBoardLayout(5, { width: 296, height: 0 }),
      computeBoardLayout(5, { width: -10, height: 428 }),
      computeBoardLayout(15, { width: 296, height: 80 }),
    ];
    for (const layout of cases) {
      expect(layout.bottleWidth).toBe(0);
      expect(layout.bottleHeight).toBe(0);
      expect(layout.cellWidth).toBe(0);
      expect(layout.slots).toEqual([]);
    }
  });
});

describe('computeBoardLayout slots', () => {
  it('runs in board order, row by row, left to right', () => {
    const layout = computeBoardLayout(14, { width: 296, height: 428 });
    const firstRowY = layout.slots[0].y;
    expect(layout.slots.slice(0, 5).every((slot) => slot.y === firstRowY)).toBe(true);
    expect(layout.slots[5].y).toBeCloseTo(firstRowY + layout.bottleHeight + ROW_GAP, 6);
    for (let i = 1; i < 5; i += 1) {
      expect(layout.slots[i].x - layout.slots[i - 1].x).toBeCloseTo(layout.cellWidth, 6);
    }
  });

  it('keeps every cell inside the area, below the lift reserve', () => {
    for (const area of AREAS) {
      for (const count of COUNTS) {
        const { slots, cellWidth, bottleHeight } = computeBoardLayout(count, area);
        for (const slot of slots) {
          expect(slot.x).toBeGreaterThanOrEqual(-EPSILON);
          expect(slot.x + cellWidth).toBeLessThanOrEqual(area.width + EPSILON);
          expect(slot.y).toBeGreaterThanOrEqual(LIFT_DISTANCE - EPSILON);
          expect(slot.y + bottleHeight).toBeLessThanOrEqual(area.height + EPSILON);
        }
      }
    }
  });

  it('centres each row and the block of rows', () => {
    for (const area of AREAS) {
      for (const count of COUNTS) {
        const { slots, cellWidth, bottleHeight, rows } = computeBoardLayout(count, area);
        if (slots.length === 0) {
          continue;
        }
        let start = 0;
        for (const inRow of rows) {
          const left = slots[start].x;
          const right = area.width - (slots[start + inRow - 1].x + cellWidth);
          expect(Math.abs(left - right)).toBeLessThan(EPSILON);
          start += inRow;
        }
        const top = slots[0].y - LIFT_DISTANCE;
        const bottom = area.height - (slots[slots.length - 1].y + bottleHeight);
        expect(Math.abs(top - bottom)).toBeLessThan(EPSILON);
      }
    }
  });
});
