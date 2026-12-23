import { useWindowDimensions } from 'react-native';

import { Layout } from '@/constants/theme';

/**
 * Whether the window is short (under `Layout.shortScreenHeight` points), such as a small phone or a
 * large display size: the game screen then shrinks its hint card and helper bar, not just the
 * bottles, so the board keeps its room.
 */
export function useIsShortScreen(): boolean {
  const { height } = useWindowDimensions();
  return height < Layout.shortScreenHeight;
}
