import { Coin, Text, type Theme, useThemedStyles } from '@mukeshbuwade1/game-ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { StreakBonusLine } from '@/components/game/streak-bonus-line';
import { Motion } from '@/constants/theme';
import { coinsTotalText } from '@/game-ui/completed-model';
import { REWARD_REVEAL_DELAY_MS, STREAK_BONUS_DELAY_MS } from '@/game-ui/constants';
import { chestTimeline } from '@/game-ui/level-chest-model';
import { rewardAccessibilityLabel } from '@/game-ui/level-outcome';
import { useEntrance } from '@/game-ui/use-entrance';
import { type StreakBonus } from '@/game-ui/win-streak-model';
import { useCoinCount } from '@/hooks/use-coin-count';
import { useCoins } from '@/hooks/use-player';
import { type LevelChest } from '@/rewards/level-chest';
import { groupThousands } from '@/utils/format';

type CompletedRewardProps = {
  /** The level reward as shown: the win's coins, plus the doubled extra once its ad pays. */
  coins: number;
  /** The win streak bonus paid on top, or null for none. */
  streakBonus: StreakBonus | null;
  /** The level chest paid on top, or null for none. */
  chest: LevelChest | null;
  reduceMotion: boolean;
};

/** The reward rises this far into place, after `REWARD_REVEAL_DELAY_MS`. */
const REWARD_RISE = 16;
const COIN_SIZE = 32;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    reward: { alignSelf: 'stretch', alignItems: 'center', gap: t.space.sm },
    amount: { flexDirection: 'row', alignItems: 'center', gap: t.space.sm },
  });

/**
 * The level complete popup's reward: a coin and the amount in gold, then the player's coins in
 * total, rising in after `REWARD_REVEAL_DELAY_MS`. Hidden when the win paid nothing (a replay).
 * With a streak bonus, the streak line sits under it and the amount counts up to include the bonus;
 * with a level chest, the amount counts up by the chest coins as it opens. Without either, the
 * amount is a plain number. Screen readers hear what was paid in all: "You earned 25 coins".
 */
export function CompletedReward({ coins, streakBonus, chest, reduceMotion }: CompletedRewardProps) {
  const styles = useThemedStyles(makeStyles);
  const total = useCoins();
  const entrance = useEntrance({
    reduceMotion,
    delayMs: REWARD_REVEAL_DELAY_MS,
    durationMs: Motion.overlayRiseMs,
    riseFrom: REWARD_RISE,
  });
  const streakCoins = streakBonus?.coins ?? 0;
  const chestCoins = chest?.coins ?? 0;
  if (coins + streakCoins + chestCoins <= 0) {
    return null;
  }

  return (
    <Animated.View style={[styles.reward, entrance]}>
      <View
        accessible
        accessibilityRole="text"
        accessibilityLabel={rewardAccessibilityLabel(coins + streakCoins + chestCoins)}
        style={styles.amount}>
        <Coin size={COIN_SIZE} />
        {streakBonus === null && chest === null ? (
          <Text variant="display" tone="gold">{`+${groupThousands(coins)}`}</Text>
        ) : (
          <CountedReward
            coins={coins}
            streakCoins={streakCoins}
            chestCoins={chestCoins}
            reduceMotion={reduceMotion}
          />
        )}
      </View>
      <Text variant="label" tone="muted" align="center">
        {coinsTotalText(total)}
      </Text>
      {streakBonus === null ? null : (
        <StreakBonusLine bonus={streakBonus} reduceMotion={reduceMotion} />
      )}
    </Animated.View>
  );
}

/**
 * Which extras the counted amount includes so far: the streak bonus from `STREAK_BONUS_DELAY_MS`,
 * and the chest coins from the chest's opening (`chestTimeline(...).openAtMs`). Both are set from
 * timers, which are cleared on unmount. Under Reduce Motion nothing is scheduled.
 */
function useAddedExtras(streakCoins: number, chestCoins: number, reduceMotion: boolean) {
  const [isStreakAdded, setIsStreakAdded] = useState(false);
  const [isChestAdded, setIsChestAdded] = useState(false);

  useEffect(() => {
    if (reduceMotion) {
      return undefined;
    }
    const hasStreak = streakCoins > 0;
    const timeouts = [
      hasStreak ? setTimeout(() => setIsStreakAdded(true), STREAK_BONUS_DELAY_MS) : null,
      chestCoins > 0
        ? setTimeout(() => setIsChestAdded(true), chestTimeline(hasStreak).openAtMs)
        : null,
    ];
    return () => {
      for (const timeout of timeouts) {
        if (timeout !== null) {
          clearTimeout(timeout);
        }
      }
    };
  }, [chestCoins, reduceMotion, streakCoins]);

  return { isStreakAdded, isChestAdded };
}

type CountedRewardProps = {
  coins: number;
  /** The streak bonus, or 0 for none. */
  streakCoins: number;
  /** The level chest's coins, or 0 for none. */
  chestCoins: number;
  reduceMotion: boolean;
};

/**
 * The reward amount with a streak bonus or a level chest: it starts at `coins`, counts up by the
 * streak bonus `STREAK_BONUS_DELAY_MS` after it mounts, and by the chest coins as the chest opens,
 * each with the coin counter's pulse. Under Reduce Motion it shows the total at once.
 */
function CountedReward({ coins, streakCoins, chestCoins, reduceMotion }: CountedRewardProps) {
  const { isStreakAdded, isChestAdded } = useAddedExtras(streakCoins, chestCoins, reduceMotion);
  const total = coins + streakCoins + chestCoins;
  const counted = coins + (isStreakAdded ? streakCoins : 0) + (isChestAdded ? chestCoins : 0);
  const { shown, pulseStyle } = useCoinCount(reduceMotion ? total : counted);

  return (
    <Animated.View style={pulseStyle}>
      <Text variant="display" tone="gold">{`+${groupThousands(shown)}`}</Text>
    </Animated.View>
  );
}
