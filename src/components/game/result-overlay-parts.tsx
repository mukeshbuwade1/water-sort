import { type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { type PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Motion } from '@/constants/theme';
import { useEntrance } from '@/game-ui/use-entrance';
import { RESULT_BUTTONS_DELAY_MS } from '@/game-ui/use-result-focus';

const CARD_MAX_WIDTH = 360;
/** The space kept between the card and the screen's edges and safe areas. */
const SCREEN_MARGIN = 32;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      borderRadius: t.radius.card + 8,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.line,
      backgroundColor: t.colors.surface,
      overflow: 'hidden',
    },
    content: {
      alignItems: 'center',
      gap: t.space.md,
      paddingHorizontal: t.space.xl,
      paddingTop: t.space.lg,
      paddingBottom: t.space.xl,
    },
    buttons: { alignSelf: 'stretch', gap: t.space.md },
  });

/**
 * The card of a result popup (level complete, level failed) in the house style: as wide as a
 * popup, no taller than the space between the safe areas (its content scrolls past that), and it
 * pops in, appearing at once under Reduce Motion. Render it inside `DarkKitTheme`, as every game
 * draws its results dark.
 */
export function ResultCard({
  reduceMotion,
  children,
}: PropsWithChildren<{ reduceMotion: boolean }>) {
  const styles = useThemedStyles(makeStyles);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const entrance = useEntrance({
    reduceMotion,
    popFrom: Motion.panelFromScale,
    durationMs: Motion.panelFadeMs,
  });
  const sizeStyle = {
    width: Math.min(width - SCREEN_MARGIN, CARD_MAX_WIDTH),
    maxHeight: height - insets.top - insets.bottom - SCREEN_MARGIN,
  };

  return (
    <Animated.View accessibilityViewIsModal style={[styles.card, sizeStyle, entrance]}>
      <ScrollView bounces={false} contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
    </Animated.View>
  );
}

/** The result's actions, stretched across the card, which fade in after the rest of it. */
export function ResultButtons({
  reduceMotion,
  children,
}: PropsWithChildren<{ reduceMotion: boolean }>) {
  const styles = useThemedStyles(makeStyles);
  const entrance = useEntrance({
    reduceMotion,
    delayMs: RESULT_BUTTONS_DELAY_MS,
    durationMs: Motion.panelFadeMs,
  });

  return <Animated.View style={[styles.buttons, entrance]}>{children}</Animated.View>;
}
