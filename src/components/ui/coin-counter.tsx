import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { COUNTER_ICON_SIZE, CounterPill, TRAILING_OVERLAP } from '@/components/ui/counter-pill';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Gradients, Layout, Shadows } from '@/constants/theme';
import { formatCoins, groupThousands } from '@/utils/format';

type CoinCounterProps = {
  amount: number;
  /** When set, a green plus button opens the coin shop. */
  onAddPress?: () => void;
};

const PLUS_DISC_SIZE = 30;
const PLUS_DISC_INSET = (Layout.minTouchTarget - PLUS_DISC_SIZE) / 2;

/** Gold coin and cream pill with the player's coins, plus an optional "get more" button. */
export function CoinCounter({ amount, onAddPress }: CoinCounterProps) {
  const coin = (
    <View style={styles.coin}>
      <GameText variant="label" tone="dark" style={styles.coinLetter}>
        C
      </GameText>
    </View>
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
      icon={coin}
      value={formatCoins(amount)}
      trailing={plus}
    />
  );
}

const styles = StyleSheet.create({
  coin: {
    width: COUNTER_ICON_SIZE,
    height: COUNTER_ICON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: COUNTER_ICON_SIZE / 2,
    borderWidth: 2,
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.gold,
    boxShadow: Shadows.raised,
  },
  coinLetter: {
    color: GameColors.goldEdge,
  },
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
