import { type ReactNode } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Layout, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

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
/** Extra touch area above and below a pressable counter, so it is `Layout.minTouchTarget` tall. */
const PRESS_SLOP = (Layout.minTouchTarget - COUNTER_ICON_SIZE) / 2;
const HIT_SLOP = { top: PRESS_SLOP, bottom: PRESS_SLOP };

/** A width given in em at `fontSize`, following the font scale up to GameText's cap. */
function emTextWidth(em: number, fontSize: number, fontScale: number): number {
  return fontSize * em * Math.min(fontScale, MAX_FONT_SCALE);
}

/**
 * Width that fits the widest "MM:SS" countdown at `fontSize`, so a ticking value never shifts its
 * neighbours. It follows the font scale up to GameText's cap.
 */
export function countdownTextWidth(fontSize: number, fontScale: number): number {
  return emTextWidth(COUNTDOWN_WIDTH_EM, fontSize, fontScale);
}

type CounterPillProps = {
  /** Read by screen readers for the icon and value together. */
  accessibilityLabel: string;
  /** Coin or heart, `COUNTER_ICON_SIZE` square. */
  icon: ReactNode;
  value: string;
  /** Reserve room for the widest countdown so a ticking value does not shift its neighbours. */
  reserveCountdownWidth?: boolean;
  /** Reserve this many em for the value (at the value's font size and scale), so it holds steady. */
  valueMinWidthEm?: number;
  /** An animated style for the icon and pill together, such as the coin pulse. */
  groupStyle?: AnimatedStyle<ViewStyle>;
  /** When set, the icon and pill are one button that runs this. */
  onPress?: () => void;
  /** A button overlapping the right end of the pill; it stays its own accessible element. */
  trailing?: ReactNode;
};

/**
 * Shared HUD counter: an icon overlapping the left end of a cream pill. Below the compact
 * breakpoint the value drops to the `label` size so the Home top row fits 320pt. With `onPress`,
 * the icon and pill are one button; otherwise they are read as one text element.
 */
export function CounterPill({
  accessibilityLabel,
  icon,
  value,
  reserveCountdownWidth = false,
  valueMinWidthEm,
  groupStyle,
  onPress,
  trailing,
}: CounterPillProps) {
  const { width, fontScale } = useWindowDimensions();
  const variant = width < Layout.compactBreakpoint ? 'label' : 'body';
  const minWidthEm = reserveCountdownWidth ? COUNTDOWN_WIDTH_EM : valueMinWidthEm;
  const minWidth =
    minWidthEm === undefined
      ? undefined
      : emTextWidth(minWidthEm, Typography[variant].fontSize, fontScale);

  const content = (
    <>
      <View style={styles.icon}>{icon}</View>
      <View style={[styles.pill, trailing ? styles.pillWithTrailing : null]}>
        <GameText
          variant={variant}
          tone="dark"
          numberOfLines={1}
          style={[styles.value, minWidth === undefined ? null : { minWidth }]}>
          {value}
        </GameText>
      </View>
    </>
  );

  return (
    <View style={styles.root}>
      {onPress ? (
        <PressableGroup
          accessibilityLabel={accessibilityLabel}
          groupStyle={groupStyle}
          onPress={onPress}>
          {content}
        </PressableGroup>
      ) : (
        <Animated.View
          accessible
          accessibilityRole="text"
          accessibilityLabel={accessibilityLabel}
          style={[styles.group, groupStyle]}>
          {content}
        </Animated.View>
      )}
      {trailing}
    </View>
  );
}

type PressableGroupProps = {
  accessibilityLabel: string;
  groupStyle: AnimatedStyle<ViewStyle> | undefined;
  onPress: () => void;
  children: ReactNode;
};

/** The icon and pill as one button, with the game buttons' press-scale feedback. */
function PressableGroup({
  accessibilityLabel,
  groupStyle,
  onPress,
  children,
}: PressableGroupProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}>
      <Animated.View style={[styles.group, groupStyle, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  pressable: {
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
