import { type PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ADS_ENABLED,
  type AppBannerHandle,
  type BannerSlotOpener,
  createBannerSlotOpener,
  useAppBanner,
} from '@/ads';
import { GameColors, Motion } from '@/constants/theme';

/** The fixed `BANNER` size, in dp. */
const BANNER_WIDTH = 320;
const BANNER_HEIGHT = 50;

/** Ads run on Android only; everywhere else there is never a banner, so there is no slot. */
const HAS_BANNER_SLOT = ADS_ENABLED && Platform.OS === 'android';

const EXPAND = { duration: Motion.bannerExpandMs, easing: Easing.out(Easing.cubic) };
const COLLAPSE = { duration: Motion.bannerCollapseMs, easing: Easing.in(Easing.cubic) };

/**
 * Every screen, above the app's banner slot on builds that can show a banner. Elsewhere the screens
 * fill the window and pad for the bottom safe area themselves.
 */
export function AppBannerLayout({ children }: PropsWithChildren) {
  return HAS_BANNER_SLOT ? (
    <BannerSlotLayout>{children}</BannerSlotLayout>
  ) : (
    <View style={styles.fill}>{children}</View>
  );
}

/**
 * The screens above the banner slot. The slot always pads for the bottom safe area, so the screens
 * always see a bottom inset of 0 from `useSafeAreaInsets` (which `VioletScreen` and the game screen
 * pad by) and the inset never changes hands, which would make them jump.
 *
 * The slot is only the safe area until a banner has loaded. The banner view loads at full size and
 * transparent, hanging from the slot's top edge over the safe area and off the bottom of the
 * window; once it has an ad the slot grows by the banner's height and the banner rises with its top
 * edge as it fades in, so the screens shrink gradually instead of jumping. It never draws above the
 * slot, so it never covers the screens, even where Android does not clip it. It stays closed while
 * a banner loads, fails or waits to retry, and closes again when the banner goes (No Ads, or
 * consent withdrawn). While a level is played the slot is held (`useHoldBannerSlot`): a banner that
 * loads then opens it only once the level ends, so the board never moves under the player's
 * finger. Until the slot opens, the banner takes no touches. Under Reduce Motion it opens and
 * closes at once.
 */
function BannerSlotLayout({ children }: PropsWithChildren) {
  const banner = useAppBanner();
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom;
  const screenInsets = useMemo(() => ({ ...insets, bottom: 0 }), [insets]);
  const reduceMotion = useReducedMotion();
  const reveal = useSharedValue(0);
  const hasBanner = banner !== null;
  /** The slot is open, or opening: only then may the banner take touches. */
  const [isOpen, setIsOpen] = useState(false);
  const [hadBanner, setHadBanner] = useState(hasBanner);
  const openerRef = useRef<BannerSlotOpener | null>(null);

  // The banner view is gone (No Ads, consent, or a failed load waiting to retry): the slot closes.
  if (hadBanner !== hasBanner) {
    setHadBanner(hasBanner);
    if (!hasBanner) {
      setIsOpen(false);
    }
  }

  const setOpen = useCallback(
    (open: boolean) => {
      const target = open ? 1 : 0;
      reveal.set(reduceMotion ? target : withTiming(target, open ? EXPAND : COLLAPSE));
    },
    [reduceMotion, reveal],
  );
  const setOpenRef = useRef(setOpen);

  useEffect(() => {
    setOpenRef.current = setOpen;
  });

  // Opens on the banner's first load, or once the level that holds the slot ends.
  useEffect(() => {
    const opener = createBannerSlotOpener(() => {
      setIsOpen(true);
      setOpenRef.current(true);
    });
    openerRef.current = opener;
    return () => opener.dispose();
  }, []);

  useEffect(() => {
    if (!hasBanner) {
      openerRef.current?.onBannerGone();
      setOpen(false);
    }
  }, [hasBanner, setOpen]);

  const openOnLoad = useCallback(() => openerRef.current?.onFirstLoad(), []);

  const slotStyle = useAnimatedStyle(() => ({
    height: bottomInset + reveal.get() * BANNER_HEIGHT,
  }));
  const boxStyle = useAnimatedStyle(() => ({ opacity: reveal.get() }));

  return (
    <View style={styles.fill}>
      <View style={styles.fill}>
        <SafeAreaInsetsContext value={screenInsets}>{children}</SafeAreaInsetsContext>
      </View>
      <Animated.View style={[styles.slot, { paddingBottom: bottomInset }, slotStyle]}>
        <Animated.View style={[styles.box, boxStyle]}>
          {banner === null ? null : (
            <AppBanner banner={banner} isRevealed={isOpen} onFirstLoad={openOnLoad} />
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

type AppBannerProps = {
  banner: AppBannerHandle;
  /** The slot is open: a loaded banner may take touches. */
  isRevealed: boolean;
  /** The banner view's first ad arrived: open the slot (now, or once a level ends). */
  onFirstLoad: () => void;
};

/**
 * The banner view in its fixed 320 x 50 box. Each mount is one load attempt: it reports its first
 * load, or a failure before anything loaded, once (a refresh that fails later keeps the ad on
 * screen). Until its first ad arrives and the slot opens, it takes no touches, so a transparent
 * banner can't be tapped.
 */
function AppBanner({ banner, isRevealed, onFirstLoad }: AppBannerProps) {
  const { Component, unitId, size, onLoadFailed } = banner;
  const statusRef = useRef<'loading' | 'loaded' | 'failed'>('loading');
  const [isLoaded, setIsLoaded] = useState(false);

  function handleLoaded() {
    if (statusRef.current === 'loading') {
      statusRef.current = 'loaded';
      setIsLoaded(true);
      banner.onFirstLoad();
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
    <View style={isLoaded && isRevealed ? styles.fill : styles.untouchable}>
      <Component
        unitId={unitId}
        size={size}
        onAdLoaded={handleLoaded}
        onAdFailedToLoad={(error) => handleFailed(error.reason)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  untouchable: {
    flex: 1,
    pointerEvents: 'none',
  },
  // The banner box hangs from the slot's top edge; while the slot is shorter than the box and the
  // safe area, the rest of the box lies over the safe area and below the window.
  slot: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'flex-start',
    overflow: 'hidden',
    backgroundColor: GameColors.backgroundBottom,
  },
  box: {
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    overflow: 'hidden',
  },
});
