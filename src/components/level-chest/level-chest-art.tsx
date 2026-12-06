import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import {
  CHEST_VIEW_BOX,
  ChestBodyShapes,
  ChestFaceGradient,
  ChestGemGradient,
  ChestLidShapes,
  ChestSparkles,
  GLOW,
  LID_HINGE,
  type LevelChestKind,
} from '@/components/level-chest/level-chest-shapes';
import { LevelChestColors } from '@/constants/theme';
import { useSvgId } from '@/hooks/use-svg-id';

type LevelChestArtProps = {
  kind: LevelChestKind;
  /** Width and height in points. */
  size: number;
  /** 0 while closed, 1 once open: lifts and tilts the lid and blooms the glow. */
  openProgress: SharedValue<number>;
  /** The body's scale, for its pulse as it opens. */
  bodyScale: SharedValue<number>;
};

/** The open lid lifts by this share of the art's size and tilts back by this many degrees. */
const LID_LIFT_RATIO = 0.18;
const LID_TILT_DEG = 10;
/** The glow grows from this scale as it fades in. */
const GLOW_FROM_SCALE = 0.6;
/**
 * The glow's opacity at its centre; it fades out to its edge, holding some strength round the
 * chest's sides (the middle stop) so the halo shows outside the chest.
 */
const GLOW_CENTRE_OPACITY = 0.85;
const GLOW_MID = { offset: 0.6, opacity: 0.55 } as const;

/**
 * The COMPLETED! level chest: a glow, the body (with the dark inside and coins) and the lid, as
 * separate layers in a `size` square, plus the big chest's static sparkles on top. Only view
 * transforms and opacity animate: the lid lifts and tilts back from its hinge (its bottom-left
 * corner), the glow fades in and grows, and the body scales, all inside the art's box. Decorative:
 * the block that shows it carries the label.
 */
export function LevelChestArt({ kind, size, openProgress, bodyScale }: LevelChestArtProps) {
  const glowId = useSvgId('chest-glow');
  const bodyFaceId = useSvgId('chest-body-face');
  const lidFaceId = useSvgId('chest-lid-face');
  const gemId = useSvgId('chest-gem');
  const lift = size * LID_LIFT_RATIO;

  const glowStyle = useAnimatedStyle(() => ({
    opacity: openProgress.get(),
    transform: [{ scale: interpolate(openProgress.get(), [0, 1], [GLOW_FROM_SCALE, 1]) }],
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bodyScale.get() }],
  }));
  const lidStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -lift * openProgress.get() },
      { rotate: `${-LID_TILT_DEG * openProgress.get()}deg` },
    ],
  }));
  const layerSize = { width: size, height: size };

  return (
    <View aria-hidden style={[styles.box, layerSize]}>
      <Animated.View style={[styles.layer, glowStyle]}>
        <Svg width={size} height={size} viewBox={CHEST_VIEW_BOX}>
          <Defs>
            <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <Stop
                offset="0"
                stopColor={LevelChestColors.glow}
                stopOpacity={GLOW_CENTRE_OPACITY}
              />
              <Stop
                offset={GLOW_MID.offset}
                stopColor={LevelChestColors.glow}
                stopOpacity={GLOW_MID.opacity}
              />
              <Stop offset="1" stopColor={LevelChestColors.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={GLOW.cx} cy={GLOW.cy} r={GLOW.r} fill={`url(#${glowId})`} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, bodyStyle]}>
        <Svg width={size} height={size} viewBox={CHEST_VIEW_BOX}>
          <Defs>
            <ChestFaceGradient id={bodyFaceId} kind={kind} />
          </Defs>
          <ChestBodyShapes kind={kind} faceId={bodyFaceId} />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.layer, styles.lidHinge, lidStyle]}>
        <Svg width={size} height={size} viewBox={CHEST_VIEW_BOX}>
          <Defs>
            <ChestFaceGradient id={lidFaceId} kind={kind} />
            <ChestGemGradient id={gemId} />
          </Defs>
          <ChestLidShapes kind={kind} faceId={lidFaceId} gemId={gemId} />
        </Svg>
      </Animated.View>
      {kind === 'big' ? (
        <View style={styles.layer}>
          <Svg width={size} height={size} viewBox={CHEST_VIEW_BOX}>
            <ChestSparkles />
          </Svg>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    pointerEvents: 'none',
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  lidHinge: {
    transformOrigin: `${LID_HINGE.x * 100}% ${LID_HINGE.y * 100}%`,
  },
});
