import { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

/**
 * Shared press feedback for game buttons: shrinks on press-in and springs back on release. Wrap the
 * button's visual in an `Animated.View` with `animatedStyle` and pass the handlers to `Pressable`.
 * Reanimated's default `ReduceMotion.System` makes the change instant when Reduce Motion is on.
 */
export function usePressScale() {
  const scale = useSharedValue<number>(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  function onPressIn() {
    scale.set(withTiming(Motion.pressScale, { duration: Motion.pressInMs }));
  }

  function onPressOut() {
    scale.set(withSpring(1));
  }

  return { animatedStyle, onPressIn, onPressOut };
}
