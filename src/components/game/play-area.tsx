import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { GameBoard } from '@/components/game/game-board';
import { HelperBar } from '@/components/game/helper-bar';
import { NotEnoughCoinsPanel, ResetConfirmPanel } from '@/components/game/helper-panels';
import { Spacing } from '@/constants/theme';
import { type Level } from '@/game';
import { POUR_DURATION_MS } from '@/game-ui/constants';
import { useBoardFeedback } from '@/game-ui/use-board-feedback';
import { useGameHelpers } from '@/game-ui/use-game-helpers';
import { useGameSession } from '@/game-ui/use-game-session';
import { usePlayerSettings } from '@/hooks/use-player';

type PlayAreaProps = {
  level: Level;
};

/**
 * The playing part of the game screen: the board with the helper bar under it, and the helper
 * panels. It runs the session and its helpers, and plays haptics and announcements for each
 * event. With Reduce Motion on, pours apply instantly and never lock input.
 */
export function PlayArea({ level }: PlayAreaProps) {
  const reduceMotion = useReducedMotion();
  const session = useGameSession(level, { pourDurationMs: reduceMotion ? 0 : POUR_DURATION_MS });
  const { vibration } = usePlayerSettings();
  useBoardFeedback(session.lastEvent, { vibration });
  const helpers = useGameHelpers(session);
  const { slot } = helpers;

  return (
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
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    gap: Spacing.two,
  },
});
