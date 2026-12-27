import { useIsFocused } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useHoldBannerSlot, useIsFullScreenAdShowing } from '@/ads';
import { FirstLevelHint } from '@/components/game/first-level-hint';
import { GameBoard } from '@/components/game/game-board';
import { HelperBar } from '@/components/game/helper-bar';
import {
  AddBottleAdPanel,
  NoHintPanel,
  NotEnoughCoinsPanel,
  ResetConfirmPanel,
} from '@/components/game/helper-panels';
import { OutcomeLayer } from '@/components/game/outcome-layer';
import { LevelHeader } from '@/components/play/level-header';
import { Spacing } from '@/constants/theme';
import { type Level } from '@/game';
import { POUR_DURATION_MS } from '@/game-ui/constants';
import { firstLevelHintText, isFirstLevelHintShown } from '@/game-ui/first-level-hint';
import { useBoardFeedback } from '@/game-ui/use-board-feedback';
import { useGameHelpers } from '@/game-ui/use-game-helpers';
import { useGameSession } from '@/game-ui/use-game-session';
import { useLevelAnalytics } from '@/game-ui/use-level-analytics';
import { useLevelOutcome, type WinResult } from '@/game-ui/use-level-outcome';
import { useLevelTimer } from '@/game-ui/use-level-timer';
import { useResultSounds } from '@/game-ui/use-result-sounds';
import { useMountValue } from '@/hooks/use-mount-value';
import { usePlayerSettings } from '@/hooks/use-player';
import { getPlayerSnapshot } from '@/player/store';

type PlayAreaProps = {
  level: Level;
  /** The Settings panel is open: the countdown holds. */
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  onHome: () => void;
  onResultHome: () => void;
  /** Opens the next level (or Home after the last one). */
  onContinue: () => void;
  /** Mounts a fresh session of the same generated level. */
  onRetry: () => void;
  /** Opens the Shop over the level (FAILED!'s GET COINS). */
  onGetCoins: () => void;
};

/**
 * The coins a win paid, for its sounds: the level reward, the streak bonus and the level chest's
 * coins, each 0 when not paid (and all 0 before a win).
 */
function wonCoins(won: WinResult | null) {
  return {
    coins: won?.coins ?? 0,
    streakBonusCoins: won?.streakBonus?.coins ?? 0,
    chestCoins: won?.chest?.coins ?? 0,
  };
}

/**
 * The playing part of the game screen: the header (with the countdown on timed levels), level 1's
 * coach hint for a new player, the board with the helper bar under it (Settings, Reset, Undo, Hint
 * and Add bottle), the helper panels and the outcome layer. It runs the session, its helpers, the
 * outcome and the countdown, and plays haptics, sounds and announcements for each event, and the
 * win and fail sounds, and logs the level's analytics. With Reduce Motion on, pours apply
 * instantly and never lock input. One instance is one session: a retry remounts it.
 */
export function PlayArea({
  level,
  isSettingsOpen,
  onOpenSettings,
  onHome,
  onResultHome,
  onContinue,
  onRetry,
  onGetCoins,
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
    onHome: onResultHome,
    onContinue,
    onGetCoins,
  });
  useLevelAnalytics({ level, session, outcome });
  // A banner that loads while the level is played waits for it to end, so the board never moves.
  useHoldBannerSlot(!outcome.isDecided);
  useResultSounds({
    content: outcome.content,
    isRevealed: outcome.isRevealed,
    ...wonCoins(outcome.won),
  });
  const isFullScreenAdShowing = useIsFullScreenAdShowing();
  const isFocused = useIsFocused();
  const timer = useLevelTimer({
    limitSeconds: level.timeLimitSeconds,
    isDecided: outcome.isDecided,
    // Held while a panel is open (Add bottle's ad panel included), while an interstitial or
    // rewarded ad covers the screen, and while another screen (the Shop) is over the level.
    isPanelOpen:
      !isFocused ||
      isSettingsOpen ||
      helpers.openPanel !== null ||
      helpers.addBottleAd.visible ||
      outcome.isLayerOpen ||
      isFullScreenAdShowing,
    onExpire: () => outcome.fail('timeout'),
  });
  const { slot } = helpers;
  // Read once, so winning level 1 (which unlocks level 2) doesn't take the hint away mid-celebration.
  const showFirstLevelHint = useMountValue(() =>
    isFirstLevelHintShown(level.level, getPlayerSnapshot().currentLevel),
  );

  return (
    <>
      <LevelHeader level={level.level} timer={timer} onHome={onHome} />
      <View style={styles.area}>
        {showFirstLevelHint ? (
          <FirstLevelHint
            text={firstLevelHintText({
              hasSelection: session.selected !== null,
              pours: session.history.length,
              isWon: session.status === 'won',
            })}
          />
        ) : null}
        <GameBoard
          session={session}
          reduceMotion={reduceMotion}
          hint={helpers.shownHint}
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
        <HelperBar
          onSettings={onOpenSettings}
          undo={helpers.undo}
          hint={helpers.hint}
          reset={helpers.reset}
          addBottle={helpers.addBottle}
        />

        <NotEnoughCoinsPanel
          visible={helpers.openPanel === 'coins'}
          helper={helpers.coinsHelper}
          onWatch={helpers.watchAdFromCoinsPanel}
          onClose={helpers.closePanel}
        />
        <ResetConfirmPanel
          visible={helpers.openPanel === 'reset'}
          onConfirm={helpers.confirmReset}
          onClose={helpers.closePanel}
        />
        <AddBottleAdPanel
          visible={helpers.addBottleAd.visible}
          mode={helpers.addBottleAd.mode}
          onWatch={helpers.addBottleAd.watch}
          onRetry={helpers.addBottleAd.retry}
          onClose={helpers.addBottleAd.close}
        />
        <NoHintPanel visible={helpers.openPanel === 'noHint'} onClose={helpers.closePanel} />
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
