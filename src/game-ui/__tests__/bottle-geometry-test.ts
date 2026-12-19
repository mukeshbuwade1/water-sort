import {
  getBottleGeometry,
  getTubeShape,
  TUBE_STOPPER,
  TUBE_WIDTH,
} from '@/game-ui/bottle-geometry';
import { BOTTLE_ASPECT, MIN_BOTTLE_ASPECT } from '@/game-ui/constants';

describe('getTubeShape', () => {
  it('draws the tall tube on a 64-unit-wide box', () => {
    const shape = getTubeShape(BOTTLE_ASPECT);
    expect(TUBE_WIDTH).toBe(64);
    expect(shape.height).toBe(236.8);
    expect(shape.viewBox).toBe('0 0 64 236.8');
    expect(shape.outerPath).toBe('M6.5 13V208.8A25.5 25.5 0 0 0 57.5 208.8V13');
    expect(shape.wellBottom).toBe(232.8);
  });

  it('draws the shortest tube with shorter sides and the same base', () => {
    const shape = getTubeShape(MIN_BOTTLE_ASPECT);
    expect(shape.height).toBe(172.8);
    expect(shape.outerPath).toBe('M6.5 13V144.8A25.5 25.5 0 0 0 57.5 144.8V13');
    expect(shape.wellBottom).toBe(168.8);
  });

  it('holds the aspect to the range the layout uses', () => {
    expect(getTubeShape(9).height).toBe(getTubeShape(BOTTLE_ASPECT).height);
    expect(getTubeShape(1).height).toBe(getTubeShape(MIN_BOTTLE_ASPECT).height);
    expect(getTubeShape(Number.NaN).height).toBe(getTubeShape(BOTTLE_ASPECT).height);
  });

  it('has paths with round numbers only, whatever the aspect', () => {
    for (const aspect of [2.7, 2.7651234, 3.1415926, 3.7]) {
      const { outerPath, highlights } = getTubeShape(aspect);
      for (const path of [outerPath, highlights.streak, highlights.line]) {
        expect(path).not.toMatch(/\d\.\d{3,}/);
      }
    }
  });
});

describe('getBottleGeometry', () => {
  it('scales the tall tube for a 64pt bottle of capacity 4', () => {
    const geometry = getBottleGeometry(64, 236.8, 4);
    expect(geometry.width).toBe(64);
    expect(geometry.height).toBeCloseTo(236.8);
    expect(geometry.scale).toBe(1);
    expect(geometry.rim).toBe(3);
    expect(geometry.well).toEqual({
      left: 8,
      top: 13,
      width: 48,
      height: expect.closeTo(219.8, 5),
      bottomRadius: 24,
    });
    expect(geometry.liquid.unitHeight).toBeCloseTo(50.45);
    expect(geometry.surface).toBeCloseTo(11.52);
    expect(geometry.cap).toEqual({ width: 66, height: 16, centerY: 5 });
  });

  it('scales every size with the width', () => {
    const geometry = getBottleGeometry(32, 118.4, 4);
    expect(geometry.scale).toBe(0.5);
    expect(geometry.height).toBeCloseTo(118.4);
    expect(geometry.rim).toBe(1.5);
    expect(geometry.well.width).toBe(24);
    expect(geometry.liquid.unitHeight).toBeCloseTo(25.225);
    expect(geometry.surface).toBeCloseTo(5.76);
    expect(geometry.cap.width).toBe(TUBE_STOPPER.width / 2);
  });

  it('gives a shorter tube a shorter well and shorter units, at the same width', () => {
    const geometry = getBottleGeometry(64, 172.8, 4);
    expect(geometry.height).toBeCloseTo(172.8);
    expect(geometry.well.width).toBe(48);
    expect(geometry.well.height).toBeCloseTo(155.8);
    expect(geometry.liquid.unitHeight).toBeCloseTo(34.45);
  });

  it('draws the tall tube, with no NaN, before the board is measured', () => {
    const geometry = getBottleGeometry(0, 0, 4);
    expect(geometry.shape.height).toBe(236.8);
    expect(geometry.height).toBe(0);
    expect(geometry.liquid.unitHeight).toBe(0);
  });

  it('fits a full bottle and its surface oval inside the well', () => {
    for (const aspect of [MIN_BOTTLE_ASPECT, 3.2, BOTTLE_ASPECT]) {
      for (const width of [27, 43, 55, 80]) {
        const { well, liquid, surface } = getBottleGeometry(width, width * aspect, 4);
        expect(4 * liquid.unitHeight + surface / 2).toBeLessThan(well.height);
      }
    }
  });

  it('keeps a full bottle the same height whatever the capacity', () => {
    const four = getBottleGeometry(50, 185, 4).liquid.unitHeight * 4;
    const five = getBottleGeometry(50, 185, 5).liquid.unitHeight * 5;
    expect(five).toBeCloseTo(four);
  });
});
