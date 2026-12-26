import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Layout, Spacing } from '@/constants/theme';

type ScreenPaddingOptions = {
  /**
   * Pad for the bottom safe area. While the app's banner shows, the inset is 0 here, because the
   * banner slot under every screen pads it.
   */
  bottomInset: boolean;
  /** The gap under the content, on top of any inset. Defaults to `Spacing.three`. */
  bottomGap?: number;
};

/**
 * Padding for a full-screen content column: the safe-area insets plus the screen gutter at the
 * sides (narrower below the compact breakpoint), a small gap at the top and `bottomGap`
 * (`Spacing.three` unless set) at the bottom.
 */
export function useScreenPadding({ bottomInset, bottomGap = Spacing.three }: ScreenPaddingOptions) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gutter = width < Layout.compactBreakpoint ? Layout.gutterCompact : Layout.gutter;

  return {
    paddingTop: insets.top + Spacing.two,
    paddingLeft: insets.left + gutter,
    paddingRight: insets.right + gutter,
    paddingBottom: (bottomInset ? insets.bottom : 0) + bottomGap,
  };
}
