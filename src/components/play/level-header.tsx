import {
  Chip,
  CoinPill,
  Icon,
  IconButton,
  Text,
  type Theme,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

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
  onSettings: () => void;
};

/** Each tier's name, on its chip and read by screen readers. */
const TIER_NAMES: Record<Tier, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  pro: 'Pro',
};

const CHIP_ICON_SIZE = 16;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    header: { gap: t.space.sm },
    bar: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
    title: { flex: 1 },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: t.space.sm,
    },
    difficulty: { flexDirection: 'row', gap: t.space.sm },
  });

/**
 * The top of the game screen, on the board's violet: Home, the level's name, the coins (display only) and Settings, then a centred
 * row of chips with the difficulty, the countdown on timed levels and the win streak. Below the
 * compact breakpoint the name drops a size so the bar fits 320pt.
 */
export function LevelHeader({ level, timer, onHome, onSettings }: LevelHeaderProps) {
  const styles = useThemedStyles(makeStyles);
  const { width } = useWindowDimensions();
  const coins = useCoins();
  const winStreak = useWinStreak();
  const { tier, isBonus } = getLevelConfig(level);

  return (
    <View style={styles.header}>
      <View style={styles.bar}>
        <IconButton icon="home" label="Home" variant="surface" onPress={onHome} />
        <Text
          variant={width >= Layout.compactBreakpoint ? 'title' : 'headline'}
          align="center"
          numberOfLines={1}
          heading
          style={styles.title}>
          {`Level ${level}`}
        </Text>
        {/* The result card shows and sounds the reward, so the pill only counts. */}
        <CoinPill amount={coins} celebrate={false} />
        <IconButton icon="settings" label="Settings" variant="surface" onPress={onSettings} />
      </View>
      <View style={styles.chips}>
        <View
          accessible
          accessibilityRole="text"
          accessibilityLabel={`Difficulty: ${TIER_NAMES[tier]}${isBonus ? ', bonus level' : ''}`}
          style={styles.difficulty}>
          <Chip label={TIER_NAMES[tier]} />
          {isBonus ? (
            <Chip
              label="Bonus"
              leading={<Icon name="star" size={CHIP_ICON_SIZE} color="gold" filled />}
            />
          ) : null}
        </View>
        {timer ? <TimerChip seconds={timer.seconds} isUrgent={timer.isUrgent} /> : null}
        {isStreakShown(winStreak) ? (
          <View accessible accessibilityLabel={streakCounterLabel(winStreak)}>
            <Chip
              label={`${streakValueText(winStreak)} win streak`}
              leading={<Icon name="flame" size={CHIP_ICON_SIZE} color="gold" filled />}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
