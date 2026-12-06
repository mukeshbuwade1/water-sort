import { StyleSheet, View } from 'react-native';

import { COUNTER_ICON_SIZE, CounterPill } from '@/components/ui/counter-pill';
import { FlameIcon } from '@/components/ui/flame-icon';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Shadows, Spacing } from '@/constants/theme';
import { isStreakShown, streakCounterLabel, streakValueText } from '@/game-ui/win-streak-model';
import { useWinStreak } from '@/hooks/use-player';

/** The Home calendar button's height (an `lg` RoundIconButton), so the counter lines up with it. */
const HOME_ROW_HEIGHT = 64;
const CHIP_MIN_HEIGHT = 24;
const CHIP_BORDER = 2;
const CHIP_FLAME_SIZE = 18;

/**
 * Home's win streak counter: a flame on the cream counter pill with the current streak, read as
 * one text element. It sits in a wrapper as tall as the calendar button, centred, so it lines up
 * with the middle of the disc. With no streak it renders nothing and takes no space. It updates
 * as soon as the stored streak changes.
 */
export function PlayerStreakCounter() {
  const winStreak = useWinStreak();
  if (!isStreakShown(winStreak)) {
    return null;
  }

  return (
    <View style={styles.counterWrapper}>
      <CounterPill
        accessibilityLabel={streakCounterLabel(winStreak)}
        icon={<FlameIcon size={COUNTER_ICON_SIZE} />}
        value={streakValueText(winStreak)}
      />
    </View>
  );
}

/**
 * The level header's win streak chip, next to the tier pill and with its look: a flame and the
 * current streak on an ink pill with a gold rim, read as one text element. With no streak it
 * renders nothing.
 */
export function PlayerStreakChip() {
  const winStreak = useWinStreak();
  if (!isStreakShown(winStreak)) {
    return null;
  }

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={streakCounterLabel(winStreak)}
      style={styles.chip}>
      <FlameIcon size={CHIP_FLAME_SIZE} />
      <GameText variant="label" numberOfLines={1}>
        {streakValueText(winStreak)}
      </GameText>
    </View>
  );
}

const styles = StyleSheet.create({
  counterWrapper: {
    height: HOME_ROW_HEIGHT,
    justifyContent: 'center',
  },
  chip: {
    minHeight: CHIP_MIN_HEIGHT,
    paddingHorizontal: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    borderRadius: Radius.pill,
    borderWidth: CHIP_BORDER,
    borderColor: GameColors.gold,
    backgroundColor: GameColors.ink,
    boxShadow: Shadows.raised,
  },
});
