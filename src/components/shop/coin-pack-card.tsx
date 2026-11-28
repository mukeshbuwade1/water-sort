import { StyleSheet, View } from 'react-native';

import { shopCardStyles } from '@/components/shop/card-frame';
import { CoinPile } from '@/components/shop/coin-pile';
import { ShopBadge } from '@/components/shop/shop-badge';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { Spacing, Typography } from '@/constants/theme';
import { type CoinPackView } from '@/game-ui/shop-model';

/** How far "Purchase pending" may shrink to stay on one line in a narrow card or at large text. */
const STATUS_MIN_FONT_SCALE = 0.6;

type CoinPackCardProps = {
  view: CoinPackView;
  onBuy: () => void;
};

/**
 * One coin pack: its badge (if any), a coin pile, the amount, a status line ("Purchase pending",
 * otherwise empty with its height kept so every card is the same height) and the price button.
 */
export function CoinPackCard({ view, onBuy }: CoinPackCardProps) {
  const { badge, badgeText, pileCoins, amountText, statusText, button } = view;

  return (
    <View style={[shopCardStyles.frame, styles.card]}>
      {badge !== null && badgeText !== null ? <ShopBadge badge={badge} text={badgeText} /> : null}
      <CoinPile count={pileCoins} />
      <GameText variant="heading" tone="dark" numberOfLines={1} adjustsFontSizeToFit>
        {amountText}
      </GameText>
      <GameText
        variant="label"
        tone="dark"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={STATUS_MIN_FONT_SCALE}
        style={styles.status}>
        {statusText ?? ''}
      </GameText>
      <View style={styles.button}>
        <PillButton
          variant="green"
          size="md"
          fitLabel
          label={button.label}
          accessibilityLabel={button.accessibilityLabel}
          disabled={button.disabled}
          onPress={onBuy}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
    paddingTop: Spacing.four,
    paddingHorizontal: Spacing.two,
    paddingBottom: Spacing.two,
  },
  status: {
    minHeight: Typography.label.lineHeight,
  },
  button: {
    alignSelf: 'stretch',
  },
});
