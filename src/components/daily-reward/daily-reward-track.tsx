import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { DailyRewardTile, TreasureTile } from '@/components/daily-reward/daily-reward-tile';
import { Spacing } from '@/constants/theme';
import { type DailyRewardTile as TileView } from '@/game-ui/daily-reward-model';

type DailyRewardTrackProps = {
  /** The seven days, in order. */
  tiles: readonly TileView[];
  /** The day just claimed in this open, whose tick pops in; null before a claim. */
  poppingDayIndex: number | null;
};

const TILES_PER_ROW = 3;

/** Days 1 to 6 in rows of three. */
function toRows(tiles: readonly TileView[]): TileView[][] {
  const rows: TileView[][] = [];
  for (let index = 0; index < tiles.length; index += TILES_PER_ROW) {
    rows.push(tiles.slice(index, index + TILES_PER_ROW));
  }
  return rows;
}

/**
 * The week: Days 1 to 3, then 4 to 6, in rows of three equal-width tiles, and the Day 7 treasure
 * tile below at full width. Screen readers meet the days in order, 1 to 7.
 */
export function DailyRewardTrack({ tiles, poppingDayIndex }: DailyRewardTrackProps) {
  const treasure = tiles.find((tile) => tile.isTreasure);
  // The first row's height, so Day 7 stays taller than Days 1-6 when large text grows them.
  const [rowHeight, setRowHeight] = useState(0);

  function measureRow(event: LayoutChangeEvent) {
    setRowHeight(event.nativeEvent.layout.height);
  }

  return (
    <View style={styles.track}>
      {toRows(tiles.filter((tile) => !tile.isTreasure)).map((row, index) => (
        <View
          key={row.map((tile) => tile.dayIndex).join()}
          onLayout={index === 0 ? measureRow : undefined}
          style={styles.row}>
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
        <TreasureTile
          tile={treasure}
          pop={treasure.dayIndex === poppingDayIndex}
          otherTileHeight={rowHeight}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    alignSelf: 'stretch',
    // The TODAY and NEXT tags overhang upwards, so rows sit further apart than columns.
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
