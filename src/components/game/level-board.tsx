import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PlayArea } from '@/components/game/play-area';
import { LevelHeader } from '@/components/play/level-header';
import { EmptyStateCard } from '@/components/ui/empty-state-card';
import { getLevelConfig } from '@/game';
import { type TimerDisplay } from '@/game-ui/level-timer';
import { useGeneratedLevel } from '@/game-ui/use-generated-level';

type LevelBoardProps = {
  level: number;
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  onHome: () => void;
  /** Opens the next level (or Home after the last one). */
  onContinue: () => void;
};

/** The pill while the level generates: the full limit, not counting. Null on untimed levels. */
function waitingTimer(level: number): TimerDisplay | null {
  const { timeLimitSeconds } = getLevelConfig(level);
  return timeLimitSeconds === null ? null : { seconds: timeLimitSeconds, isUrgent: false };
}

/**
 * The game screen below the safe area: the header and the board area. It generates the level after
 * the first paint: while that runs the area stays empty (no spinner, which would only flash), and
 * if generation fails it shows a card pointing the player back Home, with no countdown. It owns the
 * run counter that keys the play area, so a retry mounts a fresh session of the same generated
 * level without regenerating it.
 */
export function LevelBoard({
  level,
  isSettingsOpen,
  onOpenSettings,
  onHome,
  onContinue,
}: LevelBoardProps) {
  const generated = useGeneratedLevel(level);
  const [run, setRun] = useState(0);

  if (generated.status === 'loading') {
    return (
      <>
        <LevelHeader
          level={level}
          timer={waitingTimer(level)}
          onHome={onHome}
          onSettings={onOpenSettings}
        />
        <View style={styles.fill} />
      </>
    );
  }
  if (generated.status === 'error') {
    return (
      <>
        <LevelHeader level={level} timer={null} onHome={onHome} onSettings={onOpenSettings} />
        <View style={[styles.fill, styles.centered]}>
          <EmptyStateCard
            icon="alert-circle-outline"
            title="LEVEL UNAVAILABLE"
            message="This level could not be loaded. Go Home and try again."
          />
        </View>
      </>
    );
  }
  return (
    <PlayArea
      key={run}
      level={generated.level}
      isSettingsOpen={isSettingsOpen}
      onOpenSettings={onOpenSettings}
      onHome={onHome}
      onContinue={onContinue}
      onRetry={() => setRun((current) => current + 1)}
    />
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
