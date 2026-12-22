import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback } from 'react';

import { ADS_ENABLED } from '@/ads';
import { CoinPackCard } from '@/components/shop/coin-pack-card';
import { FreeCoinsCard } from '@/components/shop/free-coins-card';
import { NoAdsCard } from '@/components/shop/no-ads-card';
import { RestoreLink } from '@/components/shop/restore-link';
import { ShopNoticePanel } from '@/components/shop/shop-notice-panel';
import { COIN_PACK_IDS, NO_ADS_PRODUCT_ID, SHOP_PRODUCT_IDS } from '@/constants/shop';
import { coinPackViews, noAdsView, restoreButtonView, storeNoteText } from '@/game-ui/shop-model';
import { useNoAds } from '@/hooks/use-player';
import { NoteLine } from '@/kit/note-line';
import {
  buyProduct,
  dismissShopNotice,
  focusShop,
  restoreShopPurchases,
  useShopState,
} from '@/shop';

/** No Ads is sold only in builds that show ads; without them there is nothing to remove. */
const OFFERED_PRODUCTS = ADS_ENABLED ? SHOP_PRODUCT_IDS : COIN_PACK_IDS;

/**
 * The Shop's items, shared by the Shop tab and the Shop over a level, for the kit's scrolling
 * Screen: Free coins (a rewarded video), the store note (when items are unavailable), the coin
 * packs one per row, smallest first, No Ads (only in builds with ads) and Restore purchases. The
 * store connects each time its screen gains focus, and the result notice shows only while its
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
      <FreeCoinsCard />
      {note === null ? null : <NoteLine text={note} />}
      {coinPackViews(state).map((view) => (
        <CoinPackCard key={view.id} view={view} onBuy={() => buyProduct(view.id)} />
      ))}
      {ADS_ENABLED ? (
        <NoAdsCard view={noAdsCard} onBuy={() => buyProduct(NO_ADS_PRODUCT_ID)} />
      ) : null}
      <RestoreLink view={restore} onPress={restoreShopPurchases} />
      <ShopNoticePanel notice={state.notice} isFocused={isFocused} onDismiss={dismissShopNotice} />
    </>
  );
}
