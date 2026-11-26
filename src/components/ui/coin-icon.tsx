import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Shadows } from '@/constants/theme';

type CoinIconProps = {
  /** Diameter in points. */
  size: number;
};

const LETTER_RATIO = 0.44;
const LINE_HEIGHT_RATIO = 1.3;
/** From this size up the rim is 2pt wide; below it, 1pt. */
const THICK_BORDER_FROM = 24;

/**
 * The gold coin glyph: a gold disc with a darker rim and a "C". Decorative, so it is hidden from
 * screen readers; whatever shows it carries the label. At size 32 it matches the HUD coin.
 */
export function CoinIcon({ size }: CoinIconProps) {
  const letterSize = Math.round(size * LETTER_RATIO);
  const discStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: size >= THICK_BORDER_FROM ? 2 : 1,
  };
  const letterStyle = {
    fontSize: letterSize,
    lineHeight: Math.round(letterSize * LINE_HEIGHT_RATIO),
  };

  return (
    <View aria-hidden style={[styles.disc, discStyle]}>
      <GameText variant="label" tone="dark" style={[styles.letter, letterStyle]}>
        C
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.gold,
    boxShadow: Shadows.raised,
  },
  letter: {
    color: GameColors.goldEdge,
  },
});
