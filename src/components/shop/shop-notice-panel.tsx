import { Button, ListIcon, Text, useThemedStyles, type Theme } from '@mukeshbuwade1/game-ui';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CoinPile } from '@/components/shop/coin-pile';
import { type NoticeArt, shopNoticeContent } from '@/game-ui/shop-model';
import { KitPopup } from '@/kit/kit-popup';
import { type ShopNotice } from '@/shop';

type ShopNoticePanelProps = {
  notice: ShopNotice | null;
  /** The Shop has focus: a notice set elsewhere waits until the Shop is shown again. */
  isFocused: boolean;
  /** OK, the close button and Android back. */
  onDismiss: () => void;
};

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    art: { alignItems: 'center', paddingTop: t.space.xs },
  });

function NoticeArtView({ art }: { art: NoticeArt }) {
  if (art === null) {
    return null;
  }
  if (art.kind === 'coins') {
    return <CoinPile count={art.pileCoins} />;
  }
  return <ListIcon icon="noAds" />;
}

/**
 * The Shop's result popup (Table N): Thank you!, Purchase pending, Purchase failed or Restore. It
 * keeps showing the last notice while it fades out.
 */
export function ShopNoticePanel({ notice, isFocused, onDismiss }: ShopNoticePanelProps) {
  const styles = useThemedStyles(makeStyles);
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
    <KitPopup visible={notice !== null && isFocused} title={title} onClose={onDismiss}>
      {art === null ? null : (
        <View style={styles.art}>
          <NoticeArtView art={art} />
        </View>
      )}
      <Text align="center">{message}</Text>
      <Button label="OK" onPress={onDismiss} />
    </KitPopup>
  );
}
