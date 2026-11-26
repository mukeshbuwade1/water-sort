import { CoinCounter } from '@/components/ui/coin-counter';
import { useCoins } from '@/hooks/use-player';

type PlayerCoinCounterProps = {
  /** When set, a green plus button opens the coin shop. */
  onAddPress?: () => void;
};

/** The coin counter showing the player's stored balance. */
export function PlayerCoinCounter({ onAddPress }: PlayerCoinCounterProps) {
  const coins = useCoins();

  return <CoinCounter amount={coins} onAddPress={onAddPress} />;
}
