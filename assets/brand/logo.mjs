/**
 * The Water Sort: Liquid Color logo, drawn as SVG: a glass bottle pouring red into a bottle of
 * sorted layers, on the game's violet background. `scripts/render-brand.mjs` renders every PNG
 * (app icon, adaptive icon layers, splash, website icons and Play Store graphics) from here.
 * Colours come from src/constants/theme.ts (GameColors and LiquidColors).
 */

export const COLORS = {
  backgroundTop: '#2A1170',
  backgroundBottom: '#5B2FC4',
  glow: '#8B5CF6',
  gold: '#F7C64B',
  red: '#E5483B',
  redDark: '#B8291F',
  yellow: '#FFEB33',
  blue: '#1477F0',
  lightBlue: '#7FDDFF',
  teal: '#20B2A6',
  white: '#FFFFFF',
};

/** The bottle outline in local units: the mouth at (0, 0), the body going down (+y). */
const LIP = { x: -100, y: -10, width: 200, height: 40, rx: 18 };
const BODY = 'M -82 26 L -82 300 A 82 82 0 0 0 82 300 L 82 26 Z';

/** Placement of the two bottles in the 1024-unit design space. */
const RECEIVER = { x: 610, y: 400 };
const POURER = { x: 455, y: 268, angle: 112, scale: 0.86 };

function bottleGlass(id) {
  return `
    <g>
      <path d="${BODY}" fill="${COLORS.white}" fill-opacity="0.16"/>
      <use href="#${id}-liquid"/>
      <path d="M -54 60 L -54 280" stroke="${COLORS.white}" stroke-opacity="0.55" stroke-width="18" stroke-linecap="round"/>
      <path d="${BODY}" fill="none" stroke="${COLORS.white}" stroke-width="16" stroke-linejoin="round"/>
      <rect x="${LIP.x}" y="${LIP.y}" width="${LIP.width}" height="${LIP.height}" rx="${LIP.rx}" fill="${COLORS.white}"/>
    </g>`;
}

/** The receiving bottle's layers, bottom to top, as [top y, colour] in local units. */
const LAYERS = [
  [292, COLORS.blue],
  [204, COLORS.yellow],
  [122, COLORS.red],
];

function receiverLiquid() {
  const bands = LAYERS.map(
    ([top, color], index) =>
      `<rect x="-90" y="${top}" width="180" height="${(index === 0 ? 400 : LAYERS[index - 1][0]) - top}" fill="${color}"/>`,
  ).join('');
  return `
    <g id="receiver-liquid" clip-path="url(#receiver-clip)">
      ${bands}
      <rect x="-90" y="${LAYERS.at(-1)[0]}" width="180" height="14" fill="${COLORS.white}" fill-opacity="0.28"/>
    </g>`;
}

/**
 * The pouring bottle's liquid: everything inside the tilted body below a level line in design
 * space, so its surface stays level while the bottle tilts.
 */
function pourerLiquid(levelY) {
  return `
    <g id="pourer-liquid" clip-path="url(#pourer-clip)">
      <g transform="rotate(${-POURER.angle}) scale(${1 / POURER.scale})">
        <rect x="-2000" y="${levelY - POURER.y}" width="4000" height="4000" fill="${COLORS.red}"/>
      </g>
    </g>`;
}

/** The stream from the pourer's lower lip into the receiver, in design space. */
function stream() {
  return `
    <path d="M 438 352 C 510 330, 585 360, 596 455 L 596 ${RECEIVER.y + LAYERS.at(-1)[0] + 6}"
      fill="none" stroke="${COLORS.red}" stroke-width="34" stroke-linecap="round"/>
    <path d="M 452 344 C 515 330, 575 352, 588 420"
      fill="none" stroke="${COLORS.white}" stroke-opacity="0.35" stroke-width="8" stroke-linecap="round"/>`;
}

function sparkle(x, y, size, opacity = 1) {
  const s = size;
  return `<path transform="translate(${x} ${y})" d="M 0 ${-s} C ${s * 0.12} ${-s * 0.12}, ${s * 0.12} ${-s * 0.12}, ${s} 0 C ${s * 0.12} ${s * 0.12}, ${s * 0.12} ${s * 0.12}, 0 ${s} C ${-s * 0.12} ${s * 0.12}, ${-s * 0.12} ${s * 0.12}, ${-s} 0 C ${-s * 0.12} ${-s * 0.12}, ${-s * 0.12} ${-s * 0.12}, 0 ${-s} Z" fill="${COLORS.gold}" fill-opacity="${opacity}"/>`;
}

