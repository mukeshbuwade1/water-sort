import { type Theme, useTheme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { starsAccessibilityLabel } from '@/game-ui/level-outcome';
import { CelebrationRays, RewardStar, Sparkle } from '@/kit/celebration-art';
import { type StarRating } from '@/player/types';

/** The arc, left to right: the middle star is bigger and raised, the others lean outwards. */
const STAR_SLOTS = [
  { key: 'left', size: 64, tilt: -14, delayMs: 160, isRaised: false },
  { key: 'middle', size: 92, tilt: 0, delayMs: 300, isRaised: true },
  { key: 'right', size: 64, tilt: 14, delayMs: 440, isRaised: false },
] as const;
/** A star springs in from this far round from its rest. */
const TWIST_FROM = 25;
const SPRING = { damping: 11, stiffness: 130 };
const ROW_HEIGHT = 116;
const RAYS_SIZE = 300;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: {
      height: ROW_HEIGHT,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: t.space.xs,
    },
    raised: { marginBottom: t.space.xl },
    // Centred on the middle star; the card clips what spills past its edges.
    rays: {
      position: 'absolute',
      top: -RAYS_SIZE / 2 + ROW_HEIGHT / 2 - t.space.md,
      alignSelf: 'center',
      pointerEvents: 'none',
    },
    sparkle: { position: 'absolute', pointerEvents: 'none' },
    sparkleLeft: { left: t.space.xl, top: t.space.md },
    sparkleRight: { right: t.space.xl, top: t.space.xs },
    sparkleRightLow: { right: t.space.xxl + t.space.sm, top: ROW_HEIGHT / 2 },
  });

type StarProps = {
  size: number;
  tilt: number;
  delayMs: number;
  isEarned: boolean;
  reduceMotion: boolean;
};

/** One star of the arc: springs in from a twist, then rests at its tilt. */
function ArcStar({ size, tilt, delayMs, isEarned, reduceMotion }: StarProps) {
  const scale = useSharedValue(reduceMotion ? 1 : 0);
  const rotate = useSharedValue(reduceMotion ? tilt : tilt - TWIST_FROM);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    scale.set(withDelay(delayMs, withSpring(1, SPRING)));
    rotate.set(withDelay(delayMs, withSpring(tilt, SPRING)));
  }, [delayMs, reduceMotion, rotate, scale, tilt]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }, { rotate: `${rotate.get()}deg` }],
  }));

  return (
    <Animated.View style={style}>
      <RewardStar size={size} filled={isEarned} />
    </Animated.View>
  );
}

/** The rays fade in behind the stars as the first one lands. */
function useRaysEntrance(reduceMotion: boolean) {
  const opacity = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!reduceMotion) {
      opacity.set(withDelay(STAR_SLOTS[0].delayMs, withTiming(1, { duration: 400 })));
    }
  }, [opacity, reduceMotion]);

  return useAnimatedStyle(() => ({ opacity: opacity.get() }));
}

type WinStarsProps = {
  stars: StarRating;
  reduceMotion: boolean;
};

/**
 * The level complete popup's three stars in an arc, earned from the left, over gold light rays
 * with a few twinkles. Read as one element: "2 of 3 stars". Under Reduce Motion it is still.
 */
export function WinStars({ stars, reduceMotion }: WinStarsProps) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const raysStyle = useRaysEntrance(reduceMotion);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={starsAccessibilityLabel(stars)}
      style={styles.row}>
      <Animated.View style={[styles.rays, raysStyle]}>
        <CelebrationRays size={RAYS_SIZE} />
      </Animated.View>
      <View style={[styles.sparkle, styles.sparkleLeft]}>
        <Sparkle size={18} color={colors.gold} />
      </View>
      <View style={[styles.sparkle, styles.sparkleRight]}>
        <Sparkle size={12} color={colors.text} />
      </View>
      <View style={[styles.sparkle, styles.sparkleRightLow]}>
        <Sparkle size={14} color={colors.gold} />
      </View>
      {STAR_SLOTS.map((slot, index) => (
        <View key={slot.key} style={slot.isRaised ? styles.raised : null}>
          <ArcStar
            size={slot.size}
            tilt={slot.tilt}
            delayMs={slot.delayMs}
            isEarned={index < stars}
            reduceMotion={reduceMotion}
          />
        </View>
      ))}
    </View>
  );
}
