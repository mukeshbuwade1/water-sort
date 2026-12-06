/**
 * The Home screen's title art: five Candy Glass flasks fanned behind glossy "WATER" (blue) and
 * "SORT" (gold) lettering, coloured splashes on both sides and a violet LIQUID COLOR ribbon, on a
 * transparent background. `scripts/render-brand.mjs --home-logo` renders it to
 * assets/images/home-logo.png. Liquid colours come from LiquidColors in src/constants/theme.ts and
 * the flask outline from src/game-ui/bottle-geometry.ts.
 */

/** The design space; the PNG is rendered at 1.2 pixels per unit. */
export const HOME_LOGO = { width: 1000, height: 900, scale: 1.2 };

const LIQUID = {
  red: '#E5483B',
  yellow: '#FFEB33',
  blue: '#1477F0',
  lightBlue: '#7FDDFF',
  teal: '#20B2A6',
  orange: '#F28A12',
  green: '#00965A',
  pink: '#F2A6C6',
  purple: '#C29BFF',
};

const INK = '#2A0E5E';
const WHITE = '#FFFFFF';

/** The game's flask (64 units wide), outside and inside edges. */
const FLASK_OUTER = 'M23 7V26C23 33 5 37 5 53V144.3A27 27 0 0 0 59 144.3V53C59 37 41 33 41 26V7Z';
const FLASK_INNER = 'M26 9V27C26 35 8 39 8 54V144.3A24 24 0 0 0 56 144.3V54C56 39 38 35 38 27V9Z';
const FLASK_HEIGHT = 172.8;

/**
 * The five flasks: bottom-centre, tilt and liquid layers (bottom to top, each with the flask-unit
 * height of its top edge). The centre one stands tallest; the outer ones lean out.
 */
const BOTTLES = [
  {
    x: 262,
    y: 575,
    angle: -26,
    layers: [
      [134, LIQUID.teal],
      [98, LIQUID.yellow],
      [62, LIQUID.green],
    ],
  },
  {
    x: 381,
    y: 545,
    angle: -13,
    layers: [
      [136, LIQUID.orange],
      [100, LIQUID.pink],
      [64, LIQUID.purple],
    ],
  },
  {
    x: 500,
    y: 530,
    angle: 0,
    layers: [
      [138, LIQUID.pink],
      [102, LIQUID.lightBlue],
      [66, LIQUID.blue],
    ],
  },
  {
    x: 619,
    y: 545,
    angle: 13,
    layers: [
      [136, LIQUID.purple],
      [100, LIQUID.green],
      [64, LIQUID.yellow],
    ],
  },
  {
    x: 738,
    y: 575,
    angle: 26,
    layers: [
      [134, LIQUID.purple],
      [98, LIQUID.orange],
      [62, LIQUID.red],
    ],
  },
];
const BOTTLE_SCALE = 2.3;

/** A gentle wave across the flask at height `y`, closed down past the base. */
function wave(y, phase) {
  const a = 3.2;
  const up = phase % 2 === 0 ? -a : a;
  return `M-2 ${y} Q6 ${y + up} 14 ${y} T30 ${y} T46 ${y} T62 ${y} T78 ${y} V190 H-2 Z`;
}

function bubbles(seed) {
  const spots = [
    [18, 132, 1.8],
    [40, 120, 1.2],
    [30, 150, 1.5],
    [46, 140, 2],
    [22, 104, 1.1],
  ];
  return spots
    .map(
      ([x, y, r], index) =>
        `<circle cx="${x + ((seed * 7 + index * 3) % 6)}" cy="${y}" r="${r}" fill="${WHITE}" fill-opacity="0.55"/>`,
    )
    .join('');
}

function flask(bottle, index) {
  const clip = `flask-clip-${index}`;
  const layers = bottle.layers
    .map(([top, color], layer) => `<path d="${wave(top, index + layer)}" fill="${color}"/>`)
    .join('');
  const surfaceY = bottle.layers.at(-1)[0];
  return `
    <g transform="translate(${bottle.x} ${bottle.y}) rotate(${bottle.angle}) scale(${BOTTLE_SCALE}) translate(-32 ${-FLASK_HEIGHT})">
      <clipPath id="${clip}"><path d="${FLASK_INNER}"/></clipPath>
      <path d="${FLASK_OUTER}" fill="${WHITE}" fill-opacity="0.18"/>
      <g clip-path="url(#${clip})">
        ${layers}
        <path d="${wave(surfaceY, index + 3)}" fill="none" stroke="${WHITE}" stroke-opacity="0.45" stroke-width="2.2"/>
        ${bubbles(index)}
        <rect x="0" y="0" width="64" height="180" fill="url(#flask-gloss)"/>
      </g>
      <path d="${FLASK_OUTER}" fill="none" stroke="${WHITE}" stroke-opacity="0.95" stroke-width="3" stroke-linejoin="round"/>
      <path d="M13 62C11.5 90 11.5 118 14 147" fill="none" stroke="${WHITE}" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>
      <path d="M15 51c2-3 5-5 8-6.5" fill="none" stroke="${WHITE}" stroke-opacity="0.55" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="18.5" y="1" width="27" height="9" rx="4.5" fill="url(#flask-lip)"/>
    </g>`;
}

/** One splash: a drop with a tail, in `color`, at (x, y), turned `angle` degrees, scaled. */
function splash({ x, y, angle, scale, color, shade }) {
  return `
    <g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
      <path d="M0 -34 C14 -18 24 -2 24 10 A24 24 0 0 1 -24 10 C-24 -2 -14 -18 0 -34 Z" fill="${shade}" transform="translate(0 4)"/>
      <path d="M0 -34 C14 -18 24 -2 24 10 A24 24 0 0 1 -24 10 C-24 -2 -14 -18 0 -34 Z" fill="${color}"/>
      <ellipse cx="-8" cy="4" rx="6" ry="10" transform="rotate(20 -8 4)" fill="${WHITE}" fill-opacity="0.6"/>
    </g>`;
}

