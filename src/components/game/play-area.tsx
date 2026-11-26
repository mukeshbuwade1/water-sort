import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { GameBoard } from '@/components/game/game-board';
import { HelperBar } from '@/components/game/helper-bar';
import { NotEnoughCoinsPanel, ResetConfirmPanel } from '@/components/game/helper-panels';
import { OutcomeLayer } from '@/components/game/outcome-layer';
import { LevelHeader } from '@/components/play/level-header';
import { Spacing } from '@/constants/theme';
import { type Level } from '@/game';
import { POUR_DURATION_MS } from '@/game-ui/constants';
import { useBoardFeedback } from '@/game-ui/use-board-feedback';
import { useGameHelpers } from '@/game-ui/use-game-helpers';
import { useGameSession } from '@/game-ui/use-game-session';
import { useLevelOutcome } from '@/game-ui/use-level-outcome';
import { useLevelTimer } from '@/game-ui/use-level-timer';
import { usePlayerSettings } from '@/hooks/use-player';

type PlayAreaProps = {
  level: Level;
  /** The Settings panel is open: the countdown holds. */
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  onHome: () => void;
  /** Opens the next level (or Home after the last one). */
  onContinue: () => void;
  /** Mounts a fresh session of the same generated level. */
  onRetry: () => void;
};

/**
 * The playing part of the game screen: the header (with the countdown on timed levels), the board
 * with the helper bar under it, the helper panels and the outcome layer. It runs the session, its
 * helpers, the outcome and the countdown, and plays haptics and announcements for each event. With
 * Reduce Motion on, pours apply instantly and never lock input. One instance is one session: a
 * retry remounts it.
 */
export function PlayArea({
  level,
  isSettingsOpen,
  onOpenSettings,
  onHome,
  onContinue,
  onRetry,
}: PlayAreaProps) {
  const reduceMotion = useReducedMotion();
  const session = useGameSession(level, { pourDurationMs: reduceMotion ? 0 : POUR_DURATION_MS });
  const { vibration } = usePlayerSettings();
  useBoardFeedback(session.lastEvent, { vibration });
  const helpers = useGameHelpers(session);
  const outcome = useLevelOutcome({
    session,
    helpers,
    level,
    vibration,
    onRetry,
    onHome,
    onContinue,
  });
  const timer = useLevelTimer({
    limitSeconds: level.timeLimitSeconds,
    isDecided: outcome.isDecided,
    isPanelOpen: isSettingsOpen || helpers.openPanel !== null || outcome.isLayerOpen,
    attempt: session.attempt,
    onExpire: () => outcome.fail('timeout'),
  });
  const { slot } = helpers;

  return (
    <>
      <LevelHeader level={level.level} timer={timer} onHome={onHome} onSettings={onOpenSettings} />
      <View style={styles.area}>
        <GameBoard
          session={session}
          reduceMotion={reduceMotion}
          addBottleSlot={
            slot.visible
              ? {
                  disabled: slot.disabled,
                  accessibilityLabel: slot.accessibilityLabel,
                  onPress: slot.onPress,
                }
              : null
          }
        />
        <HelperBar undo={helpers.undo} reset={helpers.reset} addBottle={helpers.addBottle} />

        <NotEnoughCoinsPanel
          visible={helpers.openPanel === 'coins'}
          helper={helpers.coinsHelper}
          onClose={helpers.closePanel}
        />
        <ResetConfirmPanel
          visible={helpers.openPanel === 'reset'}
          onConfirm={helpers.confirmReset}
          onClose={helpers.closePanel}
        />
        <OutcomeLayer outcome={outcome} session={session} reduceMotion={reduceMotion} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    gap: Spacing.two,
  },
});
