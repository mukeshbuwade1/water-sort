import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type GameBannerHandle } from '@/ads';

/** The fixed `BANNER` size, in dp. */
const BANNER_WIDTH = 320;
const BANNER_HEIGHT = 50;

type GameBannerProps = {
  banner: GameBannerHandle;
};

/**
 * The game screen's banner slot, under the content column: full width, padded by the bottom safe
 * area, centring a fixed 320 x 50 box. The box is reserved, empty, while the ad loads, so the board
 * resizes only when the slot appears or collapses. It has no background of its own.
 */
export function GameBanner({ banner }: GameBannerProps) {
  const insets = useSafeAreaInsets();
  const { Component, unitId, size, onLoaded, onFailed } = banner;
  const insetStyle = { paddingBottom: insets.bottom };

  return (
    <View style={[styles.slot, insetStyle]}>
      <View style={styles.box}>
        <Component
          unitId={unitId}
          size={size}
          onAdLoaded={onLoaded}
          onAdFailedToLoad={(error) => onFailed(error.reason)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  box: {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    overflow: 'hidden',
  },
});
