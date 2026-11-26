import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Gradients, Layout, Radius, Shadows, Spacing } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

type RoundIconButtonProps = {
  icon: IconName;
  onPress: () => void;
  /** Read by screen readers; the button shows only an icon. */
  accessibilityLabel: string;
  /** Outer diameter: `sm` 44, `lg` 64. */
  size?: 'sm' | 'lg';
  variant?: 'violet' | 'red';
  /** Short caption on a pill that overlaps the bottom of the disc. */
  badge?: string;
  /** When set, the button is announced as a switch in this on/off state. */
  checked?: boolean;
};

const EDGE_WIDTH = 2;
const RING_WIDTH = 3;
const SIZES = {
  sm: { outer: Layout.minTouchTarget, icon: 20 },
  lg: { outer: 64, icon: 30 },
} as const;
const BADGE_HEIGHT = 22;
const BADGE_OVERLAP = 8;

function discDiameter(outer: number) {
  return outer - 2 * (EDGE_WIDTH + RING_WIDTH);
}

/** Gold-ringed round game button with a white icon on a violet or red disc. */
export function RoundIconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 'sm',
  variant = 'violet',
  badge,
  checked,
}: RoundIconButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
  const isLarge = size === 'lg';
  const isSwitch = checked !== undefined;

  return (
    <Pressable
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={isSwitch ? { checked } : undefined}
      aria-checked={checked}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}>
      <Animated.View style={[styles.content, animatedStyle]}>
        <View style={[styles.ring, isLarge ? styles.ringLg : styles.ringSm]}>
          <LinearGradient
            colors={variant === 'red' ? Gradients.red : Gradients.violet}
            style={[styles.disc, isLarge ? styles.discLg : styles.discSm]}>
            <MaterialCommunityIcons name={icon} size={SIZES[size].icon} color={GameColors.white} />
          </LinearGradient>
        </View>
        {badge ? (
          <View style={styles.badge}>
            <GameText variant="label" numberOfLines={1}>
              {badge}
            </GameText>
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    minWidth: Layout.minTouchTarget,
    minHeight: Layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
  },
  ring: {
    padding: RING_WIDTH,
    borderWidth: EDGE_WIDTH,
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.gold,
    boxShadow: Shadows.raised,
  },
  ringSm: {
    width: SIZES.sm.outer,
    height: SIZES.sm.outer,
    borderRadius: SIZES.sm.outer / 2,
  },
  ringLg: {
    width: SIZES.lg.outer,
    height: SIZES.lg.outer,
    borderRadius: SIZES.lg.outer / 2,
  },
  disc: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  discSm: {
    borderRadius: discDiameter(SIZES.sm.outer) / 2,
  },
  discLg: {
    borderRadius: discDiameter(SIZES.lg.outer) / 2,
  },
  badge: {
    minHeight: BADGE_HEIGHT,
    marginTop: -BADGE_OVERLAP,
    paddingHorizontal: Spacing.two,
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: EDGE_WIDTH,
    borderColor: GameColors.gold,
    backgroundColor: GameColors.ink,
    boxShadow: Shadows.raised,
  },
});
