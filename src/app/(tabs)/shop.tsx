import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useScreenView } from '@/analytics';
import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { CoinPackCard } from '@/components/shop/coin-pack-card';
import { NoAdsCard } from '@/components/shop/no-ads-card';
import { ShopNoticePanel } from '@/components/shop/shop-notice-panel';
import { StoreNote } from '@/components/shop/store-note';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { ScreenBackground } from '@/components/ui/screen-background';
import { NO_ADS_PRODUCT_ID } from '@/constants/shop';
import { Layout, Spacing } from '@/constants/theme';
import {
  coinPackViews,
  noAdsView,
  restoreButtonView,
  SHOP_TITLE,
  storeNoteText,
  type CoinPackView,
} from '@/game-ui/shop-model';
import { useNoAds } from '@/hooks/use-player';
import { useScreenPadding } from '@/hooks/use-screen-padding';
import {
  buyProduct,
  closeShop,
  dismissShopNotice,
  focusShop,
  restoreShopPurchases,
  useShopState,
} from '@/shop';

const TITLE_MIN_FONT_SCALE = 0.6;
const RESTORE_MAX_WIDTH = 320;
const CARDS_PER_ROW = 2;

/** The coin cards in rows of two, in order. */
function toRows(views: readonly CoinPackView[]): CoinPackView[][] {
  const rows: CoinPackView[][] = [];
  for (let index = 0; index < views.length; index += CARDS_PER_ROW) {
    rows.push(views.slice(index, index + CARDS_PER_ROW));
  }
  return rows;
}

/**
 * The Shop tab: the title and balance, then the store note (when items are unavailable), the coin
 * packs, No Ads and RESTORE PURCHASES in a scroll view. The store connects on the first focus and
 * stays connected while the tab stays mounted. The tab bar pads for the bottom safe area, so the
 * column does not.
 */
export default function ShopScreen() {
  const { width } = useWindowDimensions();
  const padding = useScreenPadding({ bottomInset: false });
  const state = useShopState();
  const noAds = useNoAds();
  const isFocused = useIsFocused();
  useScreenView('shop');

  useFocusEffect(
    useCallback(() => {
      focusShop();
    }, []),
  );

  useEffect(() => () => closeShop(), []);

  const note = storeNoteText(state);
  const noAdsCard = noAdsView(state, noAds);
  const restore = restoreButtonView(state);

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
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {note === null ? null : <StoreNote text={note} />}
          <View style={styles.grid}>
            {toRows(coinPackViews(state)).map((row) => (
              <View key={row.map((view) => view.id).join()} style={styles.row}>
                {row.map((view) => (
                  <CoinPackCard key={view.id} view={view} onBuy={() => buyProduct(view.id)} />
                ))}
              </View>
            ))}
          </View>
          <NoAdsCard view={noAdsCard} onBuy={() => buyProduct(NO_ADS_PRODUCT_ID)} />
          <View style={styles.restore}>
            <PillButton
              variant="violet"
              size="md"
              fitLabel
              label={restore.label}
              accessibilityLabel={restore.accessibilityLabel}
              disabled={restore.disabled}
              onPress={restoreShopPurchases}
            />
          </View>
        </ScrollView>
      </View>
      <ShopNoticePanel notice={state.notice} isFocused={isFocused} onDismiss={dismissShopNotice} />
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
  scroll: {
    flex: 1,
  },
  content: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  grid: {
    gap: Spacing.four,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  restore: {
    width: '100%',
    maxWidth: RESTORE_MAX_WIDTH,
    alignSelf: 'center',
  },
});
