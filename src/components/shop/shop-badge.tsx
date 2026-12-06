import { StyleSheet, View } from 'react-native';

import { GameText } from '@/components/ui/game-text';
import { Radius, ShopColors, Spacing } from '@/constants/theme';

type ShopBadgeProps = {
  text: string;
};

const BADGE_HEIGHT = 22;
const TILT = '-3deg';

/**
 * The POPULAR or BEST VALUE tag: a slightly tilted bubblegum pill centred over the top edge of its
 * card (half above it). Hidden from screen readers: the card's buy button says it.
 */
export function ShopBadge({ text }: ShopBadgeProps) {
  return (
    <View aria-hidden style={styles.anchor}>
      <View style={styles.badge}>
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
    zIndex: 1,
  },
  badge: {
    minHeight: BADGE_HEIGHT,
    paddingHorizontal: Spacing.two,
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: ShopColors.badge,
    boxShadow: `0px 2px 0px ${ShopColors.badgeEdge}`,
    transform: [{ rotate: TILT }],
  },
});
