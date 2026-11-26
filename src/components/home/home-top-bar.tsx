import { StyleSheet, View } from 'react-native';

import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { PlayerLivesCounter } from '@/components/player/player-lives-counter';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { type ComingSoonFeature } from '@/constants/coming-soon';
import { Spacing } from '@/constants/theme';

type HomeTopBarProps = {
  onOpen: (feature: ComingSoonFeature) => void;
  onSettings: () => void;
};

/** Home's top row: profile, lives, coins with the shop button, and settings. */
export function HomeTopBar({ onOpen, onSettings }: HomeTopBarProps) {
  return (
    <View style={styles.row}>
      <RoundIconButton
        size="sm"
        icon="account"
        accessibilityLabel="Profile"
        onPress={() => onOpen('profile')}
      />
      <PlayerLivesCounter />
      <PlayerCoinCounter onAddPress={() => onOpen('coins')} />
      <RoundIconButton size="sm" icon="cog" accessibilityLabel="Settings" onPress={onSettings} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.half,
  },
});
