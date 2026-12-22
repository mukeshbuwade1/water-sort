import { CoinPill, GameHeader, Screen } from '@mukeshbuwade1/game-ui';
import { useRouter } from 'expo-router';

import { useScreenView } from '@/analytics';
import { ShopBody } from '@/components/shop/shop-body';
import { SHOP_TITLE } from '@/game-ui/shop-model';
import { useActOnce } from '@/hooks/use-act-once';
import { useCoins } from '@/hooks/use-player';
import { useKitStatusBar } from '@/kit/use-kit-status-bar';

/**
 * The Shop over a level, opened by FAILED!'s GET COINS: Back, the title and the player's coins,
 * then the same items as the Shop tab (`ShopBody`). The level stays mounted underneath, and Back
 * (the button or Android back) returns to it. Purchases grant coins exactly as in the tab. It never
 * ends the store connection, so it cannot break the Shop tab's.
 */
export default function CoinShopScreen() {
  const router = useRouter();
  const coins = useCoins();
  // Back acts once, so a double tap cannot also leave the level underneath.
  const actOnce = useActOnce();
  useScreenView('shop');
  useKitStatusBar();

  return (
    <Screen scroll>
      <GameHeader
        title={SHOP_TITLE}
        onBack={() => actOnce(() => router.back())}
        right={<CoinPill amount={coins} />}
      />
      <ShopBody />
    </Screen>
  );
}
