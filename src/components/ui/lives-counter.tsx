import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { COUNTER_ICON_SIZE, CounterPill } from '@/components/ui/counter-pill';
import { GameText } from '@/components/ui/game-text';
import { GameColors } from '@/constants/theme';
import { formatCountdown, livesAccessibilityLabel, toWholeCount } from '@/utils/format';

type LivesCounterProps = {
  lives: number;
  /** Seconds until the next life refills, or null when lives are full. */
  nextLifeInSeconds: number | null;
};

/** Red heart with the lives count and a cream pill showing FULL or the refill countdown. */
export function LivesCounter({ lives, nextLifeInSeconds }: LivesCounterProps) {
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
      accessibilityLabel={livesAccessibilityLabel(lives, nextLifeInSeconds)}
      icon={heart}
      value={nextLifeInSeconds === null ? 'FULL' : formatCountdown(nextLifeInSeconds)}
      reserveCountdownWidth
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
