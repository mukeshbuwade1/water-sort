import { lightenHex } from '@/utils/color';

/**
 * Water Sort design tokens. The game draws the same in light and dark mode, so there is one palette
 * and no colour-scheme branches. Every colour value in the app lives in this file.
 */

export const GameColors = {
  backgroundTop: '#2A1170',
  backgroundBottom: '#5B2FC4',
  violetTop: '#8B5CF6',
  violetBottom: '#6025D0',
  violetEdge: '#3D1690',
  violetLight: '#B79CF2',
  gold: '#F7C64B',
  goldEdge: '#C2861A',
  silver: '#D5DBE6',
  silverEdge: '#8A94A8',
  bronze: '#E39B5B',
  bronzeEdge: '#9C5A24',
  greenTop: '#5CF0B4',
  greenBottom: '#1FB97C',
  greenEdge: '#0E7A50',
  redTop: '#F25A4E',
  redBottom: '#C42A22',
  redEdge: '#8E1C16',
  cream: '#F6EBD3',
  ink: '#2A0E5E',
  panel: '#7445DD',
  panelCard: '#D9C6F7',
  white: '#FFFFFF',
  clear: 'transparent',
  backdrop: 'rgba(18, 6, 46, 0.72)',
} as const;

/** Two-stop vertical gradients, ordered top then bottom. */
export const Gradients = {
  background: [GameColors.backgroundTop, GameColors.backgroundBottom],
  violet: [GameColors.violetTop, GameColors.violetBottom],
  green: [GameColors.greenTop, GameColors.greenBottom],
  red: [GameColors.redTop, GameColors.redBottom],
  gold: ['#FFD976', '#F2A91F'],
} as const;

/** The Candy Glass Shop: card faces (top, bottom, edge below), the badge, and the quiet states. */
export const ShopColors = {
  violetCard: { top: '#9B6BFF', bottom: '#6A35E0', edge: '#33118A' },
  pinkCard: { top: '#FF7DB6', bottom: '#E63E86', edge: '#9C1C55' },
  /** The thin light line along the top of a card. */
  cardGloss: 'rgba(255, 255, 255, 0.35)',
  /** The ring around the best-value card. */
  bestValueRing: '#FFC83D',
  badge: '#FF5FA2',
  badgeEdge: '#B0245F',
  /** The edge under a gold (pending) price button. */
  goldEdge: '#A86A08',
  /** An unavailable price button: a clear face with a light outline and faded text. */
  mutedFace: 'rgba(255, 255, 255, 0.14)',
  mutedBorder: 'rgba(255, 255, 255, 0.3)',
  mutedText: 'rgba(255, 255, 255, 0.72)',
  /** The RESTORE PURCHASES link. */
  link: '#E6D9FF',
} as const;

/**
 * Translucent whites over the violet background: the glass reads lighter than the gradient, and
 * liquid is always drawn inside it.
 */
export const GlassColors = {
  /** The glass outline. */
  rim: 'rgba(255, 255, 255, 0.92)',
  /** The empty glass. */
  glass: 'rgba(255, 255, 255, 0.16)',
  /** The long reflection streak and the shoulder glint. */
  highlight: 'rgba(255, 255, 255, 0.6)',
  /** The thin reflection line on the right. */
  highlightFaint: 'rgba(255, 255, 255, 0.28)',
  /**
   * The gloss across the flask: light on the left, clear in the middle, shaded on the right. These
   * are opaque, with the strength set as stop opacity, because react-native-svg on Android ignores
   * the alpha of an `rgba()` stop colour.
   */
  glossLight: '#FFFFFF',
  glossShade: '#12062E',
  /** The lip's gradient, top to bottom. */
  lipTop: '#FFFFFF',
  lipBottom: '#D9CCFF',
  /** The glow around a selected bottle. */
  selectedGlow: 'rgba(255, 226, 122, 0.45)',
  /** The gold stopper of a completed bottle: its gradient, top to bottom, and its edge. */
  stopperTop: '#FFE68A',
  stopperBottom: '#F2A91F',
  stopperEdge: '#B9750E',
  /** The sparkles around a completed bottle. */
  sparkle: '#FFE27A',
} as const;

/**
 * Candy Glass badges (round buttons): a light top and darker bottom for the dome's gradient, the
 * edge drawn under it as its 3D base, and `knock`, the face colour halfway down, used to cut a gap
 * around a slash glyph.
 */
