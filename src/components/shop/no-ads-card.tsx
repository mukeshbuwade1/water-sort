import { Card, Icon, ListIcon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { PriceButton } from '@/components/shop/price-button';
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

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    info: { flex: 1, gap: 2 },
    owned: {
      minHeight: t.size.button,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.space.sm,
      borderRadius: t.radius.button,
      backgroundColor: t.colors.successSoft,
    },
  });

/**
 * The No Ads card: its icon, title and what it does, "Purchase pending" while Google Play holds
 * it, then the price button, or an Owned line once the player has No Ads.
 */
export function NoAdsCard({ view, onBuy }: NoAdsCardProps) {
  const styles = useThemedStyles(makeStyles);
  const { statusText, button } = view;

  return (
    <Card>
      <View style={styles.row}>
        <ListIcon icon="noAds" />
        <View style={styles.info}>
          <Text variant="headline">{NO_ADS_TITLE}</Text>
          <Text variant="label" tone="muted">
            {NO_ADS_DESCRIPTION}
          </Text>
          {statusText === null ? null : (
            <Text variant="caption" tone="accent">
              {statusText}
            </Text>
          )}
        </View>
      </View>
      {button === null ? (
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={NO_ADS_OWNED_ACCESSIBILITY_LABEL}
          style={styles.owned}>
          <Icon name="check" size={20} color="success" />
          <Text variant="button" tone="success">
            {NO_ADS_OWNED_TEXT}
          </Text>
        </View>
      ) : (
        <PriceButton button={button} onPress={onBuy} />
      )}
    </Card>
  );
}
