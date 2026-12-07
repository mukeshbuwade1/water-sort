import { CoinCounter } from '@/components/ui/coin-counter';
import { useCoins } from '@/hooks/use-player';

type PlayerCoinCounterProps = {
  /** When set, the counter is a button that opens the coin shop. */
  onPress?: () => void;
};

/** The coin counter showing the player's stored balance. */
export function PlayerCoinCounter({ onPress }: PlayerCoinCounterProps) {
  const coins = useCoins();

  return <CoinCounter amount={coins} onPress={onPress} />;
}
