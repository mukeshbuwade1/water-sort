import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef } from 'react';
import { type PressableInstance, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { CompletedChest } from '@/components/game/completed-chest';
import { CompletedReward } from '@/components/game/completed-reward';
import { ResultButtons, ResultCard, ResultTitle } from '@/components/game/result-overlay-parts';
import { PillButton } from '@/components/ui/pill-button';
import { GameColors, Motion, Spacing } from '@/constants/theme';
import { continueAccessibilityLabel, starsAccessibilityLabel } from '@/game-ui/level-outcome';
import { useDoubleCoinsOffer } from '@/game-ui/use-double-coins-offer';
import { useEntrance } from '@/game-ui/use-entrance';
import { useResultFocus } from '@/game-ui/use-result-focus';
import { type StreakBonus } from '@/game-ui/win-streak-model';
import { useActOnce } from '@/hooks/use-act-once';
import { type StarRating } from '@/player/types';
import { type LevelChest } from '@/rewards/level-chest';

type CompletedOverlayProps = {
  level: number;
  stars: StarRating;
  coins: number;
  /** The win streak bonus paid on top of `coins`, or null for none. */
  streakBonus: StreakBonus | null;
  /** The level chest paid on top of `coins`, or null for none. */
  chest: LevelChest | null;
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

/**
 * COMPLETED!: the title, 1 to 3 stars, a decorative coin pile with the reward (and the win streak
 * line when the win paid a streak bonus), the level chest under the reward when the win paid one
 * (in place of the pile), and CONTINUE, on a result card. The reward, any bonus and any chest are
 * already paid when this shows; a replay pays none, so it shows no pile. Focus moves to CONTINUE
 * once it is visible, and CONTINUE acts at most once while the overlay shows; the chest never
 * delays it. While a rewarded ad is loaded, x2 COINS sits in its own row between the reward (and
 * chest) and CONTINUE; its extra is worked out from the level reward only, and once its ad pays,
 * the reward shows the new total.
 */
export function CompletedOverlay({
  level,
  stars,
  coins,
  streakBonus,
  chest,
  reduceMotion,
  onContinue,
  onShown,
}: CompletedOverlayProps) {
  const continueRef = useRef<PressableInstance>(null);
  const actOnce = useActOnce();
  const { shownCoins, offer } = useDoubleCoinsOffer(coins);
  useResultFocus(continueRef, reduceMotion, onShown);

  return (
    <ResultCard reduceMotion={reduceMotion}>
      <ResultTitle text="COMPLETED!" tone="gold" reduceMotion={reduceMotion} />
      <StarRow stars={stars} reduceMotion={reduceMotion} />
      <CompletedReward
        coins={shownCoins}
        streakBonus={streakBonus}
        chest={chest}
        reduceMotion={reduceMotion}
      />
      {chest === null ? null : (
        <CompletedChest
          chest={chest}
          hasStreakBonus={streakBonus !== null}
          reduceMotion={reduceMotion}
        />
      )}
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

const styles = StyleSheet.create({
  stars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  raised: {
    marginBottom: Spacing.two,
  },
});
