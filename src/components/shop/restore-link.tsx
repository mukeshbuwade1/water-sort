import { Pressable, StyleSheet } from 'react-native';

import { playSound } from '@/audio';
import { GameText } from '@/components/ui/game-text';
import { Layout, Opacity, ShopColors, Spacing } from '@/constants/theme';
import { type RestoreButtonView } from '@/game-ui/shop-model';

type RestoreLinkProps = {
  view: RestoreButtonView;
  onPress: () => void;
};

/**
 * RESTORE PURCHASES as a quiet underlined link under the cards: it is rarely needed, so it doesn't
 * compete with the price buttons. It keeps a full touch target and plays the tap sound.
 */
export function RestoreLink({ view, onPress }: RestoreLinkProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={view.accessibilityLabel}
      accessibilityState={{ disabled: view.disabled }}
      disabled={view.disabled}
      hitSlop={Spacing.two}
      onPress={() => {
        onPress();
        playSound('tap');
      }}
      style={[styles.link, view.disabled ? styles.disabled : null]}>
      <GameText variant="label" numberOfLines={1} style={styles.text}>
        {view.label}
      </GameText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: Layout.minTouchTarget,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  disabled: {
    opacity: Opacity.disabled,
  },
  text: {
    color: ShopColors.link,
    textDecorationLine: 'underline',
  },
});
