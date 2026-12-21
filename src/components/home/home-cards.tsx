import {
  Card,
  IconButton,
  ListIcon,
  ProgressBar,
  Text,
  useThemedStyles,
  type Theme,
} from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { dailyRewardButtonLabel } from '@/game-ui/daily-reward-model';
import { nextChestHint, nextChestProgress } from '@/game-ui/level-chest-model';
import { useLocalToday } from '@/hooks/use-local-today';
import { useBestStars, useCurrentLevel, useRewards } from '@/hooks/use-player';
import { hasCompletedLevel } from '@/player/progress';
import { getRemoteSettings } from '@/remote-settings';
import { getDailyRewardStatus } from '@/rewards/daily-reward';
import { getNextLevelChest } from '@/rewards/level-chest';
import { groupThousands } from '@/utils/format';

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    head: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    grow: { flex: 1, gap: 2 },
  });

type DailyRewardCardProps = {
  /** Opens DAILY REWARD in whatever state it is. */
  onOpen: () => void;
};

/**
 * Home's daily reward card, like the kit Home's daily card: the day and its coins while today's
 * reward waits, in the accent colour, otherwise the day that comes tomorrow. The gift button's
 * label says which, as the calendar button's did.
 */
export function DailyRewardCard({ onOpen }: DailyRewardCardProps) {
  const styles = useThemedStyles(makeStyles);
  const rewards = useRewards();
  const today = useLocalToday();
  const { canClaim, dayIndex, coins } = getDailyRewardStatus(rewards, today, getRemoteSettings());
  const day = dayIndex + 1;

  return (
    <Card>
      <View style={styles.head}>
        <ListIcon icon="calendar" />
        <View style={styles.grow}>
          <Text variant="headline">Daily reward</Text>
          <Text variant="label" tone={canClaim ? 'accent' : 'muted'}>
            {canClaim
              ? `Day ${day}: ${groupThousands(coins)} coins are ready`
              : `Come back tomorrow for Day ${day}`}
          </Text>
        </View>
        <IconButton
          icon="gift"
          label={dailyRewardButtonLabel(canClaim)}
          variant="soft"
          onPress={onOpen}
        />
      </View>
    </Card>
  );
}

/**
 * Home's level card, like the kit Home's progress card: the level Play opens, and the next chest
 * with a bar that fills toward it. Without a chest left it shows the level alone. It updates as
 * soon as the level, the best stars or the paid chest level change.
 */
export function LevelCard() {
  const styles = useThemedStyles(makeStyles);
  const currentLevel = useCurrentLevel();
  const { chestLevel } = useRewards();
  const bestStars = useBestStars();
  const settings = getRemoteSettings();
  const next = getNextLevelChest({
    currentLevel,
    isCurrentLevelCompleted: hasCompletedLevel({ bestStars }, currentLevel),
    chestLevel,
    settings,
  });
  const hint = nextChestHint(next);

  return (
    <Card>
      <View style={styles.head}>
        <ListIcon icon="trophy" />
        <View style={styles.grow}>
          <Text variant="headline">{`Level ${currentLevel}`}</Text>
          {hint ? (
            <Text variant="label" tone="muted">
              {hint.text}
            </Text>
          ) : null}
        </View>
      </View>
      {next && hint ? (
        <ProgressBar value={nextChestProgress(next, settings)} label="Progress to the next chest" />
      ) : null}
    </Card>
  );
}
