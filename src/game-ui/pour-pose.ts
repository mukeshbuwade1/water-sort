import { type BoardLayout } from '@/game-ui/board-layout';
import { POUR_MOUTH_CLEARANCE_RATIO, POUR_TILT_DEG } from '@/game-ui/constants';

/** The source bottle's transform at the height of a pour, relative to its slot. */
export type PourPose = { translateX: number; translateY: number; rotateDeg: number };

type PourPoseInput = {
  from: number;
  to: number;
  layout: BoardLayout;
  boardWidth: number;
};

/** Below this horizontal distance, in points, two bottles count as being in the same column. */
const SAME_COLUMN_TOLERANCE = 0.5;

function centreOf(layout: BoardLayout, index: number): { x: number; y: number } {
  const slot = layout.slots[index];
  return { x: slot.x + layout.cellWidth / 2, y: slot.y + layout.bottleHeight / 2 };
}

/**
 * Where the source bottle flies to pour into the target. It tilts `POUR_TILT_DEG` toward the
 * target; when both share a column, it tilts toward the half of the board the target is in. It is
 * translated so that, rotated about its centre, its mouth (the top centre of its box) lands just
 * above the target's top centre. This assumes the transform order translateX, translateY, rotate.
 */
export function getPourPose({ from, to, layout, boardWidth }: PourPoseInput): PourPose {
  const source = centreOf(layout, from);
  const target = centreOf(layout, to);
  const dx = target.x - source.x;
  let dir: 1 | -1;
  if (dx > SAME_COLUMN_TOLERANCE) {
    dir = 1;
  } else if (dx < -SAME_COLUMN_TOLERANCE) {
    dir = -1;
  } else {
    dir = target.x >= boardWidth / 2 ? 1 : -1;
  }
  const rotateDeg = dir * POUR_TILT_DEG;
  const theta = (rotateDeg * Math.PI) / 180;
  const halfHeight = layout.bottleHeight / 2;
  const mouthX = target.x;
  const mouthY = layout.slots[to].y - POUR_MOUTH_CLEARANCE_RATIO * layout.bottleWidth;
  return {
    translateX: mouthX - source.x - halfHeight * Math.sin(theta),
    translateY: mouthY - source.y + halfHeight * Math.cos(theta),
    rotateDeg,
  };
}
