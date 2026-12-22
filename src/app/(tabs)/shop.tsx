import { CoinPill, GameHeader, Screen } from '@mukeshbuwade1/game-ui';
import { useEffect } from 'react';

import { useScreenView } from '@/analytics';
import { ShopBody } from '@/components/shop/shop-body';
import { SHOP_TITLE } from '@/game-ui/shop-model';
import { useCoins } from '@/hooks/use-player';
import { useKitStatusBar } from '@/kit/use-kit-status-bar';
import { closeShop } from '@/shop';

/**
 * The Shop tab, on the shared kit like Home and Me: the title with the player's coins, then the
 * Shop's items (`ShopBody`) in the kit's scrolling Screen. The store connects on the first focus
 * and stays connected while the tab stays mounted.
 */
export default function ShopScreen() {
  const coins = useCoins();
  useScreenView('shop');
  useKitStatusBar();

  useEffect(() => () => closeShop(), []);

  return (
    <Screen scroll inTabs>
      <GameHeader title={SHOP_TITLE} right={<CoinPill amount={coins} />} />
      <ShopBody />
    </Screen>
  );
}
