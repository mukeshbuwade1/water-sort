import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { FlameIcon } from '@/components/ui/flame-icon';
import { GameText } from '@/components/ui/game-text';
import { Motion, Spacing } from '@/constants/theme';
import { STREAK_BONUS_DELAY_MS } from '@/game-ui/constants';
import { useEntrance } from '@/game-ui/use-entrance';
import { type StreakBonus, streakBonusLabel, streakBonusText } from '@/game-ui/win-streak-model';

type StreakBonusLineProps = {
  bonus: StreakBonus;
  reduceMotion: boolean;
};

const FLAME_SIZE = 28;
/** The line rises this far into place. */
const LINE_RISE = 12;
const TEXT_MIN_FONT_SCALE = 0.6;

/**
 * COMPLETED!'s win streak line under the reward, `WIN STREAK x5! +50`, read as one element. It
 * rises in `STREAK_BONUS_DELAY_MS` after the card appears, as the reward counts up to include the
 * bonus; it is laid out (transparent) from the first frame, so nothing moves when it shows. Under
 * Reduce Motion it shows at once.
 */
export function StreakBonusLine({ bonus, reduceMotion }: StreakBonusLineProps) {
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
      <FlameIcon size={FLAME_SIZE} />
      <GameText
        variant="body"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={TEXT_MIN_FONT_SCALE}
        style={styles.text}>
        {streakBonusText(bonus)}
      </GameText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  line: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  text: {
    flexShrink: 1,
  },
});
