import { type PropsWithChildren } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Layout, Motion, Spacing } from '@/constants/theme';
import { useEntrance } from '@/game-ui/use-entrance';
import { RESULT_BUTTONS_DELAY_MS } from '@/game-ui/use-result-focus';

/** The title pops in from this scale. */
const TITLE_POP_FROM = 0.6;
const TITLE_MIN_FONT_SCALE = 0.5;

/**
 * The centred column of a result overlay (COMPLETED!, FAILED!): as wide as a panel, padded clear of
 * the safe areas at the top and bottom.
 */
export function ResultColumn({ children }: PropsWithChildren) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sizeStyle = {
    width: Math.min(width - 2 * Spacing.three, Layout.panelMaxWidth),
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
  };

  return <View style={[styles.column, sizeStyle]}>{children}</View>;
}

type ResultTitleProps = {
  text: string;
  /** Gold for COMPLETED!, red for FAILED!; both keep the ink hard shadow. */
  tone: 'gold' | 'red';
  reduceMotion: boolean;
};

/** The big one-line result title, which shrinks to fit and pops in. A screen-reader header. */
export function ResultTitle({ text, tone, reduceMotion }: ResultTitleProps) {
  const entrance = useEntrance({
    reduceMotion,
    popFrom: TITLE_POP_FROM,
    durationMs: Motion.panelFadeMs,
  });

  return (
    <Animated.View style={[styles.titleBox, entrance]}>
      <GameText
        variant="title"
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={TITLE_MIN_FONT_SCALE}
        style={[styles.title, tone === 'gold' ? styles.gold : styles.red]}>
        {text}
      </GameText>
    </Animated.View>
  );
}

/** The centred row of result buttons, which fades in after the rest of the overlay. */
export function ResultButtons({
  reduceMotion,
  children,
}: PropsWithChildren<{ reduceMotion: boolean }>) {
  const entrance = useEntrance({
    reduceMotion,
    delayMs: RESULT_BUTTONS_DELAY_MS,
    durationMs: Motion.panelFadeMs,
  });

  return <Animated.View style={[styles.buttons, entrance]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  column: {
    alignItems: 'center',
    gap: Spacing.four,
  },
  titleBox: {
    alignSelf: 'stretch',
  },
  title: {
    textAlign: 'center',
  },
  gold: {
    color: GameColors.gold,
  },
  red: {
    color: GameColors.redTop,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
});
