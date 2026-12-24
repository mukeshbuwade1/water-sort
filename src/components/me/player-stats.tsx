import { StatTile, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { StyleSheet, View } from 'react-native';

import { type ProfileStatRow, profileStatRows } from '@/game-ui/profile-model';
import { useBestStars, useCoins, useCurrentLevel } from '@/hooks/use-player';
import { getPlayerStats } from '@/player/stats';

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    grid: { gap: t.space.md },
    row: { flexDirection: 'row', gap: t.space.md },
    spacer: { flex: 1 },
  });

function pairs<T>(items: readonly T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

/**
 * Me's five stats from the stored player data, two to a row. Each tile is read as
 * "<label>: <value>", such as "Levels completed: 12". It re-renders whenever the level, best
 * stars or coins change.
 */
export function PlayerStats() {
  const styles = useThemedStyles(makeStyles);
  const currentLevel = useCurrentLevel();
  const bestStars = useBestStars();
  const coins = useCoins();
  const stats = profileStatRows(getPlayerStats({ currentLevel, bestStars, coins }));

  return (
    <View style={styles.grid}>
      {pairs<ProfileStatRow>(stats).map((row) => (
        <View key={row.map((stat) => stat.key).join()} style={styles.row}>
          {row.map((stat) => (
            <StatTile key={stat.key} label={stat.label} value={stat.value} />
          ))}
          {/* An odd last tile keeps half the width, like the others. */}
          {row.length === 1 ? <View style={styles.spacer} /> : null}
        </View>
      ))}
    </View>
  );
}