export const BadgeColors = {
  violet: { top: '#9B6BFF', bottom: '#5B2FC4', edge: '#33118A', knock: '#7B4DE2' },
  mint: { top: '#5CF0B4', bottom: '#1FB97C', edge: '#0E7A50', knock: '#3ED498' },
  pink: { top: '#FF8CC0', bottom: '#E63E86', edge: '#9C1C55', knock: '#F265A3' },
  red: { top: '#FF8A7E', bottom: '#D9281E', edge: '#8E1C16', knock: '#EC594E' },
} as const;

export type BadgeColorName = keyof typeof BadgeColors;

/** The candy coin: a radial gold gradient (light, mid, dark), its darker edge, ring and "C". */
export const CoinColors = {
  light: '#FFF1A8',
  mid: '#FFC83D',
  dark: '#E39A12',
  edge: '#B9750E',
  ring: '#E8A21E',
  /** The embossed "C": its darker body and the light edge under it. */
  emboss: '#C97C0B',
  embossLight: '#FFEDA8',
} as const;

/** The daily reward's treasure chest: its wood gradient (top, bottom) and the edge drawn under it. */
export const ChestColors = {
  woodTop: '#C98245',
  woodBottom: '#8A4A1F',
  edge: '#5A2C0E',
} as const;

/**
 * The win streak's candy flame: the outer flame's gradient (top, bottom), the darker edge drawn
 * under it, and the inner flame's gradient (top, bottom).
 */
export const FlameColors = {
  outerTop: '#FFB23E',
  outerBottom: '#F2552C',
  edge: '#A3321A',
  innerTop: '#FFF6B0',
  innerBottom: '#FFC83D',
} as const;

/** The candy heart: top and bottom of its gradient and the edge drawn under it. */
export const HeartColors = {
  top: '#FF8A7E',
  bottom: '#D9281E',
  edge: '#8E1C16',
} as const;

/** The Home PLAY button: a lime face in a cream frame, with a dark green outline on the label. */
export const PlayButtonColors = {
  faceTop: '#A9E86C',
  faceMid: '#72C840',
  faceBottom: '#4FA52B',
  frame: '#F8E8C6',
  frameEdge: '#C69C62',
  labelOutline: '#1F5A12',
  gloss: 'rgba(255, 255, 255, 0.2)',
} as const;

/** The HUD counters: the cream pill and its plum value, and the outline on the hearts number. */
export const CounterColors = {
  pill: '#FBEAD4',
  pillEdge: 'rgba(120, 72, 40, 0.28)',
  value: '#4A1D5E',
  heartNumberOutline: '#8E1C16',
} as const;

/** The Home profile tile: a pink frame round a lavender square with a white figure. */
export const ProfileTileColors = {
  frameTop: '#E070F2',
  frameBottom: '#B232D0',
  frameEdge: '#7E1F96',
  innerTop: '#D9B8FB',
  innerBottom: '#BC93F2',
  innerRim: '#F1E1FF',
  figure: '#FFFFFF',
  figureShade: '#E7D6FB',
} as const;

/** The tan ring round a header button. */
export const RingColors = {
  top: '#F8D9A2',
  bottom: '#DDA25F',
  edge: '#A8692E',
} as const;

/** The gloss highlights on candy shapes. */
export const GlossColors = {
  /** The soft oval across the top of a badge dome. */
  dome: 'rgba(255, 255, 255, 0.22)',
  /** The bright spark on a coin or heart. */
  spark: 'rgba(255, 255, 255, 0.82)',
} as const;

/**
 * The level chests on COMPLETED! and Home: the violet level chest's and the gold big chest's body
 * and lid gradients (top, bottom) with the edge drawn under them, the dark inside seen when the lid
 * lifts, the glow behind an opened chest (opaque: its strength is set as stop opacity), and the big
 * chest's pink gem (top, bottom).
 */
export const LevelChestColors = {
  violet: {
    top: BadgeColors.violet.top,
    bottom: BadgeColors.violet.bottom,
    edge: BadgeColors.violet.edge,
  },
  gold: { top: GlassColors.stopperTop, bottom: CoinColors.dark, edge: CoinColors.edge },
  inside: GameColors.ink,
  glow: GlassColors.sparkle,
  gem: { top: BadgeColors.pink.top, bottom: BadgeColors.pink.bottom },
} as const;

