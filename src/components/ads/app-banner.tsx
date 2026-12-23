import { type PropsWithChildren, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { type AppBannerHandle, useAppBanner } from '@/ads';
import { GameColors } from '@/constants/theme';

/** The fixed `BANNER` size, in dp. */
const BANNER_WIDTH = 320;
const BANNER_HEIGHT = 50;

/**
 * Every screen above the app's banner slot, while a banner can show. The slot sits under the
 * screens and pads for the bottom safe area itself, so while it shows the screens see a bottom
 * inset of 0 (`useSafeAreaInsets`, and the native `SafeAreaView`, which measures its own position)
 * and do not pad for it twice.
 */
export function AppBannerLayout({ children }: PropsWithChildren) {
  const banner = useAppBanner();
  const insets = useSafeAreaInsets();
  const hasBanner = banner !== null;
  const screenInsets = useMemo(
    () => (hasBanner ? { ...insets, bottom: 0 } : insets),
    [hasBanner, insets],
  );

  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        <SafeAreaInsetsContext value={screenInsets}>{children}</SafeAreaInsetsContext>
      </View>
      {banner === null ? null : <AppBanner banner={banner} bottomInset={insets.bottom} />}
    </View>
  );
}

type AppBannerProps = {
  banner: AppBannerHandle;
  bottomInset: number;
};

/**
 * The banner slot: full width, in the violet at the bottom of the screens' background, padded by
 * the bottom safe area, centring a fixed 320 x 50 box. The box is reserved, empty, while the ad
 * loads. Each mount is one load attempt: it reports its first load, or a failure before anything
 * loaded, once (a refresh that fails later keeps the ad on screen).
 */
function AppBanner({ banner, bottomInset }: AppBannerProps) {
  const { Component, unitId, size, onFirstLoad, onLoadFailed } = banner;
  const statusRef = useRef<'loading' | 'loaded' | 'failed'>('loading');

  function handleLoaded() {
    if (statusRef.current === 'loading') {
      statusRef.current = 'loaded';
      onFirstLoad();
    }
  }

  function handleFailed(reason: string | undefined) {
    if (statusRef.current === 'loading') {
      statusRef.current = 'failed';
      onLoadFailed(reason);
    }
  }

  return (
    <View style={[styles.slot, { paddingBottom: bottomInset }]}>
      <View style={styles.box}>
        <Component
          unitId={unitId}
          size={size}
          onAdLoaded={handleLoaded}
          onAdFailedToLoad={(error) => handleFailed(error.reason)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  slot: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: GameColors.backgroundBottom,
  },
  box: {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    overflow: 'hidden',
  },
});
