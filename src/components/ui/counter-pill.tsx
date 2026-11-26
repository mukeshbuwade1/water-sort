import { type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Layout, Radius, Shadows, Spacing, Typography } from '@/constants/theme';

/** Size of the coin or heart that overlaps the left end of the pill. */
export const COUNTER_ICON_SIZE = 32;
const ICON_OVERLAP = 12;
/** How far a trailing button's visible disc overlaps the right end of the pill. */
export const TRAILING_OVERLAP = 8;
const PILL_HEIGHT = 30;
const PILL_BORDER = 2;
/** The widest "MM:SS" countdown ("00:00") is about 2.84em wide in Lilita One. */
const COUNTDOWN_WIDTH_EM = 2.9;
/** Same cap as GameText's default `maxFontSizeMultiplier`. */
const MAX_FONT_SCALE = 1.2;

/**
 * Width that fits the widest "MM:SS" countdown at `fontSize`, so a ticking value never shifts its
 * neighbours. It follows the font scale up to GameText's cap.
 */
export function countdownTextWidth(fontSize: number, fontScale: number): number {
  return fontSize * COUNTDOWN_WIDTH_EM * Math.min(fontScale, MAX_FONT_SCALE);
}

type CounterPillProps = {
  /** Read by screen readers for the icon and value together. */
  accessibilityLabel: string;
  /** Coin or heart, `COUNTER_ICON_SIZE` square. */
  icon: ReactNode;
  value: string;
  /** Reserve room for the widest countdown so a ticking value does not shift its neighbours. */
  reserveCountdownWidth?: boolean;
  /** A button overlapping the right end of the pill; it stays its own accessible element. */
  trailing?: ReactNode;
};

/**
 * Shared HUD counter: an icon overlapping the left end of a cream pill. Below the compact
 * breakpoint the value drops to the `label` size so the Home top row fits 320pt.
 */
export function CounterPill({
  accessibilityLabel,
  icon,
  value,
  reserveCountdownWidth = false,
  trailing,
}: CounterPillProps) {
  const { width, fontScale } = useWindowDimensions();
  const variant = width < Layout.compactBreakpoint ? 'label' : 'body';
  const countdownWidth = countdownTextWidth(Typography[variant].fontSize, fontScale);

  return (
    <View style={styles.root}>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={accessibilityLabel}
        style={styles.group}>
        <View style={styles.icon}>{icon}</View>
        <View style={[styles.pill, trailing ? styles.pillWithTrailing : null]}>
          <GameText
            variant={variant}
            tone="dark"
            numberOfLines={1}
            style={[styles.value, reserveCountdownWidth ? { minWidth: countdownWidth } : null]}>
            {value}
          </GameText>
        </View>
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  icon: {
    width: COUNTER_ICON_SIZE,
    height: COUNTER_ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  pill: {
    minHeight: PILL_HEIGHT,
    flexShrink: 1,
    justifyContent: 'center',
    marginLeft: -ICON_OVERLAP,
    paddingLeft: ICON_OVERLAP,
    paddingRight: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: PILL_BORDER,
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.cream,
    boxShadow: Shadows.raised,
  },
  pillWithTrailing: {
    paddingRight: TRAILING_OVERLAP + Spacing.half,
  },
  value: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
