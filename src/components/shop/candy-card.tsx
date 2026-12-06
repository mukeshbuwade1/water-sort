import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { ShopColors } from '@/constants/theme';

type CandyCardProps = {
  /** Violet for coin packs, pink for No Ads. */
  tone: 'violet' | 'pink';
  /** Adds the gold ring of the best-value pack. */
  highlighted?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

const RADIUS = 22;
/** The width of the gold ring a highlighted card adds inside its bounds. */
export const CANDY_CARD_RING = 3;
const RING = CANDY_CARD_RING;
const GLOSS_HEIGHT = 2;

const FACES = {
  violet: [ShopColors.violetCard.top, ShopColors.violetCard.bottom],
  pink: [ShopColors.pinkCard.top, ShopColors.pinkCard.bottom],
} as const;

/**
 * A Candy Glass Shop card: a glossy gradient face on a darker edge, with a light line along the
 * top, and a gold ring when highlighted. Nothing clips its children, so a badge can sit over the
 * top edge.
 */
export function CandyCard({ tone, highlighted = false, style, children }: CandyCardProps) {
  return (
    <View
      style={[
        styles.card,
        tone === 'pink' ? styles.pinkEdge : styles.violetEdge,
        highlighted ? styles.ring : null,
        style,
      ]}>
      <LinearGradient
        colors={FACES[tone]}
        style={[styles.face, highlighted ? styles.faceInRing : null]}
      />
      <View style={styles.gloss} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS,
  },
  violetEdge: {
    boxShadow: `0px 5px 0px ${ShopColors.violetCard.edge}`,
  },
  pinkEdge: {
    boxShadow: `0px 5px 0px ${ShopColors.pinkCard.edge}`,
  },
  ring: {
    borderWidth: RING,
    borderColor: ShopColors.bestValueRing,
  },
  face: {
    ...StyleSheet.absoluteFill,
    borderRadius: RADIUS,
  },
  faceInRing: {
    borderRadius: RADIUS - RING,
  },
  gloss: {
    position: 'absolute',
    top: 0,
    left: RADIUS,
    right: RADIUS,
    height: GLOSS_HEIGHT,
    backgroundColor: ShopColors.cardGloss,
  },
});
