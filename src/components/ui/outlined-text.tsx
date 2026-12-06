import { type StyleProp, StyleSheet, type TextStyle, View } from 'react-native';

import { GameText, type GameTextVariant } from '@/components/ui/game-text';
import { GameColors } from '@/constants/theme';

type OutlinedTextProps = {
  children: string;
  variant?: GameTextVariant;
  /** Overrides the variant's size, such as a bigger label. */
  style?: StyleProp<TextStyle>;
  /** The outline colour; the text itself is white. */
  outline: string;
  /** Outline thickness in points. */
  width?: number;
};

/** The eight directions the outline copies are pushed, as unit offsets. */
const DIRECTIONS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

/**
 * White game text with a solid coloured outline. React Native text has no stroke, so eight copies
 * in the outline colour sit behind the white text, each pushed `width` points in one direction.
 * Only the front copy is read by screen readers.
 */
export function OutlinedText({
  children,
  variant = 'body',
  style,
  outline,
  width = 2,
}: OutlinedTextProps) {
  const outlineStyle = { color: outline, textShadowColor: GameColors.clear };
  return (
    <View>
      {DIRECTIONS.map(([dx, dy]) => (
        <GameText
          key={`${dx},${dy}`}
          aria-hidden
          accessible={false}
          variant={variant}
          numberOfLines={1}
          style={[
            styles.copy,
            style,
            outlineStyle,
            { transform: [{ translateX: dx * width }, { translateY: dy * width }] },
          ]}>
          {children}
        </GameText>
      ))}
      <GameText
        variant={variant}
        numberOfLines={1}
        style={[
          style,
          { textShadowColor: outline, textShadowOffset: { width: 0, height: width + 1 } },
        ]}>
        {children}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  copy: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
