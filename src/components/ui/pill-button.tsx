import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { type Ref } from 'react';
import { Pressable, type PressableInstance, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { playSound } from '@/audio';
import { GameText } from '@/components/ui/game-text';
import { type IconName } from '@/components/ui/round-icon-button';
import { GameColors, Gradients, Opacity, Radius, Shadows, Spacing } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

type PillButtonProps = {
  label: string;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'green' | 'red' | 'violet';
  /** Glyph shown left of the label. */
  icon?: IconName;
  /** Height: `md` 52, `lg` 72. */
  size?: 'md' | 'lg';
  disabled?: boolean;
  /** Shrinks a label that does not fit (down to 60%) instead of cutting it off. */
  fitLabel?: boolean;
  /** The pressable, so a screen can move focus to the button. */
  ref?: Ref<PressableInstance>;
};

/** Height of the darker 3D lip under the gradient face. */
const LIP_HEIGHT = 4;
const ICON_SIZE = { md: 22, lg: 30 } as const;
const FIT_LABEL_MIN_FONT_SCALE = 0.6;

/**
 * Chunky gradient pill button with a darker bottom lip, for primary game actions. Every press plays
 * the tap sound, right after `onPress`.
 */
export function PillButton({
  label,
  onPress,
  accessibilityLabel,
  variant = 'green',
  icon,
  size = 'md',
  disabled = false,
  fitLabel = false,
  ref,
}: PillButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
  const isLarge = size === 'lg';
  const edgeStyle = {
    green: styles.edgeGreen,
    red: styles.edgeRed,
    violet: styles.edgeViolet,
  }[variant];

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        onPress();
        playSound('tap');
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[
        isLarge ? styles.pressableLg : styles.pressableMd,
        disabled ? styles.disabled : null,
      ]}>
      <Animated.View style={[styles.edge, edgeStyle, animatedStyle]}>
        <LinearGradient colors={Gradients[variant]} style={styles.face}>
          {icon ? (
            <MaterialCommunityIcons name={icon} size={ICON_SIZE[size]} color={GameColors.white} />
          ) : null}
          {fitLabel ? (
            <GameText
              variant={isLarge ? 'heading' : 'body'}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={FIT_LABEL_MIN_FONT_SCALE}>
              {label}
            </GameText>
          ) : (
            <GameText variant={isLarge ? 'heading' : 'body'} numberOfLines={1}>
              {label}
            </GameText>
          )}
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressableMd: {
    height: 52,
    minWidth: 120,
  },
  pressableLg: {
    height: 72,
    minWidth: 220,
  },
  disabled: {
    opacity: Opacity.disabled,
  },
  edge: {
    flex: 1,
    paddingBottom: LIP_HEIGHT,
    borderRadius: Radius.pill,
    boxShadow: Shadows.raised,
  },
  edgeGreen: {
    backgroundColor: GameColors.greenEdge,
  },
  edgeRed: {
    backgroundColor: GameColors.redEdge,
  },
  edgeViolet: {
    backgroundColor: GameColors.violetEdge,
  },
  face: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
  },
});
