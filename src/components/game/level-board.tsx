import { StyleSheet, View } from 'react-native';

import { GameBoard } from '@/components/game/game-board';
import { EmptyStateCard } from '@/components/ui/empty-state-card';
import { useGeneratedLevel } from '@/game-ui/use-generated-level';

type LevelBoardProps = {
  level: number;
};

/**
 * The board area of the game screen. It generates the level after the first paint: while that
 * runs the area stays empty (no spinner, which would only flash), and if generation fails it shows
 * a card pointing the player back Home.
 */
export function LevelBoard({ level }: LevelBoardProps) {
  const generated = useGeneratedLevel(level);

  if (generated.status === 'loading') {
    return <View style={styles.fill} />;
  }
  if (generated.status === 'error') {
    return (
      <View style={[styles.fill, styles.centered]}>
        <EmptyStateCard
          icon="alert-circle-outline"
          title="LEVEL UNAVAILABLE"
          message="This level could not be loaded. Go Home and try again."
        />
      </View>
    );
  }
  return <GameBoard level={generated.level} />;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
  },
});
