import { StyleSheet, View } from 'react-native';

import { COUNTER_ICON_SIZE, CounterPill } from '@/components/ui/counter-pill';
import { HeartIcon } from '@/components/ui/heart-icon';
import { OutlinedText } from '@/components/ui/outlined-text';
import { CounterColors } from '@/constants/theme';
import { heartsPillAccessibilityLabel } from '@/game-ui/hearts-model';
import { formatCountdown, toWholeCount } from '@/utils/format';

type LivesCounterProps = {
  lives: number;
  /** Seconds until the next life refills, or null when lives are full. */
  nextLifeInSeconds: number | null;
  /** When set, the whole counter is one button that runs this. */
  onPress?: () => void;
};

/** Candy heart with the hearts count and a cream pill showing FULL or the refill countdown. */
export function LivesCounter({ lives, nextLifeInSeconds, onPress }: LivesCounterProps) {
  const heart = (
    <View style={styles.heart}>
      <HeartIcon size={COUNTER_ICON_SIZE} />
      <View style={styles.count}>
        <OutlinedText
          variant="body"
          outline={CounterColors.heartNumberOutline}
          width={1.5}
          style={styles.number}>
          {String(toWholeCount(lives))}
        </OutlinedText>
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
    paddingBottom: 2,
  },
  number: {
    fontSize: 17,
    lineHeight: 21,
  },
});
