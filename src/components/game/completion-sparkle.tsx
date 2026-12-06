import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { GlassColors } from '@/constants/theme';
import { type BottleGeometry } from '@/game-ui/bottle-geometry';
import { SPARKLE_MS } from '@/game-ui/constants';

type CompletionSparkleProps = {
  /** A new non-null value replays the burst. A null value never cancels a running burst. */
  token: number | null;
  geometry: BottleGeometry;
  reduceMotion: boolean;
};

/** The four stars sit at the cap's corners and fly out diagonally. */
const STARS = [
  { key: 'top-left', x: -1, y: -1 },
  { key: 'top-right', x: 1, y: -1 },
  { key: 'bottom-left', x: -1, y: 1 },
  { key: 'bottom-right', x: 1, y: 1 },
] as const;

const STAR_SIZE_RATIO = 0.32;
const TRAVEL_RATIO = 0.25;
const DIAGONAL = Math.SQRT1_2;

/**
 * A burst of four gold sparkles around a completed bottle's cap: each fades and scales in, moves
 * outward and fades out. It is not started when Reduce Motion is on. Decorative only: it takes no
 * touches and is hidden from screen readers.
 */
export function CompletionSparkle({ token, geometry, reduceMotion }: CompletionSparkleProps) {
  const progress = useSharedValue<number>(0);

  useEffect(() => {
    if (token === null || reduceMotion) {
      return;
    }
    progress.set(0);
    progress.set(withTiming(1, { duration: SPARKLE_MS, easing: Easing.out(Easing.quad) }));
  }, [progress, reduceMotion, token]);

  if (reduceMotion) {
    return null;
  }

  const size = Math.round(STAR_SIZE_RATIO * geometry.width);
  const travel = TRAVEL_RATIO * geometry.width;
  const centreX = geometry.width / 2;
  const centreY = geometry.cap.centerY;

  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      {STARS.map((star) => (
        <SparkleStar
          key={star.key}
          progress={progress}
          size={size}
          travel={travel}
          origin={{
            left: centreX + (star.x * geometry.cap.width) / 2 - size / 2,
            top: centreY + (star.y * geometry.cap.height) / 2 - size / 2,
            dx: star.x * DIAGONAL,
            dy: star.y * DIAGONAL,
          }}
        />
      ))}
    </View>
  );
}

type SparkleStarProps = {
  progress: SharedValue<number>;
  size: number;
  travel: number;
  /** Top-left corner of the star at rest, and its unit direction of travel. */
  origin: { left: number; top: number; dx: number; dy: number };
};

function SparkleStar({ progress, size, travel, origin }: SparkleStarProps) {
  const { left, top, dx, dy } = origin;
  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const distance = travel * p;
    return {
      opacity: interpolate(p, [0, 0.2, 0.6, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: dx * distance },
        { translateY: dy * distance },
        { scale: interpolate(p, [0, 0.3, 1], [0.3, 1, 0.8]) },
      ],
    };
  });
  const position = { left, top };

  return (
    <Animated.View style={[styles.star, position, animatedStyle]}>
      <MaterialCommunityIcons name="star-four-points" size={size} color={GlassColors.sparkle} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  star: {
    position: 'absolute',
  },
});
