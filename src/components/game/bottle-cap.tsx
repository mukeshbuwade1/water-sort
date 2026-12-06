import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Rect, Stop } from 'react-native-svg';

import { GlassColors, GlossColors } from '@/constants/theme';
import { type BottleGeometry, FLASK_STOPPER } from '@/game-ui/bottle-geometry';
import { useSvgId } from '@/hooks/use-svg-id';

const CAP_FROM_SCALE = 0.4;
const CAP_SPRING = { dampingRatio: 0.5 } as const;
const { x, width, height, radius, edge } = FLASK_STOPPER;
const VIEW_BOX = `0 0 ${width} ${height + edge}`;
const SPARK = { cx: 10, cy: 3.5, rx: 6, ry: 2 } as const;

/**
 * The gold stopper on a completed bottle, over the lip: a gold gradient pill on a darker edge with
 * a white glint. It pops in when it mounts; with Reduce Motion on, the spring's default
 * `ReduceMotion.System` shows it at full size at once. Decorative: the bottle's label already says
 * "complete".
 */
export function BottleCap({ geometry }: { geometry: BottleGeometry }) {
  const gradientId = useSvgId('stopper');
  const scale = useSharedValue<number>(CAP_FROM_SCALE);

  useEffect(() => {
    scale.set(withSpring(1, CAP_SPRING));
  }, [scale]);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const unit = geometry.scale;
  const frame = {
    left: x * unit,
    top: FLASK_STOPPER.y * unit,
    width: width * unit,
    height: (height + edge) * unit,
  };

  return (
    <Animated.View pointerEvents="none" aria-hidden style={[styles.cap, frame, animatedStyle]}>
      <Svg width={frame.width} height={frame.height} viewBox={VIEW_BOX}>
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={GlassColors.stopperTop} />
            <Stop offset="1" stopColor={GlassColors.stopperBottom} />
          </LinearGradient>
        </Defs>
        <Rect
          x={0}
          y={edge}
          width={width}
          height={height}
          rx={radius}
          fill={GlassColors.stopperEdge}
        />
        <Rect x={0} y={0} width={width} height={height} rx={radius} fill={`url(#${gradientId})`} />
        <Ellipse cx={SPARK.cx} cy={SPARK.cy} rx={SPARK.rx} ry={SPARK.ry} fill={GlossColors.spark} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cap: {
    position: 'absolute',
  },
});
