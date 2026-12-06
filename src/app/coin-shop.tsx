import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useScreenView } from '@/analytics';
import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { ShopBody } from '@/components/shop/shop-body';
import { GameText } from '@/components/ui/game-text';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { Layout, Spacing } from '@/constants/theme';
import { SHOP_TITLE } from '@/game-ui/shop-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useScreenPadding } from '@/hooks/use-screen-padding';

const TITLE_MIN_FONT_SCALE = 0.6;

/**
 * The Shop over a level, opened by FAILED!'s GET COINS: a Back button and the title, the balance,
 * then the same items as the Shop tab (`ShopBody`). The level stays mounted underneath, and Back
 * (the button or Android back) returns to it. Purchases grant coins exactly as in the tab. It never
 * ends the store connection, so it cannot break the Shop tab's, and with no tab bar under it, it
 * pads for the bottom safe area itself.
 */
export default function CoinShopScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const padding = useScreenPadding({ bottomInset: true });
  // Back acts once, so a double tap cannot also leave the level underneath.
  const actOnce = useActOnce();
  useScreenView('shop');

  return (
    <ScreenBackground>
      <View style={[styles.column, padding]}>
        <View style={styles.topRow}>
          <RoundIconButton
            size="sm"
            ringed
            icon="arrow-left"
            accessibilityLabel="Back"
            onPress={() => actOnce(() => router.back())}
          />
          <GameText
            variant={width >= Layout.compactBreakpoint ? 'title' : 'heading'}
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={TITLE_MIN_FONT_SCALE}
            style={styles.title}>
            {SHOP_TITLE}
          </GameText>
          <View style={styles.topRowEnd} />
        </View>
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  // As wide as the Back button, so the title stays centred on the screen.
  topRowEnd: {
    width: Layout.minTouchTarget,
  },
  balance: {
    alignItems: 'center',
  },
});
