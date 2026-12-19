import { BOTTLE_ASPECT, MIN_BOTTLE_ASPECT } from '@/game-ui/constants';

/**
 * The test tube is drawn on a box `TUBE_WIDTH` units wide: a ring lip on top, a little wider than
 * the tube, then straight sides and a round base. The box's height follows the bottle's aspect,
 * which the board layout shortens on cramped boards; the lip stays at the top and the base at the
 * bottom, and only the straight sides change length. The glass is `RIM_UNITS` thick. Liquid fills
 * the well: the whole inside of the tube, below the lip.
 */
export const TUBE_WIDTH = 64;

/** `value` rounded to 2 decimals, so path strings carry no floating-point noise. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const RIM_UNITS = 3;
/** The outline's centre line: its sides, and how far its bottom sits above the box's bottom. */
const OUTER_LEFT = 6.5;
const OUTER_RIGHT = 57.5;
const OUTER_BOTTOM_INSET = 2.5;
const OUTER_RADIUS = (OUTER_RIGHT - OUTER_LEFT) / 2;
/** The ring lip over the top of the tube, in tube units. */
export const TUBE_LIP = { x: 1, y: 1, width: 62, height: 12, radius: 6 } as const;

/**
 * Where the outline's sides start at the top: the lip's bottom edge. The outline has no top edge,
 * so nothing shows through an outline lip.
 */
const OUTER_TOP = TUBE_LIP.y + TUBE_LIP.height;

const INNER_RADIUS = OUTER_RADIUS - RIM_UNITS / 2;
const WELL_LEFT = OUTER_LEFT + RIM_UNITS / 2;
const WELL_RIGHT = OUTER_RIGHT - RIM_UNITS / 2;
const WELL_TOP = TUBE_LIP.y + TUBE_LIP.height;
/** The top of a full tube's liquid, leaving a little empty glass under the lip. */
const FULL_TOP = WELL_TOP + 18;
/** Height of the lighter oval on the liquid's surface, as a fraction of the well's width. */
const SURFACE_RATIO = 0.24;
/** Where the highlights start, below the lip, and how far the right one stops above the base. */
const HIGHLIGHT_TOP = 24;
const LINE_BOTTOM_INSET = 12;

/** The gold stopper of a completed tube, over the lip, in tube units. */
export const TUBE_STOPPER = {
  x: -1,
  y: -3,
  width: 66,
  height: 16,
  radius: 8,
  edge: 2.5,
} as const;

/** The tube's drawing for one height, in tube units. */
export type TubeShape = {
  /** The box's height. */
  height: number;
  viewBox: string;
  /** The outer edge, open at the top under the lip. A fill closes it along the lip's bottom. */
  outerPath: string;
  /** The soft reflections over the glass: a streak on the left, a line on the right. */
  highlights: { streak: string; line: string };
  /** The bottom of the well, inside the round base. */
  wellBottom: number;
};

/**
 * The tube drawn `aspect` times as tall as it is wide, held to the aspects the layout uses. An
 * aspect that is not a number draws the tallest tube.
 */
export function getTubeShape(aspect: number): TubeShape {
  const held = Number.isNaN(aspect)
    ? BOTTLE_ASPECT
    : Math.min(BOTTLE_ASPECT, Math.max(MIN_BOTTLE_ASPECT, aspect));
  const height = round2(TUBE_WIDTH * held);
  const outerBottom = round2(height - OUTER_BOTTOM_INSET);
  const baseTop = round2(outerBottom - OUTER_RADIUS);
  return {
    height,
    viewBox: `0 0 ${TUBE_WIDTH} ${height}`,
    outerPath: [
      `M${OUTER_LEFT} ${OUTER_TOP}`,
      `V${baseTop}`,
      `A${OUTER_RADIUS} ${OUTER_RADIUS} 0 0 0 ${OUTER_RIGHT} ${baseTop}`,
      `V${OUTER_TOP}`,
    ].join(''),
    highlights: {
      streak: `M13 ${HIGHLIGHT_TOP}V${baseTop}`,
      line: `M51 ${HIGHLIGHT_TOP}V${round2(baseTop - LINE_BOTTOM_INSET)}`,
    },
    wellBottom: round2(outerBottom - RIM_UNITS / 2),
  };
}

/** Every measurement needed to draw one bottle. Sizes are in points unless they say units. */
export type BottleGeometry = {
  width: number;
  height: number;
  /** Points per tube unit. */
  scale: number;
  /** The tube's drawing, in tube units. */
  shape: TubeShape;
  /** Width of the glass outline. */
  rim: number;
  /** The well the liquid fills: the inside of the tube below the lip, with a round base. */
  well: { left: number; top: number; width: number; height: number; bottomRadius: number };
  /** The height of one unit of liquid. */
  liquid: { unitHeight: number };
  /** Height of the lighter oval on the liquid's surface. */
  surface: number;
  /** The gold stopper: its size and the height of its centre (negative is above the box). */
  cap: { width: number; height: number; centerY: number };
};

/**
 * The tube for a bottle `width` by `height` points holding `capacity` units. Everything scales
 * with the width; the height only sets how long the straight sides are, and so how tall each unit
 * of liquid is. A full tube's liquid always stops the same distance under the lip, whatever the
 * capacity. With no width yet (an unmeasured board), the tube is drawn at its tallest.
 */
export function getBottleGeometry(width: number, height: number, capacity: number): BottleGeometry {
  const scale = width / TUBE_WIDTH;
  const shape = getTubeShape(width > 0 ? height / width : BOTTLE_ASPECT);
  const wellWidth = (WELL_RIGHT - WELL_LEFT) * scale;
  return {
    width,
    height: shape.height * scale,
    scale,
    shape,
    rim: RIM_UNITS * scale,
    well: {
      left: WELL_LEFT * scale,
      top: WELL_TOP * scale,
      width: wellWidth,
      height: (shape.wellBottom - WELL_TOP) * scale,
      bottomRadius: INNER_RADIUS * scale,
    },
    liquid: { unitHeight: ((shape.wellBottom - FULL_TOP) / capacity) * scale },
    surface: SURFACE_RATIO * wellWidth,
    cap: {
      width: TUBE_STOPPER.width * scale,
      height: TUBE_STOPPER.height * scale,
      centerY: (TUBE_STOPPER.y + TUBE_STOPPER.height / 2) * scale,
    },
  };
}
