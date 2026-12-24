import { Card, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { CoinPile } from '@/components/shop/coin-pile';
import { PriceButton } from '@/components/shop/price-button';
import { ShopBadge } from '@/components/shop/shop-badge';
import { type CoinPackView } from '@/game-ui/shop-model';

type CoinPackCardProps = {
  view: CoinPackView;
  onBuy: () => void;
};

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    info: { flex: 1, gap: 2 },
  });

/**
 * One coin pack as a row: a coin pile that grows with the pack, the coins with the pack's badge
 * (if any) and "Purchase pending" while Google Play holds it, then the price button. Best value
 * sits on the tinted card so it stands out from the others.
 */
export function CoinPackCard({ view, onBuy }: CoinPackCardProps) {
  const styles = useThemedStyles(makeStyles);
  const { badge, badgeText, pileCoins, amountText, statusText, button } = view;

  return (
    <Card variant={badge === 'bestValue' ? 'soft' : 'surface'}>
      <View style={styles.row}>
        <CoinPile count={pileCoins} />
        <View style={styles.info}>
          <Text variant="headline" numberOfLines={1}>{`${amountText} coins`}</Text>
          {badgeText === null ? null : <ShopBadge text={badgeText} />}
          {statusText === null ? null : (
            <Text variant="caption" tone="accent">
              {statusText}
            </Text>
          )}
        </View>
        <PriceButton button={button} onPress={onBuy} />
      </View>
    </Card>
  );
}
