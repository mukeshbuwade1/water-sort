import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { countdownTextWidth } from '@/components/ui/counter-pill';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Shadows, Spacing, Typography } from '@/constants/theme';
import { timerAccessibilityLabel } from '@/game-ui/level-timer';
import { formatCountdown } from '@/utils/format';

type TimerPillProps = {
  seconds: number;
  /** The last seconds: red fill, white text and the alert icon, so colour is not the only cue. */
  isUrgent: boolean;
};

const ICON_SIZE = 16;
const PILL_MIN_HEIGHT = 26;
const PILL_BORDER = 2;

/**
 * The Hard and Pro level countdown under the level title: a timer glyph and "MM:SS" on a cream
 * pill, red in the last seconds. The digits reserve the width of "00:00", so ticking never shifts
 * the row. Screen readers read it as one timer element; it is not a live region, so it is not
 * announced every second.
 */
export function TimerPill({ seconds, isUrgent }: TimerPillProps) {
  const { fontScale } = useWindowDimensions();
  const minWidth = countdownTextWidth(Typography.label.fontSize, fontScale);

  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={timerAccessibilityLabel(seconds)}
      style={[styles.pill, isUrgent ? styles.pillUrgent : styles.pillNormal]}>
      <MaterialCommunityIcons
        name={isUrgent ? 'timer-alert-outline' : 'timer-outline'}
        size={ICON_SIZE}
        color={isUrgent ? GameColors.white : GameColors.ink}
      />
      <GameText
        variant="label"
        tone={isUrgent ? 'light' : 'dark'}
        numberOfLines={1}
        style={[styles.value, { minWidth }]}>
        {formatCountdown(seconds)}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: PILL_MIN_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.pill,
    borderWidth: PILL_BORDER,
    boxShadow: Shadows.raised,
  },
  pillNormal: {
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.cream,
  },
  pillUrgent: {
    borderColor: GameColors.redEdge,
    backgroundColor: GameColors.redBottom,
  },
  value: {
    textAlign: 'center',
  },
});
