import { computeBoardLayout } from '@/game-ui/board-layout';
import { POUR_MOUTH_CLEARANCE_RATIO, POUR_TILT_DEG } from '@/game-ui/constants';
import { getPourPose } from '@/game-ui/pour-pose';

const BOARD = { width: 296, height: 428 };
const layout = computeBoardLayout(14, BOARD);

function pose(from: number, to: number) {
  return getPourPose({ from, to, layout, boardWidth: BOARD.width });
}

describe('getPourPose', () => {
  it('lands the rotated mouth just above the target for every pair of bottles', () => {
    const halfHeight = layout.bottleHeight / 2;
    for (let from = 0; from < layout.slots.length; from += 1) {
      for (let to = 0; to < layout.slots.length; to += 1) {
        if (from === to) {
          continue;
        }
        const { translateX, translateY, rotateDeg } = pose(from, to);
        const theta = (rotateDeg * Math.PI) / 180;
        const cx = layout.slots[from].x + layout.cellWidth / 2 + translateX;
        const cy = layout.slots[from].y + layout.bottleHeight / 2 + translateY;
        const mouthX = cx + halfHeight * Math.sin(theta);
        const mouthY = cy - halfHeight * Math.cos(theta);
        const targetX = layout.slots[to].x + layout.cellWidth / 2;
        const targetY = layout.slots[to].y - POUR_MOUTH_CLEARANCE_RATIO * layout.bottleWidth;
        expect(Math.abs(mouthX - targetX)).toBeLessThan(0.01);
        expect(Math.abs(mouthY - targetY)).toBeLessThan(0.01);
        expect(Math.abs(rotateDeg)).toBe(POUR_TILT_DEG);
      }
    }
  });

  it('tilts toward the target', () => {
    expect(pose(0, 1).rotateDeg).toBe(45);
    expect(pose(1, 0).rotateDeg).toBe(-45);
  });

  it('tilts toward the target half of the board when both share a column', () => {
    expect(pose(0, 9).rotateDeg).toBe(-45);
    expect(pose(4, 13).rotateDeg).toBe(45);
  });
});
