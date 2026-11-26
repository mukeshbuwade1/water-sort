/**
 * Board layout and motion constants for the game screen. Pure values only: no React Native, so the
 * layout and pour maths can be unit-tested in Node.
 */
import { Spacing } from '@/constants/theme';

/** Most bottles in one row. The bottle width always assumes a full row, so sizes stay steady. */
export const MAX_BOTTLES_PER_ROW = 5;

/** Bottle height divided by bottle width. */
export const BOTTLE_ASPECT = 2.7;

/** Horizontal gap between bottles, as a fraction of the bottle width (split across both sides). */
export const BOTTLE_GAP_RATIO = 0.3;

/** Widest a bottle gets, in points, so tablets and wide web windows do not show giant bottles. */
export const MAX_BOTTLE_WIDTH = 72;

/** How far a selected bottle rises, in points. The board reserves this much above the top row. */
export const LIFT_DISTANCE = 20;

/** Vertical gap between rows: room for a lifted bottle plus a small margin. */
export const ROW_GAP = LIFT_DISTANCE + Spacing.two;

/** Spring for lifting and lowering a bottle. */
export const LIFT_SPRING = { dampingRatio: 0.6, duration: 300 } as const;

/** How far a pouring bottle tilts toward its target, in degrees. */
export const POUR_TILT_DEG = 45;

/** Gap between the pouring bottle's mouth and the target's top, as a fraction of the bottle width. */
export const POUR_MOUTH_CLEARANCE_RATIO = 0.1;

/** Time for the source bottle to fly to its pour pose. */
export const POUR_MOVE_MS = 180;

/** Time the source holds its pose while the liquid moves across. */
export const POUR_TRANSFER_MS = 240;

/** Time for the source bottle to fly back to its slot. */
export const POUR_RETURN_MS = 180;

/** Length of one animated pour; input stays locked for exactly this long. */
export const POUR_DURATION_MS = POUR_MOVE_MS + POUR_TRANSFER_MS + POUR_RETURN_MS;

/** Horizontal travel of each step of the invalid-move shake, in points. */
export const SHAKE_DISTANCE = 6;

/** Duration of each of the five shake steps. */
export const SHAKE_STEP_MS = 50;

/** How long the red invalid-move outline stays fully visible before it fades. */
export const INVALID_FLASH_MS = 400;

/** Length of the sparkle burst on a completed bottle. */
export const SPARKLE_MS = 700;
