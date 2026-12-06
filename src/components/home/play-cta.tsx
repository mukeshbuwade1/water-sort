import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { playSound } from '@/audio';
import { OutlinedText } from '@/components/ui/outlined-text';
import { PlayButtonColors, Shadows } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

type PlayCtaProps = {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
};

const HEIGHT = 84;
const RADIUS = 26;
const FRAME = 6;
const EDGE = 3;
const LABEL_SIZE = 44;
const OUTLINE = 3;
const FACE_COLORS = [
  PlayButtonColors.faceTop,
  PlayButtonColors.faceMid,
  PlayButtonColors.faceBottom,
] as const;
const FACE_LOCATIONS = [0, 0.55, 1] as const;

/**
 * Home's big PLAY button: a glossy lime face inside a cream frame with a tan edge, and the label
 * in white with a dark green outline. It scales down while pressed and plays the tap sound.
 */
export function PlayCta({ label, accessibilityLabel, onPress }: PlayCtaProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        onPress();
        playSound('tap');
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}>
      <Animated.View style={[styles.frame, animatedStyle]}>
        <LinearGradient colors={FACE_COLORS} locations={FACE_LOCATIONS} style={styles.face}>
          <View style={styles.gloss} />
          <OutlinedText
            variant="title"
            outline={PlayButtonColors.labelOutline}
            width={OUTLINE}
            style={styles.label}>
            {label}
          </OutlinedText>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    height: HEIGHT,
    alignSelf: 'stretch',
  },
  frame: {
    flex: 1,
    padding: FRAME,
    borderRadius: RADIUS,
    borderWidth: EDGE,
    borderColor: PlayButtonColors.frameEdge,
    backgroundColor: PlayButtonColors.frame,
    boxShadow: Shadows.raised,
  },
  face: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS - FRAME - EDGE,
    overflow: 'hidden',
  },
  gloss: {
    position: 'absolute',
    top: 4,
    left: 10,
    right: 10,
    height: '34%',
    borderRadius: RADIUS,
    backgroundColor: PlayButtonColors.gloss,
  },
  label: {
    fontSize: LABEL_SIZE,
    lineHeight: Math.round(LABEL_SIZE * 1.2),
  },
});