const SPLASHES = [
  { x: 92, y: 530, angle: -38, scale: 1.0, color: '#B36BFF', shade: '#6A2FC0' },
  { x: 138, y: 645, angle: -64, scale: 1.45, color: '#FF5FA2', shade: '#B0245F' },
  { x: 182, y: 742, angle: -108, scale: 1.15, color: '#7ED957', shade: '#3C8A1E' },
  { x: 908, y: 530, angle: 38, scale: 1.0, color: '#B36BFF', shade: '#6A2FC0' },
  { x: 862, y: 645, angle: 64, scale: 1.45, color: '#FF5FA2', shade: '#B0245F' },
  { x: 818, y: 742, angle: 108, scale: 1.15, color: '#7ED957', shade: '#3C8A1E' },
];

/**
 * A word drawn in layers from one shared `<text>`: a dark 3D base, a dark outline, a white rim, the
 * gradient face and a shine over its top half.
 */
function word({ id, text, y, size, rotate, face, outline, base }) {
  const top = y - size * 0.72;
  return `
    <defs>
      <text id="${id}" x="500" y="${y}" font-size="${size}" text-anchor="middle" letter-spacing="6" rotate="${rotate}">${text}</text>
      <linearGradient id="${id}-face" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${y + 6}">
        <stop offset="0" stop-color="${face[0]}"/>
        <stop offset="0.5" stop-color="${face[1]}"/>
        <stop offset="1" stop-color="${face[2]}"/>
      </linearGradient>
      <linearGradient id="${id}-shine" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${y}">
        <stop offset="0" stop-color="${WHITE}" stop-opacity="0.75"/>
        <stop offset="0.42" stop-color="${WHITE}" stop-opacity="0.12"/>
        <stop offset="0.43" stop-color="${WHITE}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <use href="#${id}" transform="translate(0 18)" fill="${base}" stroke="${base}" stroke-width="36" stroke-linejoin="round"/>
    <use href="#${id}" fill="${outline}" stroke="${outline}" stroke-width="36" stroke-linejoin="round"/>
    <use href="#${id}" fill="${WHITE}" stroke="${WHITE}" stroke-width="16" stroke-linejoin="round"/>
    <use href="#${id}" fill="url(#${id}-face)"/>
    <use href="#${id}" fill="url(#${id}-shine)"/>`;
}

function ribbon() {
  return `
    <defs>
      <linearGradient id="ribbon-face" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#A57BFF"/>
        <stop offset="1" stop-color="#6A35E0"/>
      </linearGradient>
      <path id="ribbon-line" d="M170 832 Q500 796 830 832"/>
    </defs>
    <path d="M232 786 L132 800 L170 836 L132 874 L240 868 Z" fill="#4B1FA8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M768 786 L868 800 L830 836 L868 874 L760 868 Z" fill="#4B1FA8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M200 770 Q500 730 800 770 L790 868 Q500 830 210 868 Z" fill="url(#ribbon-face)" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M222 784 Q500 748 778 784" fill="none" stroke="${WHITE}" stroke-opacity="0.35" stroke-width="6" stroke-linecap="round"/>
    <text font-size="66" letter-spacing="4" fill="${WHITE}" stroke="${INK}" stroke-width="12" stroke-linejoin="round" paint-order="stroke">
      <textPath href="#ribbon-line" startOffset="50%" text-anchor="middle">LIQUID COLOR</textPath>
    </text>`;
}

/** The whole title art as an SVG element, `pixelWidth` pixels wide. */
export function homeLogoSvg({ fontFamily, pixelWidth = HOME_LOGO.width * HOME_LOGO.scale }) {
  const { width, height } = HOME_LOGO;
  const pixelHeight = Math.round((pixelWidth * height) / width);
  return `
<svg xmlns="http://www.w3.org/2000/svg" width="${pixelWidth}" height="${pixelHeight}" viewBox="0 0 ${width} ${height}" font-family="${fontFamily}">
  <defs>
    <radialGradient id="glow" cx="0.5" cy="0.55" r="0.5">
      <stop offset="0" stop-color="#B79CF2" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#B79CF2" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="flask-gloss" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${WHITE}" stop-opacity="0.38"/>
      <stop offset="0.35" stop-color="${WHITE}" stop-opacity="0"/>
      <stop offset="0.75" stop-color="#12062E" stop-opacity="0"/>
      <stop offset="1" stop-color="#12062E" stop-opacity="0.32"/>
    </linearGradient>
    <linearGradient id="flask-lip" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${WHITE}"/>
      <stop offset="1" stop-color="#D9CCFF"/>
    </linearGradient>
  </defs>
  <ellipse cx="500" cy="520" rx="480" ry="400" fill="url(#glow)"/>
  ${BOTTLES.map(flask).join('')}
  ${SPLASHES.map(splash).join('')}
  ${word({
    id: 'water',
    text: 'WATER',
    y: 560,
    size: 215,
    rotate: '-7 4 -4 5 -6',
    face: ['#D2F7FF', '#4FC3FF', '#1468E0'],
    outline: '#123E9E',
    base: '#0B2A70',
  })}
  ${word({
    id: 'sort',
    text: 'SORT',
    y: 748,
    size: 215,
    rotate: '5 -5 6 -4',
    face: ['#FFF7B8', '#FFC61F', '#FF850A'],
    outline: '#8C3B00',
    base: '#5E2700',
  })}
  ${ribbon()}
</svg>`;
}
