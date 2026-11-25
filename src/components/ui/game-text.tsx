import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, GameColors, TextShadows, Typography } from '@/constants/theme';

export type GameTextVariant = 'title' | 'heading' | 'body' | 'label';

export type GameTextProps = TextProps & {
  /** Size step from `Typography`. */
  variant?: GameTextVariant;
  /** `light`: white with a hard ink drop shadow. `dark`: ink with no shadow, for light surfaces. */
  tone?: 'light' | 'dark';
};

/** Lilita One "cartoon" text. Never set `fontWeight` on it: the font has a single weight. */
export function GameText({
  variant = 'body',
  tone = 'light',
  maxFontSizeMultiplier = 1.2,
  style,
  ...rest
}: GameTextProps) {
  const toneStyle = tone === 'light' ? [styles.light, TextShadows[variant]] : styles.dark;

  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[styles.base, Typography[variant], toneStyle, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: Fonts.display,
  },
  light: {
    color: GameColors.white,
  },
  dark: {
    color: GameColors.ink,
  },
});
