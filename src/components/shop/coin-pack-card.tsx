import { StyleSheet, View } from 'react-native';

import { CandyCard } from '@/components/shop/candy-card';
import { CoinPile } from '@/components/shop/coin-pile';
import { PriceButton } from '@/components/shop/price-button';
import { ShopBadge } from '@/components/shop/shop-badge';
import { GameText } from '@/components/ui/game-text';
import { Spacing, Typography } from '@/constants/theme';
import { type CoinPackView } from '@/game-ui/shop-model';

/** How far "Purchase pending" may shrink to stay on one line in a narrow card or at large text. */
const STATUS_MIN_FONT_SCALE = 0.6;

type CoinPackCardProps = {
  view: CoinPackView;
  onBuy: () => void;
};

/**
 * One coin pack on a violet candy card (with a gold ring for best value): its badge (if any), a
 * coin pile, the amount and COINS, a status line ("Purchase pending", otherwise empty with its
 * height kept so every card is the same height) and the price button.
 */
export function CoinPackCard({ view, onBuy }: CoinPackCardProps) {
  const { badge, badgeText, pileCoins, amountText, statusText, button } = view;

  return (
    <CandyCard tone="violet" highlighted={badge === 'bestValue'} style={styles.card}>
      {badge !== null && badgeText !== null ? <ShopBadge text={badgeText} /> : null}
      <CoinPile count={pileCoins} />
      <View aria-hidden style={styles.amount}>
        <GameText variant="heading" numberOfLines={1} adjustsFontSizeToFit>
          {amountText}
        </GameText>
        <GameText variant="label" numberOfLines={1} style={styles.unit}>
          COINS
        </GameText>
      </View>
      <GameText
        variant="label"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={STATUS_MIN_FONT_SCALE}
        style={styles.status}>
        {statusText ?? ''}
      </GameText>
      <View style={styles.button}>
        <PriceButton button={button} onPress={onBuy} />
      </View>
    </CandyCard>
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
  amount: {
    alignItems: 'center',
  },
  unit: {
    marginTop: -Spacing.one,
  },
  status: {
    minHeight: Typography.label.lineHeight,
  },
  button: {
    alignSelf: 'stretch',
  },
});