/**
 * Liquid colours for the puzzle board. The array index is the game engine's `ColourId`, and the
 * order is part of the contract: a level with k colours uses entries 0 to k - 1.
 *
 * How they were chosen: every pair was compared with CIEDE2000 under normal vision and under
 * simulated protanopia, deuteranopia and tritanopia (Machado 2009, full severity), keeping the
 * worst of the four. The order is greedy (each next colour is the one farthest from those before
 * it), so the first k colours are the most separable set of size k and Easy levels get the most
 * distinct ones. Worst-case minimum ΔE00 for the first k colours: 3 → 26.2, 4 → 23.2, 5 → 21.1,
 * 6 → 15.4, 7 → 14.3, 8 → 12.8, 9 → 12.0, 10 → 10.7, 11 → 10.4, 12 → 9.4 (Light blue and Purple
 * under deuteranopia). Under normal vision the closest pair of all 12 is about 17.6.
 *
 * Guidance for the board:
 * - Colour alone cannot make 12 liquids fully colour-blind safe, so the board must add a second
 *   cue, such as a per-colour symbol or pattern.
 * - Brown and Grey have low contrast against the violet background: Brown is about 1.5:1 against
 *   `GameColors.backgroundTop`, and Grey about 1.5:1 against `GameColors.backgroundBottom`. Draw
 *   liquids inside a lighter glass or outline, never straight on the gradient.
 * - Use each entry's `name` in accessibility labels, for example "Bottle 3: Red, Red, Blue".
 */
export const LiquidColors = [
  { name: 'Red', color: '#E5483B' },
  { name: 'Yellow', color: '#FFEB33' },
  { name: 'Blue', color: '#1477F0' },
  { name: 'Light blue', color: '#7FDDFF' },
  { name: 'Grey', color: '#6B6B7A' },
  { name: 'Brown', color: '#5C3D1F' },
  { name: 'White', color: '#F2F2F2' },
  { name: 'Teal', color: '#20B2A6' },
  { name: 'Orange', color: '#F28A12' },
  { name: 'Green', color: '#00965A' },
  { name: 'Pink', color: '#F2A6C6' },
  { name: 'Purple', color: '#C29BFF' },
] as const;

/**
 * Lighter shades of each liquid colour, by `ColourId`: `band` for the light band along the top of
 * each colour in a bottle, `surface` for the top of the liquid.
 */
export const LiquidShades = LiquidColors.map(({ color }) => ({
  band: lightenHex(color, 0.38),
  surface: lightenHex(color, 0.45),
}));

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

/** `boxShadow` strings, supported on iOS, Android (New Architecture) and react-native-web. */
export const Shadows = {
  /** Buttons, counters and badges. */
  raised: '0px 4px 0px rgba(18, 6, 46, 0.35)',
  /** The GamePanel frame. */
  panel: '0px 12px 24px rgba(18, 6, 46, 0.5)',
} as const;

/**
 * Hard drop shadow under white text, the cartoon "outlined" look. The radius stays at 1 because
 * Android draws no text shadow at radius 0.
 */
export const TextShadows = {
  title: {
    textShadowColor: GameColors.ink,
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 1,
  },
  heading: {
    textShadowColor: GameColors.ink,
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 1,
  },
  body: {
    textShadowColor: GameColors.ink,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
  label: {
    textShadowColor: GameColors.ink,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 1,
  },
} as const;

export const Typography = {
  title: { fontSize: 44, lineHeight: 52 },
  titleWide: { fontSize: 60, lineHeight: 68 },
  heading: { fontSize: 28, lineHeight: 34 },
  body: { fontSize: 18, lineHeight: 24 },
  label: { fontSize: 14, lineHeight: 18 },
} as const;

/**
 * Lilita One has a single weight, so never set `fontWeight` with it (on Android that can force a
 * fallback font). The key matches the one passed to `useFonts` in the root layout.
 */
export const Fonts = {
  display: 'LilitaOne_400Regular',
} as const;

export const Layout = {
  gutter: 16,
  gutterCompact: 12,
  compactBreakpoint: 360,
  wideBreakpoint: 600,
  maxContentWidth: 560,
  panelMaxWidth: 360,
  minTouchTarget: 44,
} as const;

export const Opacity = {
  disabled: 0.5,
} as const;

export const Motion = {
  pressScale: 0.94,
  pressInMs: 80,
  panelFromScale: 0.85,
  panelFadeMs: 180,
  /** Gap between the entrances of neighbouring result stars. */
  overlayStepMs: 150,
  /** Rise-and-fade entrance of result overlay elements. */
  overlayRiseMs: 250,
  /** A coin counter counting from its shown value to a new balance. */
  coinCountMs: 600,
  /** The coin counter's pulse at the start of a count: up to this scale, then back to 1. */
  coinPulseScale: 1.1,
  coinPulseUpMs: 120,
  coinPulseDownMs: 180,
} as const;
