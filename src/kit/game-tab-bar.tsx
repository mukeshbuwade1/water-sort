import {
  Icon,
  type IconName,
  TabBar,
  type TabBarProps,
  Text,
  type Theme,
  useFeedback,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';

import { TabBarColors } from '@/constants/theme';

const PILL_WIDTH = 56;
const PILL_HEIGHT = 30;
const ICON_SIZE = 22;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    bar: { backgroundColor: TabBarColors.bar, borderTopColor: TabBarColors.edge },
    item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52 },
    pill: {
      width: PILL_WIDTH,
      height: PILL_HEIGHT,
      borderRadius: PILL_HEIGHT / 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pillActive: { backgroundColor: t.colors.accent },
  });

/**
 * Water Sort's tab bar, option A of the tab bar review: the kit's bar on the gradient's deep violet,
 * to sit under the violet screens. The kit's own bar is a neutral surface with a faint highlight,
 * made for the kit's plain canvas.
 */
export function GameTabBar({ style, ...rest }: TabBarProps) {
  const styles = useThemedStyles(makeStyles);
  // eslint-disable-next-line react/jsx-props-no-spreading -- TabList passes its props (the triggers, style and handlers) through to the bar.
  return <TabBar {...rest} style={[styles.bar, style]} />;
}

type GameTabItemProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  icon: IconName;
  /** Set by the router when this tab is showing. */
  isFocused?: boolean;
};

/**
 * One tab, like the kit's TabBarItem but bolder for the violet: the showing tab's icon is white on
 * a solid accent pill with a white label; the others are lilac (the accent's light tone), never
 * grey.
 */
export function GameTabItem({
  label,
  icon,
  isFocused = false,
  onPress,
  ...rest
}: GameTabItemProps) {
  const styles = useThemedStyles(makeStyles);
  const { trigger } = useFeedback();

  return (
    <Pressable
      {...rest}
      onPress={(event) => {
        if (!isFocused) {
          trigger('tap');
        }
        onPress?.(event);
      }}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      style={styles.item}>
      {/* Keyed, so the pill is drawn afresh when the tab changes: on Android a rounded view that
          gains a background colour after it is drawn (even from transparent) loses its corners,
          which squared the kit's highlight after a tab switch. */}
      <View
        key={isFocused ? 'active' : 'idle'}
        style={[styles.pill, isFocused && styles.pillActive]}>
        <Icon name={icon} size={ICON_SIZE} color={isFocused ? 'onAccent' : 'accentText'} />
      </View>
      <Text variant="caption" tone={isFocused ? 'onAccent' : 'accent'}>
        {label}
      </Text>
    </Pressable>
  );
}
