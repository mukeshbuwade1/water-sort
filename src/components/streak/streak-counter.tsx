import { StyleSheet, View } from 'react-native';

import { FlameIcon } from '@/components/ui/flame-icon';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Shadows, Spacing } from '@/constants/theme';
import { isStreakShown, streakCounterLabel, streakValueText } from '@/game-ui/win-streak-model';
import { useWinStreak } from '@/hooks/use-player';

const CHIP_MIN_HEIGHT = 24;
const CHIP_BORDER = 2;
const CHIP_FLAME_SIZE = 18;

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
