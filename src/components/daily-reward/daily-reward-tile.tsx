import { Coin, Icon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { type DailyRewardTile as TileView } from '@/game-ui/daily-reward-model';

type DailyRewardTileProps = {
  tile: TileView;
  /** The day was claimed in this open: its tick pops in. */
  pop: boolean;
};

const COIN_SIZE = 20;
const TREASURE_ICON_SIZE = 32;
const CHECK_SIZE = 22;
/** How far the Today and Next tags sit above the tile's top edge. */
export const TILE_TAG_OVERHANG = 9;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    tile: {
      flex: 1,
      minHeight: 76,
      borderRadius: t.radius.button,
      borderWidth: 2,
      borderColor: t.colors.transparent,
      backgroundColor: t.colors.sunken,
      paddingVertical: t.space.md,
      paddingHorizontal: t.space.xs,
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.space.xs,
    },
    today: { backgroundColor: t.colors.accentSoft, borderColor: t.colors.accent },
    next: { borderColor: t.colors.accent },
    claimed: { opacity: 0.55 },
    column: { alignItems: 'center', gap: t.space.xs },
    row: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs },
    treasure: { gap: t.space.md },
    tag: {
      position: 'absolute',
      top: -TILE_TAG_OVERHANG,
      alignSelf: 'center',
      borderRadius: t.radius.pill,
      backgroundColor: t.colors.accent,
      paddingHorizontal: t.space.sm,
    },
    check: {
      position: 'absolute',
      top: -t.space.xs,
      right: -t.space.xs,
      width: CHECK_SIZE,
      height: CHECK_SIZE,
      borderRadius: CHECK_SIZE / 2,
      backgroundColor: t.colors.success,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });

/** The claimed tick: pops in for the day just claimed, unless Reduce Motion is on. */
function ClaimedCheck({ pop }: { pop: boolean }) {
  const styles = useThemedStyles(makeStyles);
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(pop && !reduceMotion ? 0 : 1);

  useEffect(() => {
    if (pop && !reduceMotion) {
      scale.set(withSpring(1));
    }
  }, [pop, reduceMotion, scale]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={[styles.check, popStyle]}>
      <Icon name="check" size={14} color="onAccent" strokeWidth={3.2} />
    </Animated.View>
  );
}

/**
 * One day of the week in the kit's look: the day and its coins on a sunken tile, Today's tinted and
 * outlined in the accent, Next's outlined, claimed days faded with a green tick. Day 7, the
 * treasure, is the wide tile with a gift. Read as one element: "Day 4: 50 coins, today's reward".
 */
export function DailyRewardTile({ tile, pop }: DailyRewardTileProps) {
  const styles = useThemedStyles(makeStyles);
  const isClaimed = tile.state === 'claimed';
  const day = (
    <Text variant="label" tone="muted">
      {tile.dayLabel}
    </Text>
  );
  const amount = (
    <View style={styles.row}>
      <Coin size={COIN_SIZE} />
      <Text variant="headline">{tile.amountText}</Text>
    </View>
  );

  return (
    <View
      accessible
      accessibilityLabel={tile.accessibilityLabel}
      style={[
        styles.tile,
        tile.state === 'today' && styles.today,
        tile.state === 'next' && styles.next,
      ]}>
      {tile.isTreasure ? (
        <View style={[styles.row, styles.treasure, isClaimed && styles.claimed]}>
          <Icon name="gift" size={TREASURE_ICON_SIZE} color="gold" />
          <View style={styles.column}>
            {day}
            {amount}
          </View>
        </View>
      ) : (
        <View style={[styles.column, isClaimed && styles.claimed]}>
          {day}
          {amount}
        </View>
      )}
      {tile.tag === null ? null : (
        <View style={styles.tag}>
          <Text variant="caption" tone="onAccent">
            {tile.tag}
          </Text>
        </View>
      )}
      {isClaimed ? <ClaimedCheck pop={pop} /> : null}
    </View>
  );
}
