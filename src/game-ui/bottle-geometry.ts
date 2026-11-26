import { BOTTLE_ASPECT } from '@/game-ui/constants';

/** Every measurement needed to draw one bottle, in points. */
export type BottleGeometry = {
  width: number;
  height: number;
  /** Width of the white outline on the lip, neck and body. */
  rim: number;
  lip: { width: number; height: number; radius: number };
  neck: { width: number; height: number };
  body: { width: number; height: number; topRadius: number; bottomRadius: number };
  /** Empty glass kept above a full bottle, and the height of one unit of liquid. */
  liquid: { headroom: number; unitHeight: number };
  /** Height of the light line along the top of the liquid. */
  meniscus: number;
  /** The soft reflection strip, measured inside the rim. */
  highlight: { left: number; top: number; width: number; height: number };
  /** The gold cap shown on a completed bottle. */
  cap: { width: number; height: number; radius: number; border: number };
};

/**
 * The milk-bottle silhouette for a bottle `width` points wide holding `capacity` units: a short
 * lip, a neck, and a body with rounded shoulders and base. Proportions scale with the width; only
 * the hairline sizes (rim, meniscus, highlight width, cap border) are rounded, with a minimum.
 */
export function getBottleGeometry(width: number, capacity: number): BottleGeometry {
  const height = width * BOTTLE_ASPECT;
  const rim = Math.max(2, Math.round(width * 0.06));
  const lip = { width: width * 0.68, height: width * 0.14, radius: width * 0.07 };
  const neck = { width: width * 0.5, height: width * 0.18 };
  const bodyHeight = height - lip.height - neck.height;
  const headroom = width * 0.3;
  return {
    width,
    height,
    rim,
    lip,
    neck,
    body: {
      width,
      height: bodyHeight,
      topRadius: width * 0.3,
      bottomRadius: width * 0.32,
    },
    liquid: { headroom, unitHeight: (bodyHeight - 2 * rim - headroom) / capacity },
    meniscus: Math.max(1, Math.round(width * 0.03)),
    highlight: {
      left: width * 0.1,
      top: width * 0.25,
      width: Math.max(2, Math.round(width * 0.08)),
      height: width * 0.95,
    },
    cap: {
      width: width * 0.8,
      height: width * 0.24,
      radius: width * 0.07,
      border: Math.max(1, Math.round(width * 0.04)),
    },
  };
}
