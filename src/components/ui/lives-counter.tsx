import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { COUNTER_ICON_SIZE, CounterPill } from '@/components/ui/counter-pill';
import { GameText } from '@/components/ui/game-text';
import { GameColors } from '@/constants/theme';
import { heartsPillAccessibilityLabel } from '@/game-ui/hearts-model';
import { formatCountdown, toWholeCount } from '@/utils/format';

type LivesCounterProps = {
  lives: number;
  /** Seconds until the next life refills, or null when lives are full. */
  nextLifeInSeconds: number | null;
  /** When set, the whole counter is one button that runs this. */
  onPress?: () => void;
};

/** Red heart with the hearts count and a cream pill showing FULL or the refill countdown. */
export function LivesCounter({ lives, nextLifeInSeconds, onPress }: LivesCounterProps) {
  const heart = (
    <View style={styles.heart}>
      <MaterialCommunityIcons name="heart" size={COUNTER_ICON_SIZE} color={GameColors.redBottom} />
      <View style={styles.count}>
        <GameText variant="label" numberOfLines={1}>
          {toWholeCount(lives)}
        </GameText>
      </View>
    </View>
  );

  return (
    <CounterPill
      accessibilityLabel={heartsPillAccessibilityLabel(lives, nextLifeInSeconds)}
      icon={heart}
      value={nextLifeInSeconds === null ? 'FULL' : formatCountdown(nextLifeInSeconds)}
      reserveCountdownWidth
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  heart: {
    width: COUNTER_ICON_SIZE,
    height: COUNTER_ICON_SIZE,
  },
  count: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
