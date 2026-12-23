import { Text, useTheme } from '@mukeshbuwade1/game-ui';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { type BottleGeometry } from '@/game-ui/bottle-geometry';
import { type HintRole } from '@/game-ui/hint';

type HintMarkerProps = {
  role: HintRole;
  geometry: BottleGeometry;
  reduceMotion: boolean;
};

/** Width of the gold outline, in tube units. */
const OUTLINE_UNITS = 4;
const PULSE_MS = 600;
const MIN_OPACITY = 0.35;
const STEP_SIZE = 22;
/** The step number sits this far above the bottle's top. */
const STEP_GAP = 6;
const STEP_TOP = -(STEP_SIZE + STEP_GAP);
const STEP_NUMBERS: Record<HintRole, string> = { from: '1', to: '2' };

/**
 * A hint on one bottle: a pulsing gold outline and the step's number above it, 1 on the bottle
 * to pour from and 2 on the one to pour into. Steady under Reduce Motion. Decorative: the bottle's
 * label says the same.
 */
export function HintMarker({ role, geometry, reduceMotion }: HintMarkerProps) {
  const { colors } = useTheme();
  const stepColors = { backgroundColor: colors.canvas, borderColor: colors.gold };
  const opacity = useSharedValue(1);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    opacity.set(
      reduceMotion ? 1 : withRepeat(withTiming(MIN_OPACITY, { duration: PULSE_MS }), -1, true),
    );
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  return (
    <View pointerEvents="none" aria-hidden style={styles.layer}>
      <Animated.View style={[styles.layer, pulseStyle]}>
        <Svg width={geometry.width} height={geometry.height} viewBox={geometry.shape.viewBox}>
          <Path
            d={geometry.shape.outerPath}
            fill="none"
            stroke={colors.gold}
            strokeWidth={OUTLINE_UNITS}
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
      <View style={[styles.step, stepColors]}>
        <Text variant="caption" tone="gold">
          {STEP_NUMBERS[role]}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  step: {
    position: 'absolute',
    top: STEP_TOP,
    alignSelf: 'center',
    width: STEP_SIZE,
    height: STEP_SIZE,
    borderRadius: STEP_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
});
