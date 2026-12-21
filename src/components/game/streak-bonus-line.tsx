import { Icon, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { Motion } from '@/constants/theme';
import { STREAK_BONUS_DELAY_MS } from '@/game-ui/constants';
import { useEntrance } from '@/game-ui/use-entrance';
import { type StreakBonus, streakBonusLabel, streakBonusText } from '@/game-ui/win-streak-model';

type StreakBonusLineProps = {
  bonus: StreakBonus;
  reduceMotion: boolean;
};

const FLAME_SIZE = 20;
/** The line rises this far into place. */
const LINE_RISE = 12;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    line: {
      maxWidth: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.space.xs,
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.goldSoft,
      paddingVertical: t.space.xs,
      paddingHorizontal: t.space.md,
    },
    text: { flexShrink: 1 },
  });

/**
 * The win streak line under the level complete reward, `Win streak x5! +50` with a flame on a gold
 * pill, read as one element. It rises in `STREAK_BONUS_DELAY_MS` after the card appears, as the
 * reward counts up to include the bonus; it is laid out (transparent) from the first frame, so
 * nothing moves when it shows. Under Reduce Motion it shows at once.
 */
export function StreakBonusLine({ bonus, reduceMotion }: StreakBonusLineProps) {
  const styles = useThemedStyles(makeStyles);
  const entrance = useEntrance({
    reduceMotion,
    delayMs: STREAK_BONUS_DELAY_MS,
    durationMs: Motion.overlayRiseMs,
    riseFrom: LINE_RISE,
  });

  return (
    <Animated.View
      accessible
      accessibilityRole="text"
      accessibilityLabel={streakBonusLabel(bonus)}
      style={[styles.line, entrance]}>
      <Icon name="flame" size={FLAME_SIZE} color="gold" filled />
      <Text variant="label" tone="gold" numberOfLines={1} style={styles.text}>
        {streakBonusText(bonus)}
      </Text>
    </Animated.View>
  );
}
