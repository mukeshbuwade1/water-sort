import {
  Coin,
  Icon,
  type IconName,
  Text,
  type Theme,
  useFeedback,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { Pressable, StyleSheet, View } from 'react-native';

import { type HelperBadge, USED_BADGE } from '@/game-ui/helper-bar-model';
import { type HelperButtonModel } from '@/game-ui/use-game-helpers';

type HelperBarProps = {
  undo: HelperButtonModel;
  reset: HelperButtonModel;
  addBottle: HelperButtonModel;
};

const ICON_SIZE = 24;
const COIN_SIZE = 14;
/** On a tablet the buttons stop growing, so the row stays a toolbar. */
const BUTTON_MAX_WIDTH = 128;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'center', gap: t.space.md },
    button: {
      flex: 1,
      maxWidth: BUTTON_MAX_WIDTH,
      minHeight: t.size.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      paddingVertical: t.space.sm,
      paddingHorizontal: t.space.xs,
      borderRadius: t.radius.button,
      backgroundColor: t.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.line,
    },
    pressed: { opacity: 0.6 },
    disabled: { opacity: 0.4 },
    cost: { flexDirection: 'row', alignItems: 'center', gap: t.space.xs },
  });

/**
 * The helpers under the board, kit buttons like the top bar's: Undo, Reset and Add
 * bottle, each with its icon, its name and what it costs now (the free undos left, Free, a price
 * with a coin, or Used). Each button reads as one element, such as "Undo, 3 free left".
 */
export function HelperBar({ undo, reset, addBottle }: HelperBarProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.row}>
      <HelperButton icon="undo" name="Undo" model={undo} />
      <HelperButton icon="restart" name="Reset" model={reset} />
      <HelperButton icon="plus" name="Add bottle" model={addBottle} />
    </View>
  );
}

type HelperButtonProps = {
  icon: IconName;
  name: string;
  model: HelperButtonModel;
};

function HelperButton({ icon, name, model }: HelperButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const { trigger } = useFeedback();
  const { disabled } = model;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={model.accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        trigger('tap');
        model.onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Icon name={icon} size={ICON_SIZE} color="text" />
      <Text variant="label" numberOfLines={1}>
        {name}
      </Text>
      <HelperCost badge={model.badge} />
    </Pressable>
  );
}

/** A price in gold after a coin; free uses in the accent colour; Used in grey. */
function HelperCost({ badge }: { badge: HelperBadge }) {
  const styles = useThemedStyles(makeStyles);

  if (badge.isPrice) {
    return (
      <View style={styles.cost}>
        <Coin size={COIN_SIZE} />
        <Text variant="caption" tone="gold">
          {badge.text}
        </Text>
      </View>
    );
  }
  return (
    <Text variant="caption" tone={badge.text === USED_BADGE.text ? 'muted' : 'accent'}>
      {badge.text}
    </Text>
  );
}
