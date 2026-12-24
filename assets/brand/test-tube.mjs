/**
 * A test tube drawn the way the game board draws it (src/components/game/bottle-glass.tsx): a ring
 * lip, a straight glass body with a round base, flat colour bands of equal height with a lighter
 * oval on the liquid's surface, and a gold cap on a completed tube. For store and marketing art.
 */

import { COLORS } from './logo.mjs';

export const TUBE_COLORS = {
  red: '#E5483B',
  yellow: '#FFEB33',
  blue: '#1477F0',
  lightBlue: '#7FDDFF',
  grey: '#6B6B7A',
  brown: '#5C3D1F',
  white: '#F2F2F2',
  teal: '#20B2A6',
  orange: '#F28A12',
  green: '#00965A',
  pink: '#F2A6C6',
  purple: '#C29BFF',
};

const CAPACITY = 4;

/** `hex` mixed `amount` of the way towards white. */
function lighten(hex, amount) {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  const mixed = channels.map((value) => Math.round(value + (255 - value) * amount));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * One tube as an SVG group with its lip's centre at (`x`, `y`). `layers` lists colours from the
 * bottom up (at most four); `complete` adds the gold cap. `id` must be unique in the document.
 */
export function testTube({ id, x, y, width = 80, height = 300, layers = [], complete = false }) {
  const radius = width / 2;
  const body = `M ${-radius} 8 L ${-radius} ${height - radius} A ${radius} ${radius} 0 0 0 ${radius} ${height - radius} L ${radius} 8 Z`;
  const bandHeight = (height - 26) / CAPACITY;
  const bands = layers
    .map((color, index) => {
      const top = height - (index + 1) * bandHeight;
      return `<rect x="${-radius}" y="${top}" width="${width}" height="${bandHeight + (index === 0 ? radius : 1)}" fill="${color}"/>`;
    })
    .join('');
  const surfaceY = height - layers.length * bandHeight;
  const surface =
    layers.length > 0
      ? `<ellipse cx="0" cy="${surfaceY}" rx="${radius}" ry="${width * 0.13}" fill="${lighten(layers.at(-1), 0.3)}"/>`
      : '';
  const cap = complete
    ? `<rect x="${-radius - 9}" y="-22" width="${width + 18}" height="30" rx="12" fill="${COLORS.gold}"/>
       <rect x="${-radius - 9}" y="-1" width="${width + 18}" height="9" rx="4.5" fill="#C2861A"/>
       <rect x="${-radius + 2}" y="-16" width="${width * 0.5}" height="6" rx="3" fill="#FFFFFF" fill-opacity="0.55"/>`
    : '';
  return `
    <g transform="translate(${x} ${y})">
      <defs><clipPath id="${id}-clip"><path d="${body}"/></clipPath></defs>
      <path d="${body}" fill="#FFFFFF" fill-opacity="0.14"/>
      <g clip-path="url(#${id}-clip)">${bands}${surface}</g>
      <path d="M ${-radius * 0.52} ${height * 0.12} L ${-radius * 0.52} ${height - radius * 1.25}" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="${width * 0.1}" stroke-linecap="round"/>
      <path d="M ${radius * 0.62} ${height * 0.16} L ${radius * 0.62} ${height * 0.5}" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="${width * 0.05}" stroke-linecap="round"/>
      <path d="${body}" fill="none" stroke="#FFFFFF" stroke-width="${width * 0.075}" stroke-linejoin="round"/>
      <ellipse cx="0" cy="6" rx="${radius + 8}" ry="${width * 0.12}" fill="#FFFFFF" fill-opacity="0.12" stroke="#FFFFFF" stroke-width="${width * 0.06}"/>
      ${cap}
    </g>`;
}

/** A four-point gold sparkle centred on (`cx`, `cy`). */
export function sparkle(cx, cy, size, opacity = 1) {
  const s = size;
  const w = size * 0.28;
  return `<path d="M ${cx} ${cy - s} Q ${cx + w * 0.35} ${cy - w * 0.35} ${cx + s} ${cy} Q ${cx + w * 0.35} ${cy + w * 0.35} ${cx} ${cy + s} Q ${cx - w * 0.35} ${cy + w * 0.35} ${cx - s} ${cy} Q ${cx - w * 0.35} ${cy - w * 0.35} ${cx} ${cy - s} Z" fill="${COLORS.gold}" fill-opacity="${opacity}"/>`;
}
