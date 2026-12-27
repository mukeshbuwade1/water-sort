import { Button, Text, useTheme } from '@mukeshbuwade1/game-ui';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useRewardedAvailability } from '@/ads';
import { ADD_BOTTLE_AD_PANEL_TEXT, type AddBottleAdPanelMode } from '@/game-ui/add-bottle-ad';
import {
  NO_HINT_MESSAGE,
  notEnoughCoinsMessage,
  type CoinHelper,
} from '@/game-ui/helper-bar-model';
import {
  NEED_COINS_AD_LOADING_TEXT,
  NEED_COINS_AD_READY_TEXT,
  needCoinsAdMode,
} from '@/game-ui/need-coins-ad';
import { useCoins } from '@/hooks/use-player';
import { KitPopup } from '@/kit/kit-popup';

type NotEnoughCoinsPanelProps = {
  visible: boolean;
  /** The helper the player could not afford; kept while the panel fades out. */
  helper: CoinHelper;
  /** Pays for the helper with the loaded rewarded ad. */
  onWatch: () => void;
  onClose: () => void;
};

/**
 * Need coins: what the helper costs, the player's balance, and that Reset is always free. While a
 * rewarded ad loads it says so, and once one is ready it offers it instead of the coins
 * (`needCoinsAdMode`).
 */
export function NotEnoughCoinsPanel({
  visible,
  helper,
  onWatch,
  onClose,
}: NotEnoughCoinsPanelProps) {
  const coins = useCoins();
  const theme = useTheme();
  const adMode = needCoinsAdMode(useRewardedAvailability());

  return (
    <KitPopup visible={visible} title="Need coins" onClose={onClose}>
      <Text align="center">{notEnoughCoinsMessage(helper, coins)}</Text>
      {adMode === 'loading' ? (
        <View style={styles.adLine} accessible accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={theme.colors.accent} />
          <Text tone="muted">{NEED_COINS_AD_LOADING_TEXT}</Text>
        </View>
      ) : null}
      {adMode === 'ready' ? (
        <>
          <Text tone="muted" align="center">
            {NEED_COINS_AD_READY_TEXT}
          </Text>
          <Button label="Watch ad" icon="video" onPress={onWatch} />
        </>
      ) : null}
      <Button label="OK" variant={adMode === 'ready' ? 'ghost' : 'primary'} onPress={onClose} />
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

const styles = StyleSheet.create({
  adLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
