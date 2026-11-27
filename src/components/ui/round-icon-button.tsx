import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { type ComponentProps, type ReactNode, type Ref } from 'react';
import {
  type AccessibilityState,
  Pressable,
  type PressableInstance,
  StyleSheet,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { playSound } from '@/audio';
import { GameText } from '@/components/ui/game-text';
import {
  GameColors,
  Gradients,
  Layout,
  Opacity,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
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
  /** Decorative glyph drawn before the badge text, such as a coin before a price. */
  badgeIcon?: ReactNode;
  /** When set, the button is announced as a switch in this on/off state. */
  checked?: boolean;
  /** Dims the disc and badge, ignores presses and is announced as disabled. */
  disabled?: boolean;
  /** The pressable, so a screen can move focus to the button. */
  ref?: Ref<PressableInstance>;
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

/** The switch's checked state and the disabled flag, or undefined when neither is set. */
function accessibilityStateFor(
  checked: boolean | undefined,
  disabled: boolean | undefined,
): AccessibilityState | undefined {
  if (checked === undefined && disabled === undefined) {
    return undefined;
  }
  const state: AccessibilityState = {};
  if (checked !== undefined) {
    state.checked = checked;
  }
  if (disabled !== undefined) {
    state.disabled = disabled;
  }
  return state;
}

/**
 * Gold-ringed round game button with a white icon on a violet or red disc. Every press plays the
 * tap sound, right after `onPress`, so a switch turning Sound on is heard and one turning it off is
 * not.
 */
export function RoundIconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 'sm',
  variant = 'violet',
  badge,
  badgeIcon,
  checked,
  disabled,
  ref,
}: RoundIconButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
  const isLarge = size === 'lg';
  const isSwitch = checked !== undefined;

  return (
    <Pressable
      ref={ref}
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={accessibilityStateFor(checked, disabled)}
      aria-checked={checked}
      aria-disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => {
        onPress();
        playSound('tap');
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.pressable}>
      <Animated.View
        style={[styles.content, disabled === true ? styles.disabled : null, animatedStyle]}>
        <View style={[styles.ring, isLarge ? styles.ringLg : styles.ringSm]}>
          <LinearGradient
            colors={variant === 'red' ? Gradients.red : Gradients.violet}
            style={[styles.disc, isLarge ? styles.discLg : styles.discSm]}>
            <MaterialCommunityIcons name={icon} size={SIZES[size].icon} color={GameColors.white} />
          </LinearGradient>
        </View>
        {badge ? (
          <View style={[styles.badge, badgeIcon ? styles.badgeWithIcon : null]}>
            {badgeIcon}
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
  disabled: {
    opacity: Opacity.disabled,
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
  badgeWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
});
