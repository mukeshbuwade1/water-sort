import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { shopCardStyles } from '@/components/shop/card-frame';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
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

const ICON_SIZE = 44;
const OWNED_HEIGHT = 52;
const OWNED_BORDER = 3;
const OWNED_ICON_SIZE = 22;

/**
 * The full-width No Ads card: the icon, title and what it does, a "Purchase pending" line while
 * pending, then the price button, or a non-pressable OWNED pill once the player has No Ads.
 */
export function NoAdsCard({ view, onBuy }: NoAdsCardProps) {
  const { statusText, button } = view;

  return (
    <View style={[shopCardStyles.frame, styles.card]}>
      <View style={styles.row}>
        <MaterialCommunityIcons
          aria-hidden
          name="advertisements-off"
          size={ICON_SIZE}
          color={GameColors.violetBottom}
        />
        <View style={styles.text}>
          <GameText variant="heading" tone="dark" numberOfLines={1} adjustsFontSizeToFit>
            {NO_ADS_TITLE}
          </GameText>
          <GameText variant="label" tone="dark">
            {NO_ADS_DESCRIPTION}
          </GameText>
        </View>
      </View>
      {statusText === null ? null : (
        <GameText variant="label" tone="dark" style={styles.status}>
          {statusText}
        </GameText>
      )}
      {button === null ? (
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={NO_ADS_OWNED_ACCESSIBILITY_LABEL}
          style={styles.owned}>
          <MaterialCommunityIcons
            name="check-bold"
            size={OWNED_ICON_SIZE}
            color={GameColors.greenBottom}
          />
          <GameText tone="dark">{NO_ADS_OWNED_TEXT}</GameText>
        </View>
      ) : (
        <PillButton
          variant="green"
          size="md"
          fitLabel
          label={button.label}
          accessibilityLabel={button.accessibilityLabel}
          disabled={button.disabled}
          onPress={onBuy}
        />
      )}
    </View>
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