/** The two bottles, the stream and the sparkles, in the 1024-unit design space. */
export function logoMark() {
  return `
    <defs>
      <clipPath id="receiver-clip"><path d="${BODY}"/></clipPath>
      <clipPath id="pourer-clip"><path d="${BODY}"/></clipPath>
    </defs>
    <g transform="translate(${POURER.x} ${POURER.y}) rotate(${POURER.angle}) scale(${POURER.scale})">
      ${pourerLiquid(228)}
      ${bottleGlass('pourer')}
    </g>
    ${stream()}
    <g transform="translate(${RECEIVER.x} ${RECEIVER.y})">
      ${receiverLiquid()}
      ${bottleGlass('receiver')}
    </g>
    ${sparkle(760, 300, 34)}
    ${sparkle(800, 380, 18, 0.85)}
    ${sparkle(300, 640, 22, 0.8)}`;
}

/** The violet background with a soft glow behind the bottles. */
export function background() {
  return `
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${COLORS.backgroundTop}"/>
        <stop offset="1" stop-color="${COLORS.backgroundBottom}"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.52" cy="0.5" r="0.5">
        <stop offset="0" stop-color="${COLORS.glow}" stop-opacity="0.85"/>
        <stop offset="1" stop-color="${COLORS.glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#bg)"/>
    <circle cx="530" cy="520" r="470" fill="url(#glow)"/>`;
}

/** The mark's bounds in design space, used to fit it into a target area. */
export const MARK_BOX = { x: 130, y: 95, width: 700, height: 705 };

/** The smallest circle around the mark in design space, used to fit it into the safe zone. */
export const MARK_CIRCLE = { cx: 445, cy: 435, r: 440 };

/** The Android adaptive icon safe zone: a 66-unit circle in the 108-unit canvas. */
const SAFE_ZONE_RADIUS = (1024 * 66) / 108 / 2;

/** How to scale and centre the mark: by its box, or by its circle inside the safe zone. */
function markPlacement(fill, fitSafeZone) {
  if (fitSafeZone) {
    return {
      scale: (SAFE_ZONE_RADIUS * 0.96) / MARK_CIRCLE.r,
      cx: MARK_CIRCLE.cx,
      cy: MARK_CIRCLE.cy,
    };
  }
  return {
    scale: (1024 * fill) / Math.max(MARK_BOX.width, MARK_BOX.height),
    cx: MARK_BOX.x + MARK_BOX.width / 2,
    cy: MARK_BOX.y + MARK_BOX.height / 2,
  };
}

/** The mark placed on the 1024 canvas, painted white when `monochrome`. */
function placedMark({ fill = 0.8, fitSafeZone = false, monochrome = false }) {
  const { scale, cx, cy } = markPlacement(fill, fitSafeZone);
  const mark = `<g transform="translate(512 512) scale(${scale}) translate(${-cx} ${-cy})">${logoMark()}</g>`;
  return monochrome ? `<g filter="url(#mono)">${mark}</g>` : mark;
}

const SAFE_ZONE_OUTLINE = `<circle cx="512" cy="512" r="${SAFE_ZONE_RADIUS}" fill="none" stroke="#00FF88" stroke-width="4" stroke-dasharray="16 10"/>`;

/**
 * An SVG document of `size` pixels: the background (unless `transparent`) and the mark scaled to
 * fill `fill` of the canvas width, centred; with `fitSafeZone`, the mark's circle fills the adaptive
 * icon safe zone instead. `monochrome` paints the mark white for themed icons, `backgroundOnly`
 * leaves the mark out, and `safeZone` outlines the adaptive icon safe zone (for previews only).
 */
export function iconSvg(options = {}) {
  const { size = 1024, transparent = false, backgroundOnly = false, safeZone = false } = options;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    <defs><filter id="mono"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter></defs>
    ${transparent ? '' : background()}
    ${backgroundOnly ? '' : placedMark(options)}
    ${safeZone ? SAFE_ZONE_OUTLINE : ''}
  </svg>`;
}
