import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { StreakBonusLine } from '@/components/game/streak-bonus-line';
import { CoinIcon } from '@/components/ui/coin-icon';
import { GameText } from '@/components/ui/game-text';
import { GameColors, Motion, Spacing } from '@/constants/theme';
import { REWARD_REVEAL_DELAY_MS, STREAK_BONUS_DELAY_MS } from '@/game-ui/constants';
import { rewardAccessibilityLabel } from '@/game-ui/level-outcome';
import { useEntrance } from '@/game-ui/use-entrance';
import { type StreakBonus } from '@/game-ui/win-streak-model';
import { useCoinCount } from '@/hooks/use-coin-count';
import { groupThousands } from '@/utils/format';

type CompletedRewardProps = {
  /** The level reward as shown: the win's coins, plus the x2 COINS extra once earned. */
  coins: number;
  /** The win streak bonus paid on top, or null for none. */
  streakBonus: StreakBonus | null;
  reduceMotion: boolean;
};

/** Coin ids by pile row, top to bottom: rows of 1, 2 and 3 coins. */
const PILE_ROWS = [['c1'], ['c2', 'c3'], ['c4', 'c5', 'c6']] as const;
const PILE_COIN_SIZE = 32;
const PILE_ROW_OVERLAP = 12;
const PILE_COIN_OVERLAP = 8;

/** The coin pile and reward rise this far into place, after `REWARD_REVEAL_DELAY_MS`. */
const REWARD_RISE = 16;

/**
 * COMPLETED!'s reward: a decorative coin pile and the amount, rising in after
 * `REWARD_REVEAL_DELAY_MS`. Hidden when the win paid nothing (a replay). With a streak bonus, the
 * streak line sits under the amount and the amount counts up to include the bonus; without one,
 * the amount is a plain number.
 */
export function CompletedReward({ coins, streakBonus, reduceMotion }: CompletedRewardProps) {
  const entrance = useEntrance({
    reduceMotion,
    delayMs: REWARD_REVEAL_DELAY_MS,
    durationMs: Motion.overlayRiseMs,
    riseFrom: REWARD_RISE,
  });
  if (coins + (streakBonus?.coins ?? 0) <= 0) {
    return null;
  }

  return (
    <Animated.View style={[styles.reward, entrance]}>
      <CoinPile />
      {streakBonus === null ? (
        <GameText
          variant="heading"
          accessibilityLabel={rewardAccessibilityLabel(coins)}
          style={styles.rewardText}>
          +{groupThousands(coins)}
        </GameText>
      ) : (
        <>
          <CountedReward coins={coins} bonus={streakBonus.coins} reduceMotion={reduceMotion} />
          <StreakBonusLine bonus={streakBonus} reduceMotion={reduceMotion} />
        </>
      )}
    </Animated.View>
  );
}

type CountedRewardProps = {
  coins: number;
  bonus: number;
  reduceMotion: boolean;
};

/**
 * The reward amount with a streak bonus: it starts at `coins` and, `STREAK_BONUS_DELAY_MS` after it
 * mounts, counts up to `coins + bonus` with the coin counter's pulse. Under Reduce Motion it shows
 * the total at once. Screen readers always hear the total.
 */
function CountedReward({ coins, bonus, reduceMotion }: CountedRewardProps) {
  const [isBonusAdded, setIsBonusAdded] = useState(false);
  const total = coins + bonus;
  const { shown, pulseStyle } = useCoinCount(isBonusAdded || reduceMotion ? total : coins);

  useEffect(() => {
    if (reduceMotion) {
      return undefined;
    }
    const timeout = setTimeout(() => setIsBonusAdded(true), STREAK_BONUS_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [reduceMotion]);

  return (
    <Animated.View style={pulseStyle}>
      <GameText
        variant="heading"
        accessibilityLabel={rewardAccessibilityLabel(total)}
        style={styles.rewardText}>
        +{groupThousands(shown)}
      </GameText>
    </Animated.View>
  );
}

/** Six coins in rows of 3, 2 and 1, bottom to top. Decorative: hidden from screen readers. */
function CoinPile() {
  return (
    <View aria-hidden style={styles.pile}>
      {PILE_ROWS.map((row, rowIndex) => (
        <View key={row[0]} style={[styles.pileRow, rowIndex > 0 ? styles.pileRowOverlap : null]}>
          {row.map((id, coinIndex) => (
            <View key={id} style={coinIndex > 0 ? styles.coinOverlap : null}>
              <CoinIcon size={PILE_COIN_SIZE} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  reward: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  rewardText: {
    color: GameColors.gold,
    textAlign: 'center',
  },
  pile: {
    alignItems: 'center',
    pointerEvents: 'none',
  },
  pileRow: {
    flexDirection: 'row',
  },
  pileRowOverlap: {
    marginTop: -PILE_ROW_OVERLAP,
  },
  coinOverlap: {
    marginLeft: -PILE_COIN_OVERLAP,
  },
});
