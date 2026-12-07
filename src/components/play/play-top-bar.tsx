import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { TimerPill } from '@/components/play/timer-pill';
import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { GameText } from '@/components/ui/game-text';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { Layout, Spacing } from '@/constants/theme';
import { type TimerDisplay } from '@/game-ui/level-timer';

type PlayTopBarProps = {
  level: number;
  /** The countdown on Hard and Pro levels, shown under the title; null on untimed levels. */
  timer: TimerDisplay | null;
  onHome: () => void;
  onSettings: () => void;
};

const TITLE_MIN_FONT_SCALE = 0.5;

/**
 * The game screen's top row: home button, the level title centred in the space left over (with the
 * timer pill under it on timed levels), the coin counter (display only) and settings. Below the
 * compact breakpoint the title drops to body size so the row fits 320pt.
 */
export function PlayTopBar({ level, timer, onHome, onSettings }: PlayTopBarProps) {
  const { width } = useWindowDimensions();

  return (
    <View style={styles.row}>
      <RoundIconButton
        size="sm"
        ringed
        icon="home-variant"
        accessibilityLabel="Home"
        onPress={onHome}
      />
      <View style={styles.centre}>
        <GameText
          variant={width >= Layout.compactBreakpoint ? 'heading' : 'body'}
          accessibilityRole="header"
          accessibilityLabel={`Level ${level}`}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={TITLE_MIN_FONT_SCALE}
          style={styles.title}>
          LEVEL {level}
        </GameText>
        {timer ? <TimerPill seconds={timer.seconds} isUrgent={timer.isUrgent} /> : null}
      </View>
      <PlayerCoinCounter />
      <RoundIconButton
        size="sm"
        ringed
        icon="cog"
        accessibilityLabel="Settings"
        onPress={onSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
  },
  title: {
    alignSelf: 'stretch',
    textAlign: 'center',
  },
});
