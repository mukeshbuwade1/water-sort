import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { playSound } from '@/audio';
import { GlossColors, ProfileTileColors } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';
import { useSvgId } from '@/hooks/use-svg-id';

type ProfileTileButtonProps = {
  size: number;
  onPress: () => void;
};

/** Drawn on a 56-unit square. */
const BOX = 56;
const HEAD = { cx: 28, cy: 20.5, r: 8.5 } as const;
const SHOULDERS = 'M14 42.5c1.5-7.8 7.3-11.6 14-11.6s12.5 3.8 14 11.6z';

/**
 * Home's profile button: a glossy pink rounded square on a darker edge, round a lavender square
 * with a white figure. It scales down while pressed and plays the tap sound.
 */
export function ProfileTileButton({ size, onPress }: ProfileTileButtonProps) {
  const frameId = useSvgId('tile-frame');
  const innerId = useSvgId('tile-inner');
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
  const boxStyle = { width: size, height: size };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profile"
      onPress={() => {
        onPress();
        playSound('tap');
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}>
      <Animated.View style={[boxStyle, animatedStyle]}>
        <Svg width={size} height={size} viewBox={`0 0 ${BOX} ${BOX}`}>
          <Defs>
            <LinearGradient id={frameId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={ProfileTileColors.frameTop} />
              <Stop offset="1" stopColor={ProfileTileColors.frameBottom} />
            </LinearGradient>
            <LinearGradient id={innerId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={ProfileTileColors.innerTop} />
              <Stop offset="1" stopColor={ProfileTileColors.innerBottom} />
            </LinearGradient>
          </Defs>
          <Rect x={2} y={5} width={52} height={49} rx={13} fill={ProfileTileColors.frameEdge} />
          <Rect x={2} y={2} width={52} height={49} rx={13} fill={`url(#${frameId})`} />
          <Rect
            x={7.5}
            y={7}
            width={41}
            height={39}
            rx={8}
            fill={`url(#${innerId})`}
            stroke={ProfileTileColors.innerRim}
            strokeWidth={1.6}
          />
          <Path d={SHOULDERS} fill={ProfileTileColors.figureShade} transform="translate(0 1.2)" />
          <Path d={SHOULDERS} fill={ProfileTileColors.figure} />
          <Circle cx={HEAD.cx} cy={HEAD.cy + 1} r={HEAD.r} fill={ProfileTileColors.figureShade} />
          <Circle cx={HEAD.cx} cy={HEAD.cy} r={HEAD.r} fill={ProfileTileColors.figure} />
          <Ellipse cx={28} cy={9} rx={18} ry={3.5} fill={GlossColors.dome} />
        </Svg>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
