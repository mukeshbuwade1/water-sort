import { CoinIcon } from '@/components/ui/coin-icon';
import { COUNTER_ICON_SIZE, CounterPill } from '@/components/ui/counter-pill';
import { coinValueWidthEm } from '@/game-ui/coin-count';
import { useCoinCount } from '@/hooks/use-coin-count';
import { formatCoins, groupThousands } from '@/utils/format';

type CoinCounterProps = {
  amount: number;
  /** When set, the whole counter is a button that opens the coin shop. */
  onPress?: () => void;
};

/**
 * Gold coin and cream pill with the player's coins. A new `amount` counts up or down from the shown
 * value with a short pulse of the coin and pill; the value reserves the wider of its start and end
 * widths, so the pill holds steady while it counts. Screen readers always hear the target amount.
 */
export function CoinCounter({ amount, onPress }: CoinCounterProps) {
  const { shown, countFrom, pulseStyle } = useCoinCount(amount);
  const valueMinWidthEm = Math.max(
    coinValueWidthEm(formatCoins(countFrom)),
    coinValueWidthEm(formatCoins(amount)),
  );

  return (
    <CounterPill
      accessibilityLabel={`Coins: ${groupThousands(amount)}`}
      accessibilityHint={onPress ? 'Opens the Shop to get more coins.' : undefined}
      icon={<CoinIcon size={COUNTER_ICON_SIZE} />}
      value={formatCoins(shown)}
      valueMinWidthEm={valueMinWidthEm}
      groupStyle={pulseStyle}
      onPress={onPress}
    />
  );
}
