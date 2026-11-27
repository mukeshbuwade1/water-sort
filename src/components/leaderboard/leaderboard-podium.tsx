import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import { LeaderboardAvatar } from '@/components/leaderboard/leaderboard-avatar';
import { GameText } from '@/components/ui/game-text';
import { type IconName } from '@/components/ui/round-icon-button';
import { GameColors, Layout, Radius, Spacing } from '@/constants/theme';
import { podiumLevelText, rowAccessibilityLabel } from '@/game-ui/leaderboard-model';
import { type LeaderboardRow } from '@/leaderboard/types';

type PodiumRank = 1 | 2 | 3;

type Medal = {
  icon: IconName;
  iconSize: number;
  color: string;
  edgeColor: string;
  avatarSize: number;
  pedestalHeight: number;
};

/** Left to right: silver, gold, bronze. */
const SPOT_ORDER: readonly PodiumRank[] = [2, 1, 3];

const MEDALS: Record<PodiumRank, Medal> = {
  1: {
    icon: 'crown',
    iconSize: 32,
    color: GameColors.gold,
    edgeColor: GameColors.goldEdge,
    avatarSize: 64,
    pedestalHeight: 64,
  },
  2: {
    icon: 'medal',
    iconSize: 28,
    color: GameColors.silver,
    edgeColor: GameColors.silverEdge,
    avatarSize: 52,
    pedestalHeight: 50,
  },
  3: {
    icon: 'medal',
    iconSize: 28,
    color: GameColors.bronze,
    edgeColor: GameColors.bronzeEdge,
    avatarSize: 52,
    pedestalHeight: 40,
  },
};

/** How far the crown or medal reaches down over the top of the avatar. */
const ICON_OVERLAP = 8;
const PLATE_BORDER_WIDTH = 3;
const PEDESTAL_BORDER_WIDTH = 2;
const LEVEL_MIN_FONT_SCALE = 0.7;

/**
 * The top three on gold, silver and bronze pedestals, drawn left to right as rank 2, 1 and 3. Each
 * spot is one screen-reader element, such as "Rank 1, AquaQueen, level 69"; a missing rank leaves
 * an empty spot of the same width.
 */
export function LeaderboardPodium({ rows }: { rows: readonly LeaderboardRow[] }) {
  return (
    <View style={styles.podium}>
      {SPOT_ORDER.map((rank) => (
        <PodiumSpot key={rank} rank={rank} row={rows.find((row) => row.rank === rank)} />
      ))}
    </View>
  );
}

function PodiumSpot({ rank, row }: { rank: PodiumRank; row: LeaderboardRow | undefined }) {
  if (row === undefined) {
    return <View style={styles.spot} />;
  }
  const medal = MEDALS[rank];
  const pedestalStyle = {
    height: medal.pedestalHeight,
    backgroundColor: medal.color,
    borderColor: medal.edgeColor,
  };

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={rowAccessibilityLabel(row)}
      style={styles.spot}>
      <View aria-hidden style={styles.icon}>
        <MaterialCommunityIcons name={medal.icon} size={medal.iconSize} color={medal.color} />
      </View>
      <LeaderboardAvatar
        name={row.name}
        size={medal.avatarSize}
        ringColor={medal.color}
        showYouTag={row.isPlayer}
      />
      <View style={[styles.plate, row.isPlayer ? styles.playerRim : styles.otherRim]}>
        <GameText variant="label" numberOfLines={1} ellipsizeMode="tail" style={styles.centered}>
          {row.name}
        </GameText>
        <GameText
          variant="label"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={LEVEL_MIN_FONT_SCALE}
          style={styles.centered}>
          {podiumLevelText(row.level)}
        </GameText>
      </View>
      <View style={[styles.pedestal, pedestalStyle]}>
        <GameText variant="heading" tone="dark" style={styles.centered}>
          {String(rank)}
        </GameText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.one,
    width: '100%',
    maxWidth: Layout.panelMaxWidth,
    alignSelf: 'center',
    paddingTop: Spacing.two,
  },
  spot: {
    flex: 1,
    alignItems: 'center',
  },
  icon: {
    zIndex: 1,
    marginBottom: -ICON_OVERLAP,
  },
  plate: {
    alignSelf: 'stretch',
    marginTop: Spacing.three,
    padding: Spacing.one,
    borderRadius: Radius.md,
    borderWidth: PLATE_BORDER_WIDTH,
    backgroundColor: GameColors.panel,
  },
  playerRim: {
    borderColor: GameColors.gold,
  },
  otherRim: {
    borderColor: GameColors.violetLight,
  },
  centered: {
    textAlign: 'center',
  },
  pedestal: {
    alignSelf: 'stretch',
    marginTop: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: PEDESTAL_BORDER_WIDTH,
    borderTopLeftRadius: Radius.md,
    borderTopRightRadius: Radius.md,
    borderBottomLeftRadius: Radius.sm,
    borderBottomRightRadius: Radius.sm,
  },
});
