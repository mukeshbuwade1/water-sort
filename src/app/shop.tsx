import { CoinPill, GameHeader } from '@mukeshbuwade1/game-ui';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useScreenView } from '@/analytics';
import { ShopBody } from '@/components/shop/shop-body';
import { SHOP_TITLE } from '@/game-ui/shop-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useCoins } from '@/hooks/use-player';
import { VioletScreen } from '@/kit/violet-screen';
import { closeShop } from '@/shop';

/**
 * The Shop, opened from Home: Back, the title and the player's coins, then the Shop's items
 * (`ShopBody`). The store connects when the screen gains focus and disconnects when it closes.
 */
export default function ShopScreen() {
  const router = useRouter();
  const coins = useCoins();
  // Back acts once, so a double tap cannot also leave Home.
  const actOnce = useActOnce();
  useScreenView('shop');

  useEffect(() => () => closeShop(), []);

  return (
    <VioletScreen scroll>
      <GameHeader
        title={SHOP_TITLE}
        onBack={() => actOnce(() => router.back())}
        right={<CoinPill amount={coins} />}
      />
      <ShopBody />
    </VioletScreen>
  );
}
