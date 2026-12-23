import {
  CoinPill,
  Icon,
  IconButton,
  Text,
  type Theme,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { HeaderTag } from '@/components/play/header-tag';
import { TimerChip } from '@/components/play/timer-chip';
import { Layout } from '@/constants/theme';
import { getLevelConfig, type Tier } from '@/game';
import { type TimerDisplay } from '@/game-ui/level-timer';
import { isStreakShown, streakCounterLabel, streakValueText } from '@/game-ui/win-streak-model';
import { useCoins, useWinStreak } from '@/hooks/use-player';

type LevelHeaderProps = {
  level: number;
  /** The countdown on Hard and Pro levels; null on untimed levels or when generation failed. */
  timer: TimerDisplay | null;
  onHome: () => void;
};

/** Each tier's name, on its tag and read by screen readers. */
const TIER_NAMES: Record<Tier, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  pro: 'Pro',
};

const TAG_ICON_SIZE = 12;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    bar: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
    middle: { flex: 1, alignItems: 'center', gap: t.space.xs },
    tags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: t.space.xs,
    },
    difficulty: { flexDirection: 'row', gap: t.space.xs },
  });

/**
 * The top of the game screen, on the board's violet, in one row: Home, the level's name with its
 * tags under it (the difficulty, the countdown on timed levels and the win streak), and the coins
 * (display only). Settings sits in the helper bar under the board. Below the compact breakpoint
 * the name drops a size so the bar fits 320pt.
 */
export function LevelHeader({ level, timer, onHome }: LevelHeaderProps) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const coins = useCoins();
  const winStreak = useWinStreak();
  const { tier, isBonus } = getLevelConfig(level);

  return (
    <View style={styles.bar}>
      <IconButton icon="home" label="Home" variant="surface" onPress={onHome} />
      <View style={styles.middle}>
        <Text
          variant={width >= Layout.compactBreakpoint ? 'title' : 'headline'}
          align="center"
          numberOfLines={1}
          heading>
          {`Level ${level}`}
        </Text>
        <View style={styles.tags}>
          <View
            accessible
            accessibilityRole="text"
            accessibilityLabel={`Difficulty: ${TIER_NAMES[tier]}${isBonus ? ', bonus level' : ''}`}
            style={styles.difficulty}>
            <HeaderTag label={TIER_NAMES[tier]} />
            {isBonus ? (
              <HeaderTag
                label="Bonus"
                leading={<Icon name="star" size={TAG_ICON_SIZE} color="gold" filled />}
              />
            ) : null}
          </View>
          {timer ? <TimerChip seconds={timer.seconds} isUrgent={timer.isUrgent} /> : null}
          {isStreakShown(winStreak) ? (
            <View accessible accessibilityLabel={streakCounterLabel(winStreak)}>
              <HeaderTag
                label={`${streakValueText(winStreak)} win streak`}
                leading={<Icon name="flame" size={TAG_ICON_SIZE} color="gold" filled />}
              />
            </View>
          ) : null}
        </View>
      </View>
      {/* The result card shows and sounds the reward, so the pill only counts. */}
      <CoinPill amount={coins} celebrate={false} />
    </View>
  );
}
