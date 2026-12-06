import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ADS_ENABLED } from '@/ads';
import { CoinPackCard } from '@/components/shop/coin-pack-card';
import { FreeCoinsCard } from '@/components/shop/free-coins-card';
import { NoAdsCard } from '@/components/shop/no-ads-card';
import { RestoreLink } from '@/components/shop/restore-link';
import { ShopNoticePanel } from '@/components/shop/shop-notice-panel';
import { StoreNote } from '@/components/shop/store-note';
import { COIN_PACK_IDS, NO_ADS_PRODUCT_ID, SHOP_PRODUCT_IDS } from '@/constants/shop';
import { Spacing } from '@/constants/theme';
import {
  coinPackViews,
  noAdsView,
  restoreButtonView,
  storeNoteText,
  type CoinPackView,
} from '@/game-ui/shop-model';
import { useNoAds } from '@/hooks/use-player';
import {
  buyProduct,
  dismissShopNotice,
  focusShop,
  restoreShopPurchases,
  useShopState,
} from '@/shop';

/** No Ads is sold only in builds that show ads; without them there is nothing to remove. */
const OFFERED_PRODUCTS = ADS_ENABLED ? SHOP_PRODUCT_IDS : COIN_PACK_IDS;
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
 * The Shop's items, shared by the Shop tab and the Shop over a level: FREE COINS (a rewarded
 * video), the store note (when items are unavailable), the coin packs in rows of two, No Ads (only
 * in builds with ads) and RESTORE PURCHASES, in a scroll view that fills the rest of its column.
 * The store connects each time its screen gains focus, and the result notice shows only while its
 * screen is focused, so two Shop screens never both show it. Ending the store connection is left
 * to the screen that hosts it.
 */
export function ShopBody() {
  const state = useShopState();
  const noAds = useNoAds();
  const isFocused = useIsFocused();

  useFocusEffect(
    useCallback(() => {
      focusShop();
    }, []),
  );

  const note = storeNoteText(state, OFFERED_PRODUCTS);
  const noAdsCard = noAdsView(state, noAds);
  const restore = restoreButtonView(state);

  return (
    <>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <FreeCoinsCard />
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
        {ADS_ENABLED ? (
          <NoAdsCard view={noAdsCard} onBuy={() => buyProduct(NO_ADS_PRODUCT_ID)} />
        ) : null}
        <RestoreLink view={restore} onPress={restoreShopPurchases} />
      </ScrollView>
      <ShopNoticePanel notice={state.notice} isFocused={isFocused} onDismiss={dismissShopNotice} />
    </>
  );
}

const styles = StyleSheet.create({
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
    gap: Spacing.three,
  },
});
