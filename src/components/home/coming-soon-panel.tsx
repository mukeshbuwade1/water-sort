import { StyleSheet } from 'react-native';

import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { COMING_SOON, type ComingSoonFeature } from '@/constants/coming-soon';

type ComingSoonPanelProps = {
  /** The last feature opened; kept while the panel fades out so its text does not change. */
  feature: ComingSoonFeature;
  visible: boolean;
  onClose: () => void;
};

/** "Coming soon" GamePanel for a Home feature that is not built yet. */
export function ComingSoonPanel({ feature, visible, onClose }: ComingSoonPanelProps) {
  const { title, message } = COMING_SOON[feature];

  return (
    <GamePanel visible={visible} title={title} onClose={onClose}>
      <GameText tone="dark" style={styles.message}>
        {message}
      </GameText>
      <PillButton size="md" label="OK" accessibilityLabel="OK" onPress={onClose} />
    </GamePanel>
  );
}

const styles = StyleSheet.create({
  message: {
    textAlign: 'center',
  },
});
