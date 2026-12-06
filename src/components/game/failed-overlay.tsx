import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRef } from 'react';
import { type PressableInstance, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ResultButtons, ResultCard, ResultTitle } from '@/components/game/result-overlay-parts';
import { StreakSaverRow } from '@/components/game/streak-saver-row';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { GameColors, Motion } from '@/constants/theme';
import { type FailReason } from '@/game-ui/level-outcome';
import { useEntrance } from '@/game-ui/use-entrance';
import { useResultFocus } from '@/game-ui/use-result-focus';
import { type StreakSaverState } from '@/game-ui/win-streak-model';
import { useActOnce } from '@/hooks/use-act-once';

type FailedOverlayProps = {
  reason: FailReason;
  /** The win streak saver for this attempt, or null for none. */
  saver: StreakSaverState | null;
  reduceMotion: boolean;
  onHome: () => void;
  /** Restarts the level with a heart, or shows OUT OF HEARTS without one. */
  onTryAgain: () => void;
  /** KEEP STREAK; false when nothing was bought. */
  onKeepStreak: () => boolean;
  /** GET COINS: the Shop over the level. */
  onGetCoins: () => void;
  /** Called once focus is on TRY AGAIN, to announce the result (and play the haptic). */
  onShown: () => void;
};

const REASON_TEXT: Record<FailReason, string> = {
  timeout: "TIME'S UP!",
  gaveUp: 'YOU GAVE UP',
};

const HEART_SIZE = 96;
/** The heart is smaller while the streak saver row shows, so the card fits a small screen. */
const HEART_SIZE_WITH_SAVER = 72;
/** The broken heart springs down from this scale. */
const HEART_POP_FROM = 1.3;
/** The -1 badge rises this far into place. */
const BADGE_RISE = 12;

/**
 * FAILED!: the title, why the level failed, a broken heart with -1, the win streak saver when one
 * is offered or was just bought, and the home button and TRY AGAIN. The heart is already spent
 * when this shows. Focus moves to TRY AGAIN once it is visible, including each time this returns
 * from OUT OF HEARTS or the Shop; the buttons act at most once per showing.
 */
export function FailedOverlay({
  reason,
  saver,
  reduceMotion,
  onHome,
  onTryAgain,
  onKeepStreak,
  onGetCoins,
  onShown,
}: FailedOverlayProps) {
  const tryAgainRef = useRef<PressableInstance>(null);
  const actOnce = useActOnce();
  useResultFocus(tryAgainRef, reduceMotion, onShown);

  return (
    <ResultCard reduceMotion={reduceMotion}>
      <ResultTitle text="FAILED!" tone="red" reduceMotion={reduceMotion} />
      <GameText variant="heading" style={styles.centered}>
        {REASON_TEXT[reason]}
      </GameText>
      <BrokenHeart isSmall={saver !== null} reduceMotion={reduceMotion} />
      {saver === null ? null : (
        <StreakSaverRow
          saver={saver}
          reduceMotion={reduceMotion}
          onKeep={onKeepStreak}
          onGetCoins={onGetCoins}
        />
      )}
      <ResultButtons reduceMotion={reduceMotion}>
        <RoundIconButton
          size="lg"
          icon="home-variant"
          accessibilityLabel="Home"
          onPress={() => actOnce(onHome)}
        />
        <PillButton
          ref={tryAgainRef}
          size="md"
          icon="restart"
          label="TRY AGAIN"
          accessibilityLabel="Try again"
          onPress={() => actOnce(onTryAgain)}
        />
      </ResultButtons>
    </ResultCard>
  );
}

/** The broken heart with a -1 over its lower right, read as one element; smaller beside the saver. */
function BrokenHeart({ isSmall, reduceMotion }: { isSmall: boolean; reduceMotion: boolean }) {
  const size = isSmall ? HEART_SIZE_WITH_SAVER : HEART_SIZE;
  const heartEntrance = useEntrance({ reduceMotion, popFrom: HEART_POP_FROM });
  const badgeEntrance = useEntrance({
    reduceMotion,
    durationMs: Motion.overlayRiseMs,
    riseFrom: BADGE_RISE,
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="You lost 1 heart"
      style={isSmall ? styles.heartWithSaver : styles.heart}>
      <Animated.View style={heartEntrance}>
        <MaterialCommunityIcons name="heart-broken" size={size} color={GameColors.redTop} />
      </Animated.View>
      <Animated.View style={[styles.badge, badgeEntrance]}>
        <GameText variant="heading">-1</GameText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    textAlign: 'center',
  },
  heart: {
    width: HEART_SIZE,
    height: HEART_SIZE,
  },
  heartWithSaver: {
    width: HEART_SIZE_WITH_SAVER,
    height: HEART_SIZE_WITH_SAVER,
  },
  badge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
});
