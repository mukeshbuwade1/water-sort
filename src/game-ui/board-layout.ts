import {
  BOTTLE_ASPECT,
  BOTTLE_GAP_RATIO,
  LIFT_DISTANCE,
  MAX_BOTTLE_WIDTH,
  MAX_BOTTLES_PER_ROW,
  MIN_BOTTLE_ASPECT,
  MIN_TOUCH_BOTTLE_WIDTH,
  ROW_GAP,
} from '@/game-ui/constants';

/** Where every bottle sits on the board, in points relative to the board's top-left corner. */
export type BoardLayout = {
  bottleWidth: number;
  bottleHeight: number;
  /** Width of one touch cell: the bottle plus its share of the gaps on both sides. */
  cellWidth: number;
  /** Bottles per row, top to bottom. */
  rows: readonly number[];
  /** Top-left corner of each bottle's touch cell, in board order. */
  slots: readonly { x: number; y: number }[];
};

/**
 * Splits `count` bottles into balanced rows of at most `MAX_BOTTLES_PER_ROW`. Rows get the same
 * base size; the extras go to the middle row first (odd row count and odd extras), then in pairs
 * to the outer rows working inward, and a single leftover goes to the topmost row without one.
 */
export function computeRows(count: number): number[] {
  if (!Number.isInteger(count) || count <= 0) {
    return [];
  }
  const rowCount = Math.ceil(count / MAX_BOTTLES_PER_ROW);
  const base = Math.floor(count / rowCount);
  let extra = count - base * rowCount;
  const rows = new Array<number>(rowCount).fill(base);
  if (rowCount % 2 === 1 && extra % 2 === 1) {
    rows[(rowCount - 1) / 2] += 1;
    extra -= 1;
  }
  for (let outer = 0; extra >= 2; outer += 1) {
    rows[outer] += 1;
    rows[rowCount - 1 - outer] += 1;
    extra -= 2;
  }
  if (extra === 1) {
    const row = rows.indexOf(base);
    rows[row] += 1;
  }
  return rows;
}

/**
 * The bottle size for `rowCount` rows in the area. The bottle is as wide as a full row allows, as
 * a tall tube (`BOTTLE_ASPECT`) when the rows are tall enough. When they are not, the tall tube
 * gets narrower, but only down to `MIN_TOUCH_BOTTLE_WIDTH`; from there the tube gets shorter
 * instead, so every cell stays a touch target wide. Only once it reaches `MIN_BOTTLE_ASPECT` does
 * it get narrower again. The width is floored to whole points; the height fills what is left.
 */
function bottleSize(
  rowCount: number,
  width: number,
  height: number,
): { bottleWidth: number; bottleHeight: number } {
  const fitWidth = Math.min(
    width / (MAX_BOTTLES_PER_ROW * (1 + BOTTLE_GAP_RATIO)),
    MAX_BOTTLE_WIDTH,
  );
  const rowHeight = (height - LIFT_DISTANCE - (rowCount - 1) * ROW_GAP) / rowCount;
  const tallWidth = Math.min(fitWidth, rowHeight / BOTTLE_ASPECT);
  const wanted = Math.max(tallWidth, Math.min(fitWidth, MIN_TOUCH_BOTTLE_WIDTH));
  const bottleWidth = Math.floor(Math.min(wanted, rowHeight / MIN_BOTTLE_ASPECT));
  if (!(bottleWidth >= 1)) {
    return { bottleWidth: 0, bottleHeight: 0 };
  }
  return {
    bottleWidth,
    bottleHeight: bottleWidth * Math.min(BOTTLE_ASPECT, rowHeight / bottleWidth),
  };
}

/**
 * Lays out `count` bottles in centred rows inside `area`. The bottle width always assumes a full
 * row of `MAX_BOTTLES_PER_ROW`, so every level on a device shows the same bottle size unless the
 * height limits it; then the tube narrows or shortens as `bottleSize` says. `LIFT_DISTANCE` is
 * reserved above the top row so a lifted bottle stays inside the board. An empty or too-small area
 * gives zero sizes and no slots.
 */
export function computeBoardLayout(
  count: number,
  area: { width: number; height: number },
): BoardLayout {
  const rows = computeRows(count);
  const { width, height } = area;
  const empty: BoardLayout = { bottleWidth: 0, bottleHeight: 0, cellWidth: 0, rows, slots: [] };
  if (rows.length === 0 || !(width > 0) || !(height > 0)) {
    return empty;
  }
  const { bottleWidth, bottleHeight } = bottleSize(rows.length, width, height);
  if (bottleWidth === 0) {
    return empty;
  }
  const cellWidth = bottleWidth * (1 + BOTTLE_GAP_RATIO);
  const blockHeight = rows.length * bottleHeight + (rows.length - 1) * ROW_GAP;
  const firstY = LIFT_DISTANCE + (height - LIFT_DISTANCE - blockHeight) / 2;
  const slots: { x: number; y: number }[] = [];
  rows.forEach((inRow, row) => {
    const startX = (width - inRow * cellWidth) / 2;
    const y = firstY + row * (bottleHeight + ROW_GAP);
    for (let column = 0; column < inRow; column += 1) {
      slots.push({ x: startX + column * cellWidth, y });
    }
  });
  return { bottleWidth, bottleHeight, cellWidth, rows, slots };
}
