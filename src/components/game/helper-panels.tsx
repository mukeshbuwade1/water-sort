import { StyleSheet, View } from 'react-native';

import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { Spacing } from '@/constants/theme';
import { notEnoughCoinsMessage, type PaidHelper } from '@/game-ui/helper-bar-model';
import { useCoins } from '@/hooks/use-player';

type NotEnoughCoinsPanelProps = {
  visible: boolean;
  /** The helper the player could not afford; kept while the panel fades out. */
  helper: PaidHelper;
  onClose: () => void;
};

/** NEED COINS: what the helper costs, the player's balance, and that Reset is always free. */
export function NotEnoughCoinsPanel({ visible, helper, onClose }: NotEnoughCoinsPanelProps) {
  const coins = useCoins();

  return (
    <GamePanel visible={visible} title="NEED COINS" onClose={onClose}>
      <GameText tone="dark" style={styles.message}>
        {notEnoughCoinsMessage(helper, coins)}
      </GameText>
      <PillButton size="md" label="OK" accessibilityLabel="OK" onPress={onClose} />
    </GamePanel>
  );
}

type ResetConfirmPanelProps = {
  visible: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * RESET LEVEL: confirms throwing away this attempt's pours and added bottle. The buttons stack,
 * because two side by side do not fit the card on a 320pt phone.
 */
export function ResetConfirmPanel({ visible, onConfirm, onClose }: ResetConfirmPanelProps) {
  return (
    <GamePanel visible={visible} title="RESET LEVEL" onClose={onClose}>
      <GameText tone="dark" style={styles.message}>
        Start this level again from the beginning? Your pours and any added bottle will be lost.
        Coins you spent are not returned.
      </GameText>
      <View style={styles.buttons}>
        <PillButton
          size="md"
          variant="red"
          icon="restart"
          label="RESET"
          accessibilityLabel="Reset level"
          onPress={onConfirm}
        />
        <PillButton
          size="md"
          variant="violet"
          label="CANCEL"
          accessibilityLabel="Cancel"
          onPress={onClose}
        />
      </View>
    </GamePanel>
  );
}

const styles = StyleSheet.create({
  message: {
    textAlign: 'center',
  },
  buttons: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
});
