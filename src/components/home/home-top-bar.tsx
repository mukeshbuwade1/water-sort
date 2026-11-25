import { StyleSheet, View } from 'react-native';

import { CoinCounter } from '@/components/ui/coin-counter';
import { LivesCounter } from '@/components/ui/lives-counter';
import { RoundIconButton } from '@/components/ui/round-icon-button';
import { type ComingSoonFeature } from '@/constants/coming-soon';
import { Spacing } from '@/constants/theme';

type HomeTopBarProps = {
  coins: number;
  lives: number;
  nextLifeInSeconds: number | null;
  onOpen: (feature: ComingSoonFeature) => void;
};

/** Home's top row: profile, lives, coins with the shop button, and settings. */
export function HomeTopBar({ coins, lives, nextLifeInSeconds, onOpen }: HomeTopBarProps) {
  return (
    <View style={styles.row}>
      <RoundIconButton
        size="sm"
        icon="account"
        accessibilityLabel="Profile"
        onPress={() => onOpen('profile')}
      />
      <LivesCounter lives={lives} nextLifeInSeconds={nextLifeInSeconds} />
      <CoinCounter amount={coins} onAddPress={() => onOpen('coins')} />
      <RoundIconButton
        size="sm"
        icon="cog"
        accessibilityLabel="Settings"
        onPress={() => onOpen('settings')}
      />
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
