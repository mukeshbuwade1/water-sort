import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  type TabTriggerSlotProps,
  type TabListProps,
} from 'expo-router/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameText } from '@/components/ui/game-text';
import { GameColors, Layout, Radius, Spacing } from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={styles.tabSlot} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton accessibilityLabel="Home">Home</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

// TabTrigger clones its props onto this button but never passes a ref, so the ref type is omitted.
type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & { accessibilityLabel: string };

export function TabButton({ children, isFocused, accessibilityLabel, ...props }: TabButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: isFocused }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.tabButton}>
      <Animated.View
        style={[styles.tabFace, isFocused ? styles.tabFaceFocused : null, animatedStyle]}>
        <GameText variant="label" style={isFocused ? styles.labelFocused : styles.label}>
          {children}
        </GameText>
      </Animated.View>
    </Pressable>
  );
}

export function CustomTabList({ children, ...props }: TabListProps) {
  const insets = useSafeAreaInsets();
  const insetStyle = {
    paddingLeft: insets.left + Spacing.three,
    paddingRight: insets.right + Spacing.three,
    paddingBottom: insets.bottom + Spacing.one,
  };

  return (
    <View {...props} style={[styles.tabList, insetStyle]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tabSlot: {
    flex: 1,
  },
  tabList: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: Spacing.one,
    borderTopWidth: 2,
    borderTopColor: GameColors.gold,
    backgroundColor: GameColors.backgroundTop,
  },
  tabButton: {
    minWidth: Layout.minTouchTarget,
    minHeight: Layout.minTouchTarget,
    justifyContent: 'center',
  },
  tabFace: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
  },
  tabFaceFocused: {
    backgroundColor: GameColors.violetBottom,
  },
  label: {
    color: GameColors.panelCard,
  },
  labelFocused: {
    color: GameColors.white,
  },
});
