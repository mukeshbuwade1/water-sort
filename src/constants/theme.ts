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
  greenTop: '#7BD94F',
  greenBottom: '#3C9E1A',
  greenEdge: '#2B7311',
  redTop: '#F25A4E',
  redBottom: '#C42A22',
  redEdge: '#8E1C16',
  cream: '#F6EBD3',
  ink: '#2A0E5E',
  panel: '#7445DD',
  panelCard: '#D9C6F7',
  white: '#FFFFFF',
  backdrop: 'rgba(18, 6, 46, 0.72)',
} as const;

/** Two-stop vertical gradients, ordered top then bottom. */
export const Gradients = {
  background: [GameColors.backgroundTop, GameColors.backgroundBottom],
  violet: [GameColors.violetTop, GameColors.violetBottom],
  green: [GameColors.greenTop, GameColors.greenBottom],
  red: [GameColors.redTop, GameColors.redBottom],
} as const;

/**
 * Translucent whites over the violet background: the glass reads lighter than the gradient, and
 * liquid is always drawn inside it.
 */
export const GlassColors = {
  rim: 'rgba(255, 255, 255, 0.95)',
  glass: 'rgba(255, 255, 255, 0.24)',
  highlight: 'rgba(255, 255, 255, 0.55)',
  meniscus: 'rgba(255, 255, 255, 0.7)',
  glossLight: 'rgba(255, 255, 255, 0.28)',
  glossClear: 'rgba(255, 255, 255, 0)',
  glossShade: 'rgba(18, 6, 46, 0.14)',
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
