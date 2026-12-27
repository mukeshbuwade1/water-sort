import { Card, ListIcon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { ensureFullScreenAdsLoaded, showRewarded, useRewardedStatus } from '@/ads';
import { playSound } from '@/audio';
import { PriceButton } from '@/components/shop/price-button';
import { ShopBadge } from '@/components/shop/shop-badge';
import { FREE_COINS_REWARD } from '@/constants/shop';
import {
  FREE_COINS_ANNOUNCEMENT,
  FREE_COINS_DESCRIPTION,
  FREE_COINS_TITLE,
  freeCoinsView,
} from '@/game-ui/free-coins-model';
import { addCoins } from '@/player/actions';

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    info: { flex: 1, gap: 2 },
  });

/**
 * The Shop's Free coins card: watch a rewarded video, get `FREE_COINS_REWARD` coins, with no daily
 * limit. It loads the full-screen ads when it mounts and is hidden in builds without rewarded ads.
 * Only the ad's reward adds the coins (the coin pill counts up); the close announces them.
 */
export function FreeCoinsCard() {
  const styles = useThemedStyles(makeStyles);
  const status = useRewardedStatus();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    ensureFullScreenAdsLoaded();
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const view = freeCoinsView(status);
  if (view === null) {
    return null;
  }

  function confirm() {
    playSound('coin');
    if (isMountedRef.current) {
      AccessibilityInfo.announceForAccessibility(FREE_COINS_ANNOUNCEMENT);
    }
  }

  function watch() {
    showRewarded({
      placement: 'shop_coins',
      amount: FREE_COINS_REWARD,
      onEarned(isLate) {
        addCoins(FREE_COINS_REWARD);
        if (isLate) {
          confirm();
        }
      },
      onClosed(earned) {
        if (earned) {
          confirm();
        }
      },
    });
  }

  return (
    <Card variant="soft">
      <View style={styles.row}>
        <ListIcon icon="video" />
        <View style={styles.info}>
          <Text variant="headline">{FREE_COINS_TITLE}</Text>
          <Text variant="label" tone="muted">
            {FREE_COINS_DESCRIPTION}
          </Text>
        </View>
        <ShopBadge text="Free" />
      </View>
      <PriceButton button={view.button} onPress={watch} />
    </Card>
  );
}
