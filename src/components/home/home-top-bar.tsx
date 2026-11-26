import { StyleSheet, View } from 'react-native';

import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { PlayerLivesCounter } from '@/components/player/player-lives-counter';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { type ComingSoonFeature } from '@/constants/coming-soon';
import { Spacing } from '@/constants/theme';

type HomeTopBarProps = {
  /** The profile button's "coming soon" panel. */
  onOpen: (feature: ComingSoonFeature) => void;
  /** The coin counter's plus button: the Shop tab. */
  onShop: () => void;
  /** The hearts pill: the HEARTS panel. */
  onHearts: () => void;
  onSettings: () => void;
};

/** Home's top row: profile, hearts (opens HEARTS), coins with the shop button, and settings. */
export function HomeTopBar({ onOpen, onShop, onHearts, onSettings }: HomeTopBarProps) {
  return (
    <View style={styles.row}>
      <RoundIconButton
        size="sm"
        icon="account"
        accessibilityLabel="Profile"
        onPress={() => onOpen('profile')}
      />
      <PlayerLivesCounter onPress={onHearts} />
      <PlayerCoinCounter onAddPress={onShop} />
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
