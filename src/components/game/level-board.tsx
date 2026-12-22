import { useRouter } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PlayArea, type PlayAreaHandle } from '@/components/game/play-area';
import { LevelHeader } from '@/components/play/level-header';
import { SettingsPanel } from '@/components/settings/settings-panel';
import { EmptyStateCard } from '@/components/ui/empty-state-card';
import { getLevelConfig } from '@/game';
import { type TimerDisplay } from '@/game-ui/level-timer';
import { useGeneratedLevel } from '@/game-ui/use-generated-level';

type LevelBoardProps = {
  level: number;
  onHome: () => void;
  /** Opens the next level (or Home after the last one). */
  onContinue: () => void;
  /** Opens the Shop over the level (FAILED!'s GET COINS). */
  onGetCoins: () => void;
};

/** The pill while the level generates: the full limit, not counting. Null on untimed levels. */
function waitingTimer(level: number): TimerDisplay | null {
  const { timeLimitSeconds } = getLevelConfig(level);
  return timeLimitSeconds === null ? null : { seconds: timeLimitSeconds, isUrgent: false };
}

/**
 * The game screen below the safe area: the header, the board area and the screen's one Settings
 * panel. It generates the level after the first paint: while that runs the area stays empty (no
 * spinner, which would only flash), and if generation fails it shows a card pointing the player
 * back Home, with no countdown. It owns the run counter that keys the play area, so a retry mounts
 * a fresh session of the same generated level without regenerating it.
 *
 * The Settings panel is always the second child, after the content of the current state, so it
 * never remounts while open, even when the level finishes generating. It offers Home in every state,
 * Replay once the level has loaded, and the full Settings screen, which opens over the level (whose
 * countdown pauses while it is covered).
 */
export function LevelBoard({ level, onHome, onContinue, onGetCoins }: LevelBoardProps) {
  const router = useRouter();
  const generated = useGeneratedLevel(level);
  const [run, setRun] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const playAreaRef = useRef<PlayAreaHandle>(null);

  function openSettings() {
    setIsSettingsOpen(true);
  }

  function closeSettings() {
    setIsSettingsOpen(false);
  }

  /** Closes the panel and leaves for Home in the same press, like the top bar's home button. */
  function settingsHome() {
    closeSettings();
    onHome();
  }

  /** Closes the panel and replays in the same press, so the countdown never runs in between. */
  function settingsReplay() {
    closeSettings();
    playAreaRef.current?.replay();
  }

  /** Closes the panel and opens the Settings screen over the level. */
  function settingsMore() {
    closeSettings();
    router.push('/settings');
  }

  let content: ReactNode;
  if (generated.status === 'loading') {
    content = (
      <>
        <LevelHeader
          level={level}
          timer={waitingTimer(level)}
          onHome={onHome}
          onSettings={openSettings}
        />
        <View style={styles.fill} />
      </>
    );
  } else if (generated.status === 'error') {
    content = (
      <>
        <LevelHeader level={level} timer={null} onHome={onHome} onSettings={openSettings} />
        <View style={[styles.fill, styles.centered]}>
          <EmptyStateCard
            icon="alert-circle-outline"
            title="LEVEL UNAVAILABLE"
            message="This level could not be loaded. Go Home and try again."
          />
        </View>
      </>
    );
  } else {
    content = (
      <PlayArea
        key={run}
        ref={playAreaRef}
        level={generated.level}
        isSettingsOpen={isSettingsOpen}
        onOpenSettings={openSettings}
        onHome={onHome}
        onContinue={onContinue}
        onRetry={() => setRun((current) => current + 1)}
        onGetCoins={onGetCoins}
      />
    );
  }

  return (
    <>
      {content}
      <SettingsPanel
        visible={isSettingsOpen}
        onClose={closeSettings}
        onHome={settingsHome}
        onMoreSettings={settingsMore}
        onReplay={generated.status === 'ready' ? settingsReplay : undefined}
      />
    </>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
  },
});
