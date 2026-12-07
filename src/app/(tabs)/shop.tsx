import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useScreenView } from '@/analytics';
import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { ShopBody } from '@/components/shop/shop-body';
import { GameText } from '@/components/ui/game-text';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { SHOP_TITLE } from '@/game-ui/shop-model';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import { closeShop } from '@/shop';

const TITLE_MIN_FONT_SCALE = 0.6;

/**
 * The Shop tab: the title and balance, then the Shop's items (`ShopBody`: FREE COINS, the store
 * note, the coin packs, No Ads in builds with ads and RESTORE PURCHASES) in a scroll view. The
 * store connects on the first focus and stays connected while the tab stays mounted. The tab bar
 * pads for the bottom safe area, so the column does not.
 */
export default function ShopScreen() {
  const { width } = useWindowDimensions();
  const padding = useScreenPadding({ bottomInset: false });
  useScreenView('shop');

  useEffect(() => () => closeShop(), []);

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <GameText
          variant={width >= Layout.compactBreakpoint ? 'title' : 'heading'}
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={TITLE_MIN_FONT_SCALE}
          style={styles.title}>
          {SHOP_TITLE}
        </GameText>
        <View style={styles.balance}>
          <PlayerCoinCounter />
        </View>
        <ShopBody />
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  title: {
    textAlign: 'center',
  },
  balance: {
    alignItems: 'center',
  },
});
