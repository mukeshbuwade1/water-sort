import { Icon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { heartsPillAccessibilityLabel } from '@/game-ui/hearts-model';
import { useLivesStatus } from '@/hooks/use-lives-status';
import { formatCountdown, toWholeCount } from '@/utils/format';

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
    // Wide enough for "12:34", so the pill keeps its width as the countdown ticks.
    status: { minWidth: 44 },
  });

/**
 * Home's hearts, in the kit's pill style beside the coins: a red heart with the count and, while a
 * heart is on its way, the countdown to it. It only shows the hearts; with none left, Play opens
 * Out of hearts. Read as one line, such as "Hearts: 3 of 5, next heart in 12 minutes". It ticks
 * every second while it shows.
 */
export function HeartsPill() {
  const styles = useThemedStyles(makeStyles);
  const { lives, nextLifeInSeconds } = useLivesStatus();

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={heartsPillAccessibilityLabel(lives, nextLifeInSeconds)}
      style={styles.pill}>
      <View style={styles.count}>
        <Icon name="heart" size={HEART_SIZE} color="danger" filled />
        <Text variant="label">{String(toWholeCount(lives))}</Text>
      </View>
      {nextLifeInSeconds === null ? null : (
        <>
          <View style={styles.divider} />
          <Text variant="label" tone="muted" align="center" style={styles.status}>
            {formatCountdown(nextLifeInSeconds)}
          </Text>
        </>
      )}
    </View>
  );
}
