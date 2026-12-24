import { Confetti } from '@mukeshbuwade1/game-ui';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { CompletedOverlay } from '@/components/game/completed-overlay';
import { FailedOverlay } from '@/components/game/failed-overlay';
import { useLevelFadeStyle } from '@/components/game/level-fade';
import { NoMovesPanel } from '@/components/game/no-moves-panel';
import { OUT_OF_HEARTS_TITLE, OutOfHeartsContent } from '@/components/hearts/out-of-hearts-content';
import { GameColors, Motion } from '@/constants/theme';
import { type GameSession } from '@/game-ui/use-game-session';
import { type LevelOutcome, type OutcomeContent } from '@/game-ui/use-level-outcome';
import { DarkKitTheme } from '@/kit/dark-kit-theme';
import { KitPanel } from '@/kit/kit-popup';

type OutcomeLayerProps = {
  outcome: LevelOutcome;
  session: GameSession;
  reduceMotion: boolean;
};

/** What the layer draws: its content, and whether that content has been revealed yet. */
type Shown = { content: OutcomeContent; isRevealed: boolean };

/**
 * The live content while the layer is open; while it closes, the last content it showed, so the
 * closing Modal never renders empty.
 */
function useShown(content: OutcomeContent | null, isRevealed: boolean): Shown | null {
  const [last, setLast] = useState<Shown | null>(null);
  const isNew =
    content !== null &&
    (last === null || last.content !== content || last.isRevealed !== isRevealed);
  if (isNew) {
    setLast({ content, isRevealed });
  }
  return content === null ? last : { content, isRevealed };
}

/**
 * The game screen's single outcome Modal: COMPLETED!, FAILED!, NO MOVES LEFT or OUT OF HEARTS. It
 * becomes visible in the render in which the level is won or stuck, blocking touches at once, and
 * reveals its content (with the dimmed backdrop) once the last pour has landed, after the sparkles
 * for a win. Moving between contents swaps only the children, never closing the Modal. Android back
 * and Escape follow the content (`outcome.requestClose`). A Modal draws above every screen, so it
 * shows only while the game screen is focused: it hides while the Shop (GET COINS) is pushed over
 * the level, and shows again, remounting its children, when the player comes back.
 */
export function OutcomeLayer({ outcome, session, reduceMotion }: OutcomeLayerProps) {
  const shown = useShown(outcome.content, outcome.isRevealed);
  const isFocused = useIsFocused();

  return (
    <Modal
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      visible={outcome.content !== null && isFocused}
      onRequestClose={outcome.requestClose}>
      {/* The Modal covers the whole window, banner included, so it measures the window's insets. */}
      {shown === null ? null : (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
          <OutcomeStage
            shown={shown}
            outcome={outcome}
            session={session}
            reduceMotion={reduceMotion}
          />
        </SafeAreaProvider>
      )}
    </Modal>
  );
}

/**
 * The backdrop opacity: transparent until the content is revealed, then a fade to full over
 * `Motion.panelFadeMs`. Under Reduce Motion it is a static style, so the first frame is final.
 */
function useBackdropStyle(isRevealed: boolean, reduceMotion: boolean) {
  const opacity = useSharedValue<number>(0);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }
    opacity.set(isRevealed ? withTiming(1, { duration: Motion.panelFadeMs }) : 0);
  }, [isRevealed, opacity, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  if (!reduceMotion) {
    return animatedStyle;
  }
  return isRevealed ? styles.opaque : styles.clear;
}

type OutcomeStageProps = {
  shown: Shown;
  outcome: LevelOutcome;
  session: GameSession;
  reduceMotion: boolean;
};

/**
 * The Modal's contents, mounted only while it shows, so each presentation fades in afresh. It fades
 * out with the level when Next level leaves it.
 */
function OutcomeStage({ shown, outcome, session, reduceMotion }: OutcomeStageProps) {
  const backdropStyle = useBackdropStyle(shown.isRevealed, reduceMotion);
  const levelFadeStyle = useLevelFadeStyle();

  return (
    <Animated.View style={[styles.fill, levelFadeStyle]}>
      <Animated.View style={[styles.backdrop, backdropStyle]} />
      <View style={styles.centre}>
        {shown.isRevealed ? (
          <OutcomeBody
            content={shown.content}
            outcome={outcome}
            session={session}
            reduceMotion={reduceMotion}
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

type OutcomeBodyProps = {
  content: OutcomeContent;
  outcome: LevelOutcome;
  session: GameSession;
  reduceMotion: boolean;
};

function OutcomeBody({ content, outcome, session, reduceMotion }: OutcomeBodyProps) {
  switch (content) {
    case 'outOfHearts':
      return (
        <KitPanel title={OUT_OF_HEARTS_TITLE} onClose={outcome.closeOutOfHearts}>
          <OutOfHeartsContent continueLabel="Try again" onContinue={outcome.continueAfterHearts} />
        </KitPanel>
      );
    case 'failed':
      return outcome.failReason === null ? null : (
        <DarkKitTheme>
          <FailedOverlay
            reason={outcome.failReason}
            saver={outcome.saver}
            reduceMotion={reduceMotion}
            onHome={outcome.goHome}
            onTryAgain={outcome.tryAgain}
            onKeepStreak={outcome.keepStreak}
            onGetCoins={outcome.getCoins}
            onShown={outcome.onResultShown}
          />
        </DarkKitTheme>
      );
    case 'completed':
      return outcome.won === null ? null : (
        <DarkKitTheme>
          <Confetti play />
          <CompletedOverlay
            level={session.level.level}
            stars={outcome.won.stars}
            coins={outcome.won.coins}
            moves={session.history.length}
            helperUses={session.helperUses}
            streakBonus={outcome.won.streakBonus}
            chest={outcome.won.chest}
            reduceMotion={reduceMotion}
            onContinue={outcome.continueToNext}
            onHome={outcome.goHome}
            onShown={outcome.onResultShown}
          />
        </DarkKitTheme>
      );
    case 'stuck':
      return (
        <NoMovesPanel
          session={session}
          onUndo={outcome.stuckUndo}
          onAddBottle={outcome.stuckAddBottle}
          onGiveUp={() => outcome.fail('gaveUp')}
          onClose={outcome.dismissStuck}
        />
      );
  }
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: GameColors.backdrop,
  },
  opaque: {
    opacity: 1,
  },
  clear: {
    opacity: 0,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
