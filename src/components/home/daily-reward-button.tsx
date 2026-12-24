import { IconButton } from '@mukeshbuwade1/game-ui';
import { type Ref, useEffect } from 'react';
import { type ViewInstance } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { dailyRewardButtonLabel } from '@/game-ui/daily-reward-model';

/** How far the gift grows when the reward lands in it, then springs back. */
const PULSE_SCALE = 1.25;
const PULSE_UP_MS = 120;

type DailyRewardButtonProps = {
  canClaim: boolean;
  onPress: () => void;
  /** Changes each time the daily reward lands in the button; each change plays the pulse. */
  pulseKey: number;
  /** The button's box, measured to fly the reward into it. */
  ref?: Ref<ViewInstance>;
};

/**
 * Home's daily reward button, under Settings: a gift with a dot while today's reward waits. Its
 * label says which ("Daily reward, ready to claim"). It pulses when the closing popup lands in it.
 */
export function DailyRewardButton({ canClaim, onPress, pulseKey, ref }: DailyRewardButtonProps) {
  const scale = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  useEffect(() => {
    if (pulseKey > 0) {
      scale.set(
        withSequence(
          withTiming(PULSE_SCALE, { duration: PULSE_UP_MS }),
          withSpring(1, { damping: 8, stiffness: 220 }),
        ),
      );
    }
  }, [pulseKey, scale]);

  return (
    <Animated.View ref={ref} collapsable={false} style={pulseStyle}>
      <IconButton
        icon="gift"
        label={dailyRewardButtonLabel(canClaim)}
        variant="surface"
        badge={canClaim ? '!' : undefined}
        onPress={onPress}
      />
    </Animated.View>
  );
}
