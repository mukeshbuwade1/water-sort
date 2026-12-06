import { StyleSheet, View } from 'react-native';

import { ProfileTileButton } from '@/components/home/profile-tile-button';
import { PlayerCoinCounter } from '@/components/player/player-coin-counter';
import { PlayerLivesCounter } from '@/components/player/player-lives-counter';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { Spacing } from '@/constants/theme';

type HomeTopBarProps = {
  /** The profile button: the PROFILE panel. */
  onProfile: () => void;
  /** The coin counter: the Shop tab. */
  onShop: () => void;
  /** The hearts pill: the HEARTS panel. */
  onHearts: () => void;
  onSettings: () => void;
};

const PROFILE_SIZE = 50;

/**
 * Home's top row, spread across the width: the profile tile (opens PROFILE), hearts (opens
 * HEARTS), coins (opens the Shop) and the ringed settings button.
 */
export function HomeTopBar({ onProfile, onShop, onHearts, onSettings }: HomeTopBarProps) {
  return (
    <View style={styles.row}>
      <ProfileTileButton size={PROFILE_SIZE} onPress={onProfile} />
      <PlayerLivesCounter onPress={onHearts} />
      <PlayerCoinCounter onPress={onShop} />
      <RoundIconButton
        size="md"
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
    justifyContent: 'space-between',
    gap: Spacing.one,
  },
});
