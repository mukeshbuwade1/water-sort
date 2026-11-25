import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { type TabListProps, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameText } from '@/components/ui/game-text';
import { type IconName } from '@/components/ui/round-icon-button';
import { GameColors, Layout, Radius, Shadows, Spacing, TextShadows } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

const TOP_BORDER = 3;
const TRIGGER_MIN_HEIGHT = 60;
const FACE_MIN_HEIGHT = 56;
/** How far the active tile rises; it stays inside the bar's top padding. */
const ACTIVE_LIFT = 6;
const ICON_SIZE = { inactive: 28, active: 36 };
const LABEL_MIN_FONT_SCALE = 0.75;

/**
 * The game's bottom tab bar: a violet strip with a gold top edge. The bar background spans the
 * window, while the triggers sit in a row capped at the content width and centred. It pads for the
 * bottom, left and right safe areas, because `TabList asChild` leaves them to its child.
 */
export function GameTabBar({ children, ...props }: TabListProps) {
  const insets = useSafeAreaInsets();
  const insetStyle = {
    paddingBottom: Math.max(insets.bottom, Spacing.two),
    paddingLeft: insets.left + Spacing.two,
    paddingRight: insets.right + Spacing.two,
  };

  return (
    <View {...props} accessibilityRole="tablist" style={[styles.bar, insetStyle]}>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

// TabTrigger clones its props onto this button but never passes a ref, so the ref type is omitted.
type GameTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & {
  icon: IconName;
  label: string;
};

/**
 * One tab in `GameTabBar`. `TabTrigger asChild` supplies `isFocused`, `onPress`, `onLongPress` and
 * (for web links) `href`. The active tab is a raised lavender tile with a larger white icon.
 */
export function GameTabButton({ icon, label, isFocused = false, ...props }: GameTabButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      // react-native-web reads only aria-selected, so the selected state needs both props.
      aria-selected={isFocused}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.trigger}>
      <Animated.View style={[styles.face, isFocused ? styles.faceActive : null, animatedStyle]}>
        <MaterialCommunityIcons
          name={icon}
          size={isFocused ? ICON_SIZE.active : ICON_SIZE.inactive}
          color={isFocused ? GameColors.white : GameColors.panelCard}
          style={isFocused ? styles.iconActive : null}
        />
        <GameText
          variant="label"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={LABEL_MIN_FONT_SCALE}
          style={isFocused ? null : styles.labelInactive}>
          {label}
        </GameText>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingTop: Spacing.two,
    borderTopWidth: TOP_BORDER,
    borderTopColor: GameColors.gold,
    backgroundColor: GameColors.panel,
  },
  row: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: Layout.maxContentWidth,
    alignSelf: 'center',
  },
  trigger: {
    flex: 1,
    minWidth: Layout.minTouchTarget,
    minHeight: TRIGGER_MIN_HEIGHT,
    justifyContent: 'center',
  },
  face: {
    minHeight: FACE_MIN_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.one,
    marginHorizontal: Spacing.one,
  },
  faceActive: {
    top: -ACTIVE_LIFT,
    borderRadius: Radius.lg,
    backgroundColor: GameColors.violetLight,
    boxShadow: Shadows.raised,
  },
  iconActive: TextShadows.label,
  labelInactive: {
    color: GameColors.panelCard,
  },
});
