import { StyleSheet, View } from 'react-native';

import {
  LEADERBOARD_ROW_BOX,
  LeaderboardLevelBlock,
} from '@/components/leaderboard/leaderboard-list-row';
import { GameText } from '@/components/ui/game-text';
import { GameColors } from '@/constants/theme';
import { YOUR_RANK_CAPTION, yourRankAccessibilityLabel } from '@/game-ui/leaderboard-model';
import { type LeaderboardRow } from '@/leaderboard/types';

const DISC_SIZE = 40;
const DISC_BORDER_WIDTH = 2;

/**
 * The player's rank, pinned under the board: a gold rank disc, "YOUR RANK" over the player's name,
 * and their level, on an ink pill with a gold rim. Screen readers read it as one element, such as
 * "Your rank: 2, Big Bob, level 4".
 */
export function YourRankBar({ row }: { row: LeaderboardRow }) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={yourRankAccessibilityLabel(row)}
      style={styles.bar}>
      <View style={styles.disc}>
        <GameText variant="body" tone="dark" numberOfLines={1} style={styles.discText}>
          {String(row.rank)}
        </GameText>
      </View>
      <View style={styles.middle}>
        <GameText variant="label" numberOfLines={1} style={styles.caption}>
          {YOUR_RANK_CAPTION}
        </GameText>
        <GameText variant="body" numberOfLines={1} ellipsizeMode="tail">
          {row.name}
        </GameText>
      </View>
      <LeaderboardLevelBlock level={row.level} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    ...LEADERBOARD_ROW_BOX,
    backgroundColor: GameColors.ink,
    borderColor: GameColors.gold,
  },
  disc: {
    width: DISC_SIZE,
    height: DISC_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DISC_SIZE / 2,
    borderWidth: DISC_BORDER_WIDTH,
    borderColor: GameColors.goldEdge,
    backgroundColor: GameColors.gold,
  },
  discText: {
    textAlign: 'center',
  },
  middle: {
    flex: 1,
  },
  caption: {
    color: GameColors.gold,
  },
});
