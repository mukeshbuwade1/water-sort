import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { type CoinPackBadge } from '@/constants/shop';
import { GameColors, Radius, Shadows, Spacing } from '@/constants/theme';

type ShopBadgeProps = {
  badge: CoinPackBadge;
  text: string;
};

const BADGE_HEIGHT = 22;
const BADGE_BORDER = 2;

/**
 * The POPULAR or BEST VALUE pill, centred over the top edge of its card (half above it). Hidden
 * from screen readers: the card's buy button says it.
 */
export function ShopBadge({ badge, text }: ShopBadgeProps) {
  return (
    <View aria-hidden style={styles.anchor}>
      <View style={[styles.badge, badge === 'popular' ? styles.popular : styles.bestValue]}>
        <GameText variant="label" numberOfLines={1}>
          {text}
        </GameText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    top: -BADGE_HEIGHT / 2,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  badge: {
    minHeight: BADGE_HEIGHT,
    paddingHorizontal: Spacing.two,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: BADGE_BORDER,
    borderColor: GameColors.gold,
    boxShadow: Shadows.raised,
  },
  popular: {
    backgroundColor: GameColors.ink,
  },
  bestValue: {
    backgroundColor: GameColors.redBottom,
  },
});
