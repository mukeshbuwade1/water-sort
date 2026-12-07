import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { CoinIcon } from '@/components/ui/coin-icon';
import { type IconName, RoundIconButton } from '@/components/ui/round-icon-button';
import { type BadgeColorName, Layout, Spacing } from '@/constants/theme';
import { type HelperButtonModel } from '@/game-ui/use-game-helpers';

type HelperBarProps = {
  undo: HelperButtonModel;
  reset: HelperButtonModel;
  addBottle: HelperButtonModel;
};

const BADGE_COIN_SIZE = 16;

/**
 * The row of helper buttons under the board: Undo, Reset and Add Bottle. Each badge shows the
 * price (with a coin) or the free uses left. Below the compact breakpoint the buttons drop to the
 * small size so a 320pt phone keeps its bottle cells at least 44pt wide.
 */
export function HelperBar({ undo, reset, addBottle }: HelperBarProps) {
  const { width } = useWindowDimensions();
  const isCompact = width < Layout.compactBreakpoint;
  const size = isCompact ? 'sm' : 'lg';

  return (
    <View style={[styles.row, isCompact ? styles.rowCompact : styles.rowWide]}>
      <HelperButton icon="undo-variant" size={size} model={undo} />
      <HelperButton icon="restart" size={size} model={reset} />
      <HelperButton icon="bottle-tonic-plus" variant="mint" size={size} model={addBottle} />
    </View>
  );
}

type HelperButtonProps = {
  icon: IconName;
  /** Badge colour; defaults to violet. */
  variant?: BadgeColorName;
  size: 'sm' | 'lg';
  model: HelperButtonModel;
};

function HelperButton({ icon, variant = 'violet', size, model }: HelperButtonProps) {
  return (
    <RoundIconButton
      icon={icon}
      size={size}
      variant={variant}
      accessibilityLabel={model.accessibilityLabel}
      badge={model.badge.text}
      badgeIcon={model.badge.isPrice ? <CoinIcon size={BADGE_COIN_SIZE} /> : undefined}
      disabled={model.disabled}
      onPress={model.onPress}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  rowCompact: {
    gap: Spacing.four,
  },
  rowWide: {
    gap: Spacing.five,
  },
});
