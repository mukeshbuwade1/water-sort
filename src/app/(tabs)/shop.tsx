import { useScreenView } from '@/analytics';
import { PlaceholderTabScreen } from '@/components/navigation/placeholder-tab-screen';

export default function ShopScreen() {
  useScreenView('shop');

  return (
    <PlaceholderTabScreen title="SHOP" icon="storefront" message="Coin packs are coming soon!" />
  );
}
