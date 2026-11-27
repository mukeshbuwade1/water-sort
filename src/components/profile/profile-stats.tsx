import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { CoinIcon } from '@/components/ui/coin-icon';
import { GameText } from '@/components/ui/game-text';
import { type IconName } from '@/components/ui/round-icon-button';
import { GameColors, Radius, Spacing } from '@/constants/theme';
import { type ProfileStatKey, type ProfileStatRow, profileStatRows } from '@/game-ui/profile-model';
import { useBestStars, useCoins, useCurrentLevel } from '@/hooks/use-player';
import { getPlayerStats } from '@/player/stats';

const ICON_SIZE = 20;
const ROW_MIN_HEIGHT = 36;

/** Each stat's decorative glyph (Table S); coins use the coin glyph instead. */
const STAT_ICONS: Record<Exclude<ProfileStatKey, 'coins'>, { name: IconName; color: string }> = {
  currentLevel: { name: 'stairs-up', color: GameColors.violetBottom },
  levelsCompleted: { name: 'check-decagram', color: GameColors.violetBottom },
  totalStars: { name: 'star', color: GameColors.goldEdge },
  threeStarLevels: { name: 'trophy-award', color: GameColors.goldEdge },
};

/**
 * The PROFILE panel's five stats from the stored player data. Each row is one screen-reader
 * element read as "<Label>: <value>", such as "Levels completed: 12"; its glyph and texts are not
 * focusable on their own. It re-renders whenever the level, best stars or coins change.
 */
export function ProfileStats() {
  const currentLevel = useCurrentLevel();
  const bestStars = useBestStars();
  const coins = useCoins();
  const rows = profileStatRows(getPlayerStats({ currentLevel, bestStars, coins }));

  return (
    <View style={styles.list}>
      {rows.map((row) => (
        <StatRow key={row.key} row={row} />
      ))}
    </View>
  );
}

function StatRow({ row }: { row: ProfileStatRow }) {
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={row.accessibilityLabel}
      style={styles.row}>
      <StatIcon statKey={row.key} />
      <GameText variant="label" tone="dark" numberOfLines={2} style={styles.caption}>
        {row.caption}
      </GameText>
      <GameText variant="body" tone="dark" numberOfLines={1} style={styles.value}>
        {row.value}
      </GameText>
    </View>
  );
}

function StatIcon({ statKey }: { statKey: ProfileStatKey }) {
  if (statKey === 'coins') {
    return <CoinIcon size={ICON_SIZE} />;
  }
  const { name, color } = STAT_ICONS[statKey];
  return (
    <View aria-hidden>
      <MaterialCommunityIcons name={name} size={ICON_SIZE} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: ROW_MIN_HEIGHT,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: GameColors.cream,
  },
  caption: {
    flex: 1,
  },
  value: {
    flexShrink: 0,
    textAlign: 'right',
  },
});
