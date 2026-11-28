import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef } from 'react';
import { type PressableInstance, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ResultButtons, ResultCard, ResultTitle } from '@/components/game/result-overlay-parts';
import { CoinIcon } from '@/components/ui/coin-icon';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { GameColors, Motion, Spacing } from '@/constants/theme';
import { REWARD_REVEAL_DELAY_MS } from '@/game-ui/constants';
import {
  continueAccessibilityLabel,
  rewardAccessibilityLabel,
  starsAccessibilityLabel,
} from '@/game-ui/level-outcome';
import { useDoubleCoinsOffer } from '@/game-ui/use-double-coins-offer';
import { useEntrance } from '@/game-ui/use-entrance';
import { useResultFocus } from '@/game-ui/use-result-focus';
import { useActOnce } from '@/hooks/use-act-once';
import { type StarRating } from '@/player/types';
import { groupThousands } from '@/utils/format';

type CompletedOverlayProps = {
  level: number;
  stars: StarRating;
  coins: number;
  reduceMotion: boolean;
  /** Opens the next level, or goes Home after the last one. */
  onContinue: () => void;
  /** Called once focus is on CONTINUE, to announce the result. */
  onShown: () => void;
};

/** The three star slots, left to right; the middle one is bigger and raised. */
const STAR_SLOTS = [
  { key: 'left', size: 44, isRaised: false },
  { key: 'middle', size: 56, isRaised: true },
  { key: 'right', size: 44, isRaised: false },
] as const;
/** The first earned star pops in after this long; each next one `Motion.overlayStepMs` later. */
const STAR_DELAY_MS = 200;

/** Coin ids by pile row, top to bottom: rows of 1, 2 and 3 coins. */
const PILE_ROWS = [['c1'], ['c2', 'c3'], ['c4', 'c5', 'c6']] as const;
const PILE_COIN_SIZE = 32;
const PILE_ROW_OVERLAP = 12;
const PILE_COIN_OVERLAP = 8;

/** The coin pile and reward rise this far into place, after `REWARD_REVEAL_DELAY_MS`. */
const REWARD_RISE = 16;

/**
 * COMPLETED!: the title, 1 to 3 stars, a decorative coin pile with the reward, and CONTINUE, on a
 * result card. The reward is already paid when this shows; a replay pays none, so it shows no pile. Focus moves to CONTINUE once it is visible, and CONTINUE
 * acts at most once while the overlay shows. While a rewarded ad is loaded, x2 COINS sits in its
 * own row between the reward and CONTINUE; once its ad pays, the reward shows the new total.
 */
export function CompletedOverlay({
  level,
  stars,
  coins,
  reduceMotion,
  onContinue,
  onShown,
}: CompletedOverlayProps) {
  const continueRef = useRef<PressableInstance>(null);
  const actOnce = useActOnce();
  const { shownCoins, offer } = useDoubleCoinsOffer(coins);
  useResultFocus(continueRef, reduceMotion, onShown);
  const rewardEntrance = useEntrance({
    reduceMotion,
    delayMs: REWARD_REVEAL_DELAY_MS,
    durationMs: Motion.overlayRiseMs,
    riseFrom: REWARD_RISE,
  });

  return (
    <ResultCard reduceMotion={reduceMotion}>
      <ResultTitle text="COMPLETED!" tone="gold" reduceMotion={reduceMotion} />
      <StarRow stars={stars} reduceMotion={reduceMotion} />
      {coins > 0 ? (
        <Animated.View style={[styles.reward, rewardEntrance]}>
          <CoinPile />
          <GameText
            variant="heading"
            accessibilityLabel={rewardAccessibilityLabel(shownCoins)}
            style={styles.rewardText}>
            +{groupThousands(shownCoins)}
          </GameText>
        </Animated.View>
      ) : null}
      {offer === null ? null : (
        <ResultButtons reduceMotion={reduceMotion}>
          <PillButton
            size="md"
            variant="violet"
            icon="movie-open-play"
            label={offer.label}
            accessibilityLabel={offer.accessibilityLabel}
            disabled={offer.disabled}
            onPress={offer.onPress}
          />
        </ResultButtons>
      )}
      <ResultButtons reduceMotion={reduceMotion}>
        <PillButton
          ref={continueRef}
          size="lg"
          icon="play"
          label="CONTINUE"
          accessibilityLabel={continueAccessibilityLabel(level)}
          onPress={() => actOnce(onContinue)}
        />
      </ResultButtons>
    </ResultCard>
  );
}

/** Three stars, earned from the left, read as one element: "2 of 3 stars". */
function StarRow({ stars, reduceMotion }: { stars: StarRating; reduceMotion: boolean }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={starsAccessibilityLabel(stars)}
      style={styles.stars}>
      {STAR_SLOTS.map((slot, index) => (
        <Star
          key={slot.key}
          size={slot.size}
          isRaised={slot.isRaised}
          isEarned={index < stars}
          delayMs={STAR_DELAY_MS + index * Motion.overlayStepMs}
          reduceMotion={reduceMotion}
        />
      ))}
    </View>
  );
}

type StarProps = {
  size: number;
  isRaised: boolean;
  isEarned: boolean;
  delayMs: number;
  reduceMotion: boolean;
};

/** A filled gold star that springs in when earned, or a still violet outline when not. */
function Star({ size, isRaised, isEarned, delayMs, reduceMotion }: StarProps) {
  const entrance = useEntrance({ reduceMotion, delayMs, popFrom: isEarned ? 0 : undefined });

  return (
    <Animated.View style={[isRaised ? styles.raised : null, entrance]}>
      <MaterialCommunityIcons
        name={isEarned ? 'star' : 'star-outline'}
        size={size}
        color={isEarned ? GameColors.gold : GameColors.violetLight}
      />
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
  stars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  raised: {
    marginBottom: Spacing.two,
  },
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
