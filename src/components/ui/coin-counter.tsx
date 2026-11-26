import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet } from 'react-native';

import { CoinIcon } from '@/components/ui/coin-icon';
import { COUNTER_ICON_SIZE, CounterPill, TRAILING_OVERLAP } from '@/components/ui/counter-pill';
import { GameColors, Gradients, Layout, Shadows } from '@/constants/theme';
import { coinValueWidthEm } from '@/game-ui/coin-count';
import { useCoinCount } from '@/hooks/use-coin-count';
import { formatCoins, groupThousands } from '@/utils/format';

type CoinCounterProps = {
  amount: number;
  /** When set, a green plus button opens the coin shop. */
  onAddPress?: () => void;
};

const PLUS_DISC_SIZE = 30;
const PLUS_DISC_INSET = (Layout.minTouchTarget - PLUS_DISC_SIZE) / 2;

/**
 * Gold coin and cream pill with the player's coins, plus an optional "get more" button. A new
 * `amount` counts up or down from the shown value with a short pulse of the coin and pill; the value
 * reserves the wider of its start and end widths, so the pill holds steady while it counts. Screen
 * readers always hear the target amount.
 */
export function CoinCounter({ amount, onAddPress }: CoinCounterProps) {
  const { shown, countFrom, pulseStyle } = useCoinCount(amount);
  const valueMinWidthEm = Math.max(
    coinValueWidthEm(formatCoins(countFrom)),
    coinValueWidthEm(formatCoins(amount)),
  );

  const plus = onAddPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Get more coins"
      onPress={onAddPress}
      style={styles.plusPressable}>
      <LinearGradient colors={Gradients.green} style={styles.plusDisc}>
        <MaterialCommunityIcons name="plus" size={20} color={GameColors.white} />
      </LinearGradient>
    </Pressable>
  ) : null;

  return (
    <CounterPill
      accessibilityLabel={`Coins: ${groupThousands(amount)}`}
      icon={<CoinIcon size={COUNTER_ICON_SIZE} />}
      value={formatCoins(shown)}
      valueMinWidthEm={valueMinWidthEm}
      groupStyle={pulseStyle}
      trailing={plus}
    />
  );
}

const styles = StyleSheet.create({
  plusPressable: {
    width: Layout.minTouchTarget,
    height: Layout.minTouchTarget,
    marginLeft: -(TRAILING_OVERLAP + PLUS_DISC_INSET),
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusDisc: {
    width: PLUS_DISC_SIZE,
    height: PLUS_DISC_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: PLUS_DISC_SIZE / 2,
    borderWidth: 2,
    borderColor: GameColors.greenEdge,
    boxShadow: Shadows.raised,
  },
});
