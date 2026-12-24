import {
  Card,
  ListIcon,
  ProgressBar,
  Text,
  useThemedStyles,
  type Theme,
} from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { nextChestHint, nextChestProgress } from '@/game-ui/level-chest-model';
import { useBestStars, useCurrentLevel, useRewards } from '@/hooks/use-player';
import { hasCompletedLevel } from '@/player/progress';
import { getRemoteSettings } from '@/remote-settings';
import { getNextLevelChest } from '@/rewards/level-chest';

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    head: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
    grow: { flex: 1, gap: 2 },
  });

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
