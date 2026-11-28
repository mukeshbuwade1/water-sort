import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { CoinPile } from '@/components/shop/coin-pile';
import { GamePanel } from '@/components/ui/game-panel';
import { GameText } from '@/components/ui/game-text';
import { PillButton } from '@/components/ui/pill-button';
import { GameColors } from '@/constants/theme';
import { type NoticeArt, shopNoticeContent } from '@/game-ui/shop-model';
import { type ShopNotice } from '@/shop';

type ShopNoticePanelProps = {
  notice: ShopNotice | null;
  /** The Shop has focus: a notice set elsewhere waits until the Shop is shown again. */
  isFocused: boolean;
  /** OK, the close button and Android back. */
  onDismiss: () => void;
};

const NO_ADS_ICON_SIZE = 56;

function NoticeArtView({ art }: { art: NoticeArt }) {
  if (art === null) {
    return null;
  }
  if (art.kind === 'coins') {
    return <CoinPile count={art.pileCoins} />;
  }
  return (
    <MaterialCommunityIcons
      aria-hidden
      name="advertisements-off"
      size={NO_ADS_ICON_SIZE}
      color={GameColors.violetBottom}
    />
  );
}

/**
 * The Shop's result panel (Table N): THANK YOU!, PURCHASE PENDING, PURCHASE FAILED or RESTORE. It
 * keeps showing the last notice while it fades out.
 */
export function ShopNoticePanel({ notice, isFocused, onDismiss }: ShopNoticePanelProps) {
  const [lastNotice, setLastNotice] = useState<ShopNotice | null>(notice);
  if (notice !== null && notice !== lastNotice) {
    setLastNotice(notice);
  }
  const shown = notice ?? lastNotice;
  if (shown === null) {
    return null;
  }
  const { title, message, art } = shopNoticeContent(shown);

  return (
    <GamePanel visible={notice !== null && isFocused} title={title} onClose={onDismiss}>
      <NoticeArtView art={art} />
      <GameText tone="dark" style={styles.message}>
        {message}
      </GameText>
      <PillButton size="md" label="OK" accessibilityLabel="OK" onPress={onDismiss} />
    </GamePanel>
  );
}

const styles = StyleSheet.create({
  message: {
    textAlign: 'center',
  },
});
