import { StyleSheet } from 'react-native';

import { GameColors, Radius, Shadows } from '@/constants/theme';

const CARD_BORDER = 3;

/** The gold-bordered light card that the coin packs and No Ads share. */
export const shopCardStyles = StyleSheet.create({
  frame: {
    borderWidth: CARD_BORDER,
    borderColor: GameColors.gold,
    borderRadius: Radius.lg,
    backgroundColor: GameColors.panelCard,
    boxShadow: Shadows.raised,
  },
});
