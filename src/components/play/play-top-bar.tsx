import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { CoinCounter } from '@/components/ui/coin-counter';
import { GameText } from '@/components/ui/game-text';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { Layout, Spacing } from '@/constants/theme';

type PlayTopBarProps = {
  level: number;
  coins: number;
  onHome: () => void;
  onSettings: () => void;
};

const TITLE_MIN_FONT_SCALE = 0.5;

/**
 * The game screen's top row: home button, the level title centred in the space left over, the coin
 * counter (display only) and settings. Below the compact breakpoint the title drops to body size so
 * the row fits 320pt.
 */
export function PlayTopBar({ level, coins, onHome, onSettings }: PlayTopBarProps) {
  const { width } = useWindowDimensions();

  return (
    <View style={styles.row}>
      <RoundIconButton size="sm" icon="home-variant" accessibilityLabel="Home" onPress={onHome} />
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
      <CoinCounter amount={coins} />
      <RoundIconButton size="sm" icon="cog" accessibilityLabel="Settings" onPress={onSettings} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
});
