import { StyleSheet, View, type ViewStyle } from 'react-native';

import { LeaderboardAvatar } from '@/components/leaderboard/leaderboard-avatar';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Radius, Shadows, Spacing } from '@/constants/theme';
import { LEVEL_CAPTION, rowAccessibilityLabel } from '@/game-ui/leaderboard-model';
import { type LeaderboardRow } from '@/leaderboard/types';

const ROW_MIN_HEIGHT = 64;
const ROW_BORDER_WIDTH = 3;
const RANK_MIN_WIDTH = 28;
const AVATAR_SIZE = 40;
const LEVEL_MIN_WIDTH = 56;

/** The pill box shared by the list rows and the YOUR RANK bar; each sets its own colours. */
export const LEADERBOARD_ROW_BOX = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.two,
  minHeight: ROW_MIN_HEIGHT,
  paddingVertical: Spacing.one,
  paddingHorizontal: Spacing.three,
  borderRadius: Radius.pill,
  borderWidth: ROW_BORDER_WIDTH,
  backgroundColor: GameColors.panel,
  boxShadow: Shadows.raised,
} as const satisfies ViewStyle;

/** "LEVEL" over the level number, right-aligned at the end of a row. */
export function LeaderboardLevelBlock({ level }: { level: number }) {
  return (
    <View style={styles.levelBlock}>
      <GameText variant="label" numberOfLines={1}>
        {LEVEL_CAPTION}
      </GameText>
      <GameText variant="body" numberOfLines={1}>
        {String(level)}
      </GameText>
    </View>
  );
}

/**
 * One rank below the podium: rank, letter avatar, name and level on a violet pill. The player's row
 * has a gold rim and the YOU tag; other rows have a lavender rim. Screen readers read it as one
 * element, such as "Rank 7, WaveRider, level 52".
 */
export function LeaderboardListRow({ row }: { row: LeaderboardRow }) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={rowAccessibilityLabel(row)}
      style={[styles.row, row.isPlayer ? styles.playerRim : styles.otherRim]}>
      <GameText variant="body" numberOfLines={1} style={styles.rank}>
        {String(row.rank)}
      </GameText>
      <LeaderboardAvatar
        name={row.name}
        size={AVATAR_SIZE}
        ringColor={GameColors.white}
        showYouTag={row.isPlayer}
      />
      <GameText variant="body" numberOfLines={1} ellipsizeMode="tail" style={styles.name}>
        {row.name}
      </GameText>
      <LeaderboardLevelBlock level={row.level} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: LEADERBOARD_ROW_BOX,
  playerRim: {
    borderColor: GameColors.gold,
  },
  otherRim: {
    borderColor: GameColors.violetLight,
  },
  rank: {
    minWidth: RANK_MIN_WIDTH,
    textAlign: 'center',
  },
  name: {
    flex: 1,
  },
  levelBlock: {
    minWidth: LEVEL_MIN_WIDTH,
    alignItems: 'flex-end',
  },
});
