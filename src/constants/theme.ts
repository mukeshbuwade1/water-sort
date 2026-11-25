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
} as const;
