import { Icon, Text, type Theme, useTheme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { HEADER_TAG_HEIGHT } from '@/components/play/header-tag';
import { timerAccessibilityLabel } from '@/game-ui/level-timer';
import { formatCountdown } from '@/utils/format';

type TimerChipProps = {
  seconds: number;
  /** The last seconds: red, with the alert icon, so colour is not the only cue. */
  isUrgent: boolean;
};

const ICON_SIZE = 12;
/** "00:00" is at most this many em wide, so ticking never moves the chips beside it. */
const COUNTDOWN_WIDTH_EM = 2.9;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    chip: {
      height: HEADER_TAG_HEIGHT,
      borderRadius: t.radius.chip,
      paddingHorizontal: t.space.sm,
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.space.xs,
      backgroundColor: t.colors.sunken,
    },
    urgent: { backgroundColor: t.colors.dangerSoft },
  });

/**
 * The Hard and Pro level countdown, shaped like the header's other tags: a timer icon and "MM:SS", red in
 * the last seconds. Screen readers read it as one timer element; it is not a live region, so it is
 * not announced every second.
 */
export function TimerChip({ seconds, isUrgent }: TimerChipProps) {
  const styles = useThemedStyles(makeStyles);
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const minWidth =
    theme.type.caption.fontSize * COUNTDOWN_WIDTH_EM * Math.min(fontScale, theme.maxFontScale);

  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={timerAccessibilityLabel(seconds)}
      style={[styles.chip, isUrgent && styles.urgent]}>
      <Icon
        name={isUrgent ? 'alert' : 'timer'}
        size={ICON_SIZE}
        color={isUrgent ? 'danger' : 'text'}
      />
      <Text variant="caption" tone={isUrgent ? 'danger' : 'default'} style={{ minWidth }}>
        {formatCountdown(seconds)}
      </Text>
    </View>
  );
}
