import { Button, Text, useTheme } from '@mukeshbuwade1/game-ui';
import { ActivityIndicator } from 'react-native';

import { ADD_BOTTLE_AD_PANEL_TEXT, type AddBottleAdPanelMode } from '@/game-ui/add-bottle-ad';
import {
  NO_HINT_MESSAGE,
  notEnoughCoinsMessage,
  type CoinHelper,
} from '@/game-ui/helper-bar-model';
import { useCoins } from '@/hooks/use-player';
import { KitPopup } from '@/kit/kit-popup';

type NotEnoughCoinsPanelProps = {
  visible: boolean;
  /** The helper the player could not afford; kept while the panel fades out. */
  helper: CoinHelper;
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
        Start this level again? Your pours will be lost, and coins you spent aren&apos;t returned.
      </Text>
      <Button label="Reset" icon="restart" onPress={onConfirm} />
      <Button label="Cancel" variant="ghost" onPress={onClose} />
    </KitPopup>
  );
}

type AddBottleAdPanelProps = {
  visible: boolean;
  mode: AddBottleAdPanelMode;
  onWatch: () => void;
  onRetry: () => void;
  onClose: () => void;
};

/**
 * Add Bottle's ad: loading (a spinner and Cancel), then Watch ad once it loads, without closing.
 * When ads can't load or the phone is offline it says why, with Try again.
 */
export function AddBottleAdPanel({
  visible,
  mode,
  onWatch,
  onRetry,
  onClose,
}: AddBottleAdPanelProps) {
  const theme = useTheme();
  const { title, message } = ADD_BOTTLE_AD_PANEL_TEXT[mode];

  return (
    <KitPopup visible={visible} title={title} onClose={onClose}>
      <Text align="center">{message}</Text>
      {mode === 'loading' ? (
        <ActivityIndicator
          size="large"
          color={theme.colors.accent}
          accessibilityLabel="Loading an ad"
        />
      ) : null}
      {mode === 'ready' ? <Button label="Watch ad" icon="video" onPress={onWatch} /> : null}
      {mode === 'blocked' || mode === 'offline' ? (
        <Button label="Try again" icon="restart" onPress={onRetry} />
      ) : null}
      <Button label={mode === 'loading' ? 'Cancel' : 'Close'} variant="ghost" onPress={onClose} />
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
