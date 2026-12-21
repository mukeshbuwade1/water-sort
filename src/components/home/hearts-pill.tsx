import { Icon, Text, useFeedback, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { Pressable, StyleSheet, View } from 'react-native';

import { heartsPillAccessibilityLabel } from '@/game-ui/hearts-model';
import { useLivesStatus } from '@/hooks/use-lives-status';
import { formatCountdown, toWholeCount } from '@/utils/format';

type HeartsPillProps = {
  /** Opens HEARTS, or OUT OF HEARTS with no heart left. */
  onPress: () => void;
};

/** The kit's coin pill's height, so the two sit level in Home's bar. */
const PILL_HEIGHT = 36;
const HEART_SIZE = 18;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    pill: {
      height: PILL_HEIGHT,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.line,
      paddingHorizontal: t.space.md,
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.space.sm,
    },
    count: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs },
    divider: {
      width: StyleSheet.hairlineWidth,
      alignSelf: 'stretch',
      backgroundColor: t.colors.line,
    },
    // Wide enough for "Full" and "12:34", so the pill keeps its width as the countdown ticks.
    status: { minWidth: 44 },
    pressed: { opacity: 0.7 },
  });

/**
 * Home's hearts, in the kit's pill style beside the coins: a red heart with the count, then "Full"
 * or the countdown to the next heart. One button, read as "Hearts: 3 of 5, next heart in 12
 * minutes". It ticks every second while it shows.
 */
export function HeartsPill({ onPress }: HeartsPillProps) {
  const styles = useThemedStyles(makeStyles);
  const { trigger } = useFeedback();
  const { lives, nextLifeInSeconds } = useLivesStatus();

  return (
    <Pressable
      onPress={() => {
        trigger('tap');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={heartsPillAccessibilityLabel(lives, nextLifeInSeconds)}
      hitSlop={4}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <View style={styles.count}>
        <Icon name="heart" size={HEART_SIZE} color="danger" filled />
        <Text variant="label">{String(toWholeCount(lives))}</Text>
      </View>
      <View style={styles.divider} />
      <Text variant="label" tone="muted" align="center" style={styles.status}>
        {nextLifeInSeconds === null ? 'Full' : formatCountdown(nextLifeInSeconds)}
      </Text>
    </Pressable>
  );
}
