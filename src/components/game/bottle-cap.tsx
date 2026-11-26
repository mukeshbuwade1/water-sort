import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { GameColors } from '@/constants/theme';
import { type BottleGeometry } from '@/game-ui/bottle-geometry';

const CAP_FROM_SCALE = 0.4;
const CAP_SPRING = { dampingRatio: 0.5 } as const;

/**
 * The gold cap on a completed bottle, centred over the lip. It pops in when it mounts; with Reduce
 * Motion on, the spring's default `ReduceMotion.System` shows it at full size at once. Decorative:
 * the bottle's label already says "complete".
 */
export function BottleCap({ geometry }: { geometry: BottleGeometry }) {
  const scale = useSharedValue<number>(CAP_FROM_SCALE);

  useEffect(() => {
    scale.set(withSpring(1, CAP_SPRING));
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const { cap, lip, width } = geometry;
  const frame = {
    left: (width - cap.width) / 2,
    top: (lip.height - cap.height) / 2,
    width: cap.width,
    height: cap.height,
    borderRadius: cap.radius,
    borderWidth: cap.border,
  };

  return (
    <Animated.View pointerEvents="none" aria-hidden style={[styles.cap, frame, animatedStyle]} />
  );
}

const styles = StyleSheet.create({
  cap: {
    position: 'absolute',
    backgroundColor: GameColors.gold,
    borderColor: GameColors.goldEdge,
  },
});
