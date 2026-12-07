import { type ReactNode, type Ref } from 'react';
import {
  type AccessibilityState,
  Pressable,
  type PressableInstance,
  StyleSheet,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { playSound } from '@/audio';
import { CandyBadge } from '@/components/ui/candy-badge';
import { type IconName } from '@/components/ui/game-icon';
import { GameText } from '@/components/ui/game-text';
import {
  type BadgeColorName,
  GameColors,
  Layout,
  Opacity,
  Radius,
  Shadows,
  Spacing,
} from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

export type { IconName } from '@/components/ui/game-icon';

type RoundIconButtonProps = {
  icon: IconName;
  onPress: () => void;
  /** Read by screen readers; the button shows only an icon. */
  accessibilityLabel: string;
  /** Outer diameter: `sm` 44, `md` 50, `lg` 64. */
  size?: 'sm' | 'md' | 'lg';
  /** The badge colour: violet for most jobs, mint for adding and playing, pink for buying. */
  variant?: BadgeColorName;
  /** Short caption on a pill that overlaps the bottom of the disc. */
  badge?: string;
  /** Decorative glyph drawn before the badge text, such as a coin before a price. */
  badgeIcon?: ReactNode;
  /** When set, the button is announced as a switch in this on/off state. */
  checked?: boolean;
  /** Dims the disc and badge, ignores presses and is announced as disabled. */
  disabled?: boolean;
  /** Sets the badge in a tan ring, as on the header buttons. */
  ringed?: boolean;
  /** The pressable, so a screen can move focus to the button. */
  ref?: Ref<PressableInstance>;
};

const EDGE_WIDTH = 2;
const OUTER = { sm: Layout.minTouchTarget, md: 50, lg: 64 } as const;
const BADGE_HEIGHT = 22;
const BADGE_OVERLAP = 8;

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
 * Round Candy Glass game button: a glossy domed badge on its darker edge, with a white glyph. Every
 * press plays the tap sound, right after `onPress`, so a switch turning Sound on is heard and one
 * turning it off is not.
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
  ringed,
  ref,
}: RoundIconButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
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
        <CandyBadge size={OUTER[size]} variant={variant} icon={icon} ringed={ringed} />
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
