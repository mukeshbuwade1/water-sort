import { useEffect, useRef } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { ensureFullScreenAdsLoaded, showRewarded, useRewardedStatus } from '@/ads';
import { CandyCard } from '@/components/shop/candy-card';
import { PriceButton } from '@/components/shop/price-button';
import { ShopBadge } from '@/components/shop/shop-badge';
import { CandyBadge } from '@/components/ui/candy-badge';
import { CoinIcon } from '@/components/ui/coin-icon';
import { GameText } from '@/components/ui/game-text';
import { FREE_COINS_REWARD } from '@/constants/shop';
import { Spacing } from '@/constants/theme';
import {
  FREE_COINS_AMOUNT_TEXT,
  FREE_COINS_ANNOUNCEMENT,
  FREE_COINS_DESCRIPTION,
  FREE_COINS_TITLE,
  freeCoinsView,
} from '@/game-ui/free-coins-model';
import { addCoins } from '@/player/actions';

const ICON_SIZE = 52;
const COIN_SIZE = 26;

/**
 * The Shop's FREE COINS card: watch a rewarded video, get `FREE_COINS_REWARD` coins, with no daily
 * limit. It loads the full-screen ads when it mounts and is hidden in builds without rewarded ads.
 * Only the ad's reward adds the coins (the coin counter counts up); the close announces them.
 */
export function FreeCoinsCard() {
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

  function watch() {
    showRewarded({
      placement: 'shop_coins',
      amount: FREE_COINS_REWARD,
      onEarned() {
        addCoins(FREE_COINS_REWARD);
      },
      onClosed(earned) {
        if (earned && isMountedRef.current) {
          AccessibilityInfo.announceForAccessibility(FREE_COINS_ANNOUNCEMENT);
        }
      },
    });
  }

  return (
    <CandyCard tone="violet" style={styles.card}>
      <ShopBadge text="FREE" />
      <View style={styles.row}>
        <CandyBadge size={ICON_SIZE} variant="mint" icon="play" />
        <View style={styles.text}>
          <GameText variant="heading" numberOfLines={1} adjustsFontSizeToFit>
            {FREE_COINS_TITLE}
          </GameText>
          <GameText variant="label">{FREE_COINS_DESCRIPTION}</GameText>
        </View>
        <View aria-hidden style={styles.reward}>
          <CoinIcon size={COIN_SIZE} />
          <GameText variant="body">{FREE_COINS_AMOUNT_TEXT}</GameText>
        </View>
      </View>
      <PriceButton button={view.button} onPress={watch} />
    </CandyCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    paddingTop: Spacing.four,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  text: {
    flex: 1,
  },
  reward: {
    alignItems: 'center',
  },
});
