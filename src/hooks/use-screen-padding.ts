import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Layout, Spacing } from '@/constants/theme';

type ScreenPaddingOptions = {
  /**
   * Pad for the bottom safe area. While the app's banner shows, the inset is 0 here, because the
   * banner slot under every screen pads it.
   */
  bottomInset: boolean;
};

/**
 * Padding for a full-screen content column: the safe-area insets plus the screen gutter at the
 * sides (narrower below the compact breakpoint), a small gap at the top and `Spacing.three` at the
 * bottom.
 */
export function useScreenPadding({ bottomInset }: ScreenPaddingOptions) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gutter = width < Layout.compactBreakpoint ? Layout.gutterCompact : Layout.gutter;

  return {
    paddingTop: insets.top + Spacing.two,
    paddingLeft: insets.left + gutter,
    paddingRight: insets.right + gutter,
    paddingBottom: (bottomInset ? insets.bottom : 0) + Spacing.three,
  };
}
