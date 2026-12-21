import { useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { DailyRewardTile, TILE_TAG_OVERHANG } from '@/components/daily-reward/daily-reward-tile';
import { type DailyRewardTile as TileView } from '@/game-ui/daily-reward-model';

type DailyRewardTrackProps = {
  /** The seven days, in order. */
  tiles: readonly TileView[];
  /** The day just claimed in this open, whose tick pops in; null before a claim. */
  poppingDayIndex: number | null;
};

const TILES_PER_ROW = 3;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    // The Today and Next tags reach above their tiles, so rows sit further apart than columns, and
    // the first row leaves room above it.
    track: { gap: t.space.md + TILE_TAG_OVERHANG, paddingTop: TILE_TAG_OVERHANG },
    row: { flexDirection: 'row', gap: t.space.sm },
  });

/** Days 1 to 6 in rows of three. */
function toRows(tiles: readonly TileView[]): TileView[][] {
  const rows: TileView[][] = [];
  for (let index = 0; index < tiles.length; index += TILES_PER_ROW) {
    rows.push(tiles.slice(index, index + TILES_PER_ROW));
  }
  return rows;
}

/**
 * The week: Days 1 to 3, then 4 to 6, in rows of three equal tiles, and the Day 7 treasure across
 * the full width below. Screen readers meet the days in order, 1 to 7.
 */
export function DailyRewardTrack({ tiles, poppingDayIndex }: DailyRewardTrackProps) {
  const styles = useThemedStyles(makeStyles);
  const treasure = tiles.find((tile) => tile.isTreasure);

  return (
    <View style={styles.track}>
      {toRows(tiles.filter((tile) => !tile.isTreasure)).map((row) => (
        <View key={row.map((tile) => tile.dayIndex).join()} style={styles.row}>
          {row.map((tile) => (
            <DailyRewardTile
              key={tile.dayIndex}
              tile={tile}
              pop={tile.dayIndex === poppingDayIndex}
            />
          ))}
        </View>
      ))}
      {treasure === undefined ? null : (
        <View style={styles.row}>
          <DailyRewardTile tile={treasure} pop={treasure.dayIndex === poppingDayIndex} />
        </View>
      )}
    </View>
  );
}
