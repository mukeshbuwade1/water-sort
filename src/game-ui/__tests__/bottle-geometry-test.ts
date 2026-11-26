import { getBottleGeometry } from '@/game-ui/bottle-geometry';

describe('getBottleGeometry', () => {
  it('scales the silhouette for a 50pt bottle of capacity 4', () => {
    const geometry = getBottleGeometry(50, 4);
    expect(geometry.width).toBe(50);
    expect(geometry.rim).toBe(3);
    expect(geometry.height).toBeCloseTo(135);
    expect(geometry.lip.width).toBeCloseTo(34);
    expect(geometry.lip.height).toBeCloseTo(7);
    expect(geometry.lip.radius).toBeCloseTo(3.5);
    expect(geometry.neck.width).toBeCloseTo(25);
    expect(geometry.neck.height).toBeCloseTo(9);
    expect(geometry.body.width).toBeCloseTo(50);
    expect(geometry.body.height).toBeCloseTo(119);
    expect(geometry.body.topRadius).toBeCloseTo(15);
    expect(geometry.body.bottomRadius).toBeCloseTo(16);
    expect(geometry.liquid.headroom).toBeCloseTo(15);
    expect(geometry.liquid.unitHeight).toBeCloseTo(24.5);
    expect(geometry.meniscus).toBe(2);
    expect(geometry.highlight.left).toBeCloseTo(5);
    expect(geometry.highlight.top).toBeCloseTo(12.5);
    expect(geometry.highlight.width).toBe(4);
    expect(geometry.highlight.height).toBeCloseTo(47.5);
    expect(geometry.cap.width).toBeCloseTo(40);
    expect(geometry.cap.height).toBeCloseTo(12);
    expect(geometry.cap.radius).toBeCloseTo(3.5);
    expect(geometry.cap.border).toBe(2);
  });

  it('stacks lip, neck and body to the full height', () => {
    const { height, lip, neck, body } = getBottleGeometry(43, 4);
    expect(lip.height + neck.height + body.height).toBeCloseTo(height);
  });

  it('fits capacity units and the headroom inside the rim', () => {
    const { body, rim, liquid } = getBottleGeometry(55, 4);
    expect(4 * liquid.unitHeight + liquid.headroom + 2 * rim).toBeCloseTo(body.height);
  });

  it('rounds the rim with a minimum of 2', () => {
    expect(getBottleGeometry(43, 4).rim).toBe(3);
    expect(getBottleGeometry(27, 4).rim).toBe(2);
    expect(getBottleGeometry(10, 4).rim).toBe(2);
  });
});
