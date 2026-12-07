import { StyleSheet, View } from 'react-native';

import { CandyCard } from '@/components/shop/candy-card';
import { PriceButton } from '@/components/shop/price-button';
import { CandyBadge } from '@/components/ui/candy-badge';
import { GameIcon } from '@/components/ui/game-icon';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Spacing } from '@/constants/theme';
import {
  NO_ADS_DESCRIPTION,
  NO_ADS_OWNED_ACCESSIBILITY_LABEL,
  NO_ADS_OWNED_TEXT,
  NO_ADS_TITLE,
  type NoAdsView,
} from '@/game-ui/shop-model';

type NoAdsCardProps = {
  view: NoAdsView;
  onBuy: () => void;
};

const ICON_SIZE = 52;
const OWNED_HEIGHT = 52;
const OWNED_BORDER = 3;
const OWNED_ICON_SIZE = 22;

/**
 * The full-width No Ads card, in bubblegum pink: a violet No Ads badge, the title and what it does, a "Purchase pending" line while
 * pending, then the price button, or a non-pressable OWNED pill once the player has No Ads.
 */
export function NoAdsCard({ view, onBuy }: NoAdsCardProps) {
  const { statusText, button } = view;

  return (
    <CandyCard tone="pink" style={styles.card}>
      <View style={styles.row}>
        <CandyBadge size={ICON_SIZE} variant="violet" icon="advertisements-off" />
        <View style={styles.text}>
          <GameText variant="heading" numberOfLines={1} adjustsFontSizeToFit>
            {NO_ADS_TITLE}
          </GameText>
          <GameText variant="label">{NO_ADS_DESCRIPTION}</GameText>
        </View>
      </View>
      {statusText === null ? null : (
        <GameText variant="label" style={styles.status}>
          {statusText}
        </GameText>
      )}
      {button === null ? (
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={NO_ADS_OWNED_ACCESSIBILITY_LABEL}
          style={styles.owned}>
          <GameIcon name="check-bold" size={OWNED_ICON_SIZE} color={GameColors.greenBottom} />
          <GameText tone="dark">{NO_ADS_OWNED_TEXT}</GameText>
        </View>
      ) : (
        <PriceButton button={button} onPress={onBuy} />
      )}
    </CandyCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  text: {
    flex: 1,
  },
  status: {
    textAlign: 'center',
  },
  owned: {
    height: OWNED_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: OWNED_BORDER,
    borderColor: GameColors.greenEdge,
    backgroundColor: GameColors.cream,
  },
});
