import { BOTTLE_ASPECT } from '@/game-ui/constants';

/**
 * The Candy Glass flask is drawn on a box `FLASK_WIDTH` units wide and `FLASK_HEIGHT` tall: a lip
 * on top, a narrow neck, round shoulders, straight sides and a round base. The glass is
 * `RIM_UNITS` thick. Liquid only ever fills the well: the inside below the shoulders.
 */
export const FLASK_WIDTH = 64;
export const FLASK_HEIGHT = round2(FLASK_WIDTH * BOTTLE_ASPECT);

/** `value` rounded to 2 decimals, so path strings carry no floating-point noise. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

const RIM_UNITS = 3;
const OUTER_BOTTOM = round2(FLASK_HEIGHT - 1.5);
const OUTER_RADIUS = 27;
/** Where the straight sides meet the round base, inside and out. */
const BASE_TOP = round2(OUTER_BOTTOM - OUTER_RADIUS);
const INNER_RADIUS = OUTER_RADIUS - RIM_UNITS;
const WELL = { left: 8, top: 54, right: 56, bottom: round2(BASE_TOP + INNER_RADIUS) } as const;
/** The top of a full bottle's liquid, leaving some empty glass below the shoulders. */
const FULL_TOP = 68;

/** The flask's outer edge, in flask units. */
export const FLASK_OUTER_PATH = [
  'M23 7V26',
  'C23 33 5 37 5 53',
  `V${BASE_TOP}`,
  `A${OUTER_RADIUS} ${OUTER_RADIUS} 0 0 0 59 ${BASE_TOP}`,
  'V53',
  'C59 37 41 33 41 26',
  'V7Z',
].join('');

/** The soft reflections over the glass, in flask units: a long streak, a shoulder glint, a line. */
export const FLASK_HIGHLIGHTS = {
  streak: `M13 62C11.5 90 11.5 118 14 ${round2(BASE_TOP + 3)}`,
  shoulder: 'M15 51c2-3 5-5 8-6.5',
  line: `M52 79V${round2(BASE_TOP - 8)}`,
} as const;

/** The lip and the gold stopper of a completed bottle, in flask units. */
export const FLASK_LIP = { x: 18.5, y: 1, width: 27, height: 9, radius: 4.5 } as const;
export const FLASK_STOPPER = {
  x: 15,
  y: -3.5,
  width: 34,
  height: 14,
  radius: 7,
  edge: 2.5,
} as const;

/** Every measurement needed to draw one bottle. Sizes are in points unless they say units. */
export type BottleGeometry = {
  width: number;
  height: number;
  /** Points per flask unit. */
  scale: number;
  /** Width of the glass outline. */
  rim: number;
  /** The well the liquid fills: the inside below the shoulders, with a round base. */
  well: { left: number; top: number; width: number; height: number; bottomRadius: number };
  /** The height of one unit of liquid. */
  liquid: { unitHeight: number };
  /** Height of the light band along the top of each colour and of the liquid's surface. */
  band: number;
  /** The gold stopper: its size and the height of its centre (negative is above the box). */
  cap: { width: number; height: number; centerY: number };
};

/**
 * The flask for a bottle `width` points wide holding `capacity` units. Everything scales with the
 * width; the full liquid's top stays at the same place whatever the capacity.
 */
export function getBottleGeometry(width: number, capacity: number): BottleGeometry {
  const scale = width / FLASK_WIDTH;
  return {
    width,
    height: FLASK_HEIGHT * scale,
    scale,
    rim: RIM_UNITS * scale,
    well: {
      left: WELL.left * scale,
      top: WELL.top * scale,
      width: (WELL.right - WELL.left) * scale,
      height: (WELL.bottom - WELL.top) * scale,
      bottomRadius: INNER_RADIUS * scale,
    },
    liquid: { unitHeight: ((WELL.bottom - FULL_TOP) / capacity) * scale },
    band: Math.max(1, RIM_UNITS * scale),
    cap: {
      width: FLASK_STOPPER.width * scale,
      height: FLASK_STOPPER.height * scale,
      centerY: (FLASK_STOPPER.y + FLASK_STOPPER.height / 2) * scale,
    },
  };
}
