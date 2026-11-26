import { StyleSheet, View } from 'react-native';

import { TierBadge } from '@/components/game/tier-badge';
import { PlayTopBar } from '@/components/play/play-top-bar';
import { Spacing } from '@/constants/theme';
import { getLevelConfig } from '@/game';
import { type TimerDisplay } from '@/game-ui/level-timer';

type LevelHeaderProps = {
  level: number;
  /** The countdown on Hard and Pro levels; null on untimed levels or when generation failed. */
  timer: TimerDisplay | null;
  onHome: () => void;
  onSettings: () => void;
};

/** The top of the game screen: the top row, then the tier badge. */
export function LevelHeader({ level, timer, onHome, onSettings }: LevelHeaderProps) {
  const { tier, isBonus } = getLevelConfig(level);

  return (
    <View style={styles.header}>
      <PlayTopBar level={level} timer={timer} onHome={onHome} onSettings={onSettings} />
      <TierBadge tier={tier} isBonus={isBonus} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: Spacing.two,
  },
});
