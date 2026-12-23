import { Button, Text } from '@mukeshbuwade1/game-ui';

import {
  NO_AD_READY_MESSAGE,
  NO_HINT_MESSAGE,
  notEnoughCoinsMessage,
  type PaidHelper,
} from '@/game-ui/helper-bar-model';
import { useCoins } from '@/hooks/use-player';
import { KitPopup } from '@/kit/kit-popup';

type NotEnoughCoinsPanelProps = {
  visible: boolean;
  /** The helper the player could not afford; kept while the panel fades out. */
  helper: PaidHelper;
  onClose: () => void;
};

/** Need coins: what the helper costs, the player's balance, and that Reset is always free. */
export function NotEnoughCoinsPanel({ visible, helper, onClose }: NotEnoughCoinsPanelProps) {
  const coins = useCoins();

  return (
    <KitPopup visible={visible} title="Need coins" onClose={onClose}>
      <Text align="center">{notEnoughCoinsMessage(helper, coins)}</Text>
      <Button label="OK" onPress={onClose} />
    </KitPopup>
  );
}

type ResetConfirmPanelProps = {
  visible: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

/**
 * Reset level: confirms throwing away this attempt's pours and added bottle, with Reset as
 * the main button and Cancel under it.
 */
export function ResetConfirmPanel({ visible, onConfirm, onClose }: ResetConfirmPanelProps) {
  return (
    <KitPopup visible={visible} title="Reset level" onClose={onClose}>
      <Text align="center">
        Start this level again? Your pours and any added bottle will be lost, and coins you spent
        aren&apos;t returned.
      </Text>
      <Button label="Reset" icon="restart" onPress={onConfirm} />
      <Button label="Cancel" variant="ghost" onPress={onClose} />
    </KitPopup>
  );
}

type NoAdReadyPanelProps = {
  visible: boolean;
  onClose: () => void;
};

/** No ad yet: Add Bottle's ad is still loading, so the player tries again in a moment. */
export function NoAdReadyPanel({ visible, onClose }: NoAdReadyPanelProps) {
  return (
    <KitPopup visible={visible} title="No ad yet" onClose={onClose}>
      <Text align="center">{NO_AD_READY_MESSAGE}</Text>
      <Button label="OK" onPress={onClose} />
    </KitPopup>
  );
}

type NoHintPanelProps = {
  visible: boolean;
  onClose: () => void;
};

/** No hint: no winning move from this board, so nothing was charged. */
export function NoHintPanel({ visible, onClose }: NoHintPanelProps) {
  return (
    <KitPopup visible={visible} title="No hint" onClose={onClose}>
      <Text align="center">{NO_HINT_MESSAGE}</Text>
      <Button label="OK" onPress={onClose} />
    </KitPopup>
  );
}
