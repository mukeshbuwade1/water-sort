import {
  FLASK_HEIGHT,
  FLASK_HIGHLIGHTS,
  FLASK_OUTER_PATH,
  FLASK_STOPPER,
  FLASK_WIDTH,
  getBottleGeometry,
} from '@/game-ui/bottle-geometry';

describe('the flask', () => {
  it('is 64 units wide and as tall as the bottle aspect', () => {
    expect(FLASK_WIDTH).toBe(64);
    expect(FLASK_HEIGHT).toBe(172.8);
  });

  it('has an outline path with round numbers only', () => {
    expect(FLASK_OUTER_PATH).toBe(
      'M23 7V26C23 33 5 37 5 53V144.3A27 27 0 0 0 59 144.3V53C59 37 41 33 41 26V7Z',
    );
    for (const path of Object.values(FLASK_HIGHLIGHTS)) {
      expect(path).not.toMatch(/\d\.\d{3,}/);
    }
  });
});

describe('getBottleGeometry', () => {
  it('scales the flask for a 64pt bottle of capacity 4', () => {
    const geometry = getBottleGeometry(64, 4);
    expect(geometry.width).toBe(64);
    expect(geometry.height).toBeCloseTo(172.8);
    expect(geometry.scale).toBe(1);
    expect(geometry.rim).toBe(3);
    expect(geometry.well).toEqual({
      left: 8,
      top: 54,
      width: 48,
      height: expect.closeTo(114.3, 5),
      bottomRadius: 24,
    });
    expect(geometry.liquid.unitHeight).toBeCloseTo(25.075);
    expect(geometry.band).toBe(3);
    expect(geometry.cap).toEqual({ width: 34, height: 14, centerY: 3.5 });
  });

  it('scales every size with the width', () => {
    const geometry = getBottleGeometry(32, 4);
    expect(geometry.scale).toBe(0.5);
    expect(geometry.height).toBeCloseTo(86.4);
    expect(geometry.rim).toBe(1.5);
    expect(geometry.well.width).toBe(24);
    expect(geometry.liquid.unitHeight).toBeCloseTo(12.5375);
    expect(geometry.cap.width).toBe(FLASK_STOPPER.width / 2);
  });

  it('keeps the band at least 1pt', () => {
    expect(getBottleGeometry(16, 4).band).toBe(1);
  });

  it('fits a full bottle inside the well, below the shoulders', () => {
    for (const width of [27, 43, 55, 80]) {
      const { well, liquid } = getBottleGeometry(width, 4);
      expect(4 * liquid.unitHeight).toBeLessThan(well.height);
    }
  });

  it('keeps a full bottle the same height whatever the capacity', () => {
    const four = getBottleGeometry(50, 4).liquid.unitHeight * 4;
    const five = getBottleGeometry(50, 5).liquid.unitHeight * 5;
    expect(five).toBeCloseTo(four);
  });
});
