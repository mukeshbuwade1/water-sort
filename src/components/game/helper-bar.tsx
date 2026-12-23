import {
  Coin,
  Icon,
  type IconName,
  Text,
  type Theme,
  useFeedback,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { type HelperCorner } from '@/game-ui/helper-bar-model';
import { type HelperButtonModel } from '@/game-ui/use-game-helpers';
import { useIsShortScreen } from '@/hooks/use-is-short-screen';

type HelperBarProps = {
  onSettings: () => void;
  undo: HelperButtonModel;
  reset: HelperButtonModel;
  addBottle: HelperButtonModel;
};

/** Button height and icon size, normally and on a short screen. */
const SIZES = {
  regular: { height: 56, icon: 28 },
  short: { height: 46, icon: 24 },
} as const;
/** On a tablet the buttons stop growing, so the row stays a toolbar. */
const BUTTON_MAX_WIDTH = 88;
const CORNER_SIZE = 20;
/** How far a corner badge sits outside the button's top-right corner. */
const CORNER_OFFSET = -6;
const CORNER_ICON_SIZE = 12;
const CORNER_COIN_SIZE = 12;

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    // Room above the buttons for the corner badges, which sit half outside.
    row: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: t.space.md,
      paddingTop: -CORNER_OFFSET,
    },
    button: {
      flex: 1,
      maxWidth: BUTTON_MAX_WIDTH,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: t.radius.button,
      backgroundColor: t.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: t.colors.line,
    },
    pressed: { opacity: 0.6 },
    disabled: { opacity: 0.4 },
    corner: {
      position: 'absolute',
      top: CORNER_OFFSET,
      right: CORNER_OFFSET,
      minWidth: CORNER_SIZE,
      height: CORNER_SIZE,
      borderRadius: CORNER_SIZE / 2,
      paddingHorizontal: t.space.xs,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      borderWidth: 2,
      borderColor: t.colors.canvas,
    },
    count: { backgroundColor: t.colors.accent },
    price: { backgroundColor: t.colors.sunken },
    // A light square with a play mark, the usual "watch an ad" sign.
    ad: { backgroundColor: t.colors.text, borderRadius: t.radius.chip / 1.5 },
    used: { backgroundColor: t.colors.sunken },
    bottleGlyph: { flexDirection: 'row', alignItems: 'center', gap: 1 },
    tube: {
      borderWidth: 2.5,
      borderTopWidth: 0,
      borderColor: t.colors.text,
      borderBottomLeftRadius: 6,
      borderBottomRightRadius: 6,
    },
  });

/**
 * The helpers under the board, icon-only: Settings, Reset, Undo and Add bottle. Each paid helper's
 * corner shows what it costs now: the free undos left, a price after a coin, a play mark when an
 * ad pays for it, or a tick once used. Each button reads as one element to screen readers, such as
 * "Undo, 3 free left". On a short screen the buttons shrink so the board keeps its room.
 */
export function HelperBar({ onSettings, undo, reset, addBottle }: HelperBarProps) {
  const styles = useThemedStyles(makeStyles);
  const size = SIZES[useIsShortScreen() ? 'short' : 'regular'];

  return (
    <View style={styles.row}>
      <HelperButton
        height={size.height}
        glyph={<IconGlyph name="settings" size={size.icon} />}
        model={{
          corner: null,
          accessibilityLabel: 'Settings',
          disabled: false,
          onPress: onSettings,
        }}
      />
      <HelperButton
        height={size.height}
        glyph={<IconGlyph name="restart" size={size.icon} />}
        model={reset}
      />
      <HelperButton
        height={size.height}
        glyph={<IconGlyph name="undo" size={size.icon} />}
        model={undo}
      />
      <HelperButton
        height={size.height}
        glyph={<AddBottleGlyph size={size.icon} />}
        model={addBottle}
      />
    </View>
  );
}

function IconGlyph({ name, size }: { name: IconName; size: number }) {
  return <Icon name={name} size={size} color="text" />;
}

/** A plus beside a small open tube, drawn to the icon size. */
function AddBottleGlyph({ size }: { size: number }) {
  const styles = useThemedStyles(makeStyles);
  const tube = { width: size * 0.38, height: size * 0.82 };

  return (
    <View style={styles.bottleGlyph}>
      <Icon name="plus" size={size * 0.6} color="text" />
      <View style={[styles.tube, tube]} />
    </View>
  );
}

type HelperButtonProps = {
  height: number;
  glyph: ReactNode;
  model: HelperButtonModel;
};

function HelperButton({ height, glyph, model }: HelperButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const { trigger } = useFeedback();
  const { corner, accessibilityLabel, disabled, onPress } = model;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        trigger('tap');
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { height },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      {glyph}
      {corner === null ? null : <CornerBadge corner={corner} />}
    </Pressable>
  );
}

/** The corner badge: decorative, since the button's label already says what it costs. */
function CornerBadge({ corner }: { corner: HelperCorner }) {
  const styles = useThemedStyles(makeStyles);

  switch (corner.kind) {
    case 'count':
      return (
        <View style={[styles.corner, styles.count]}>
          <Text variant="caption" tone="onAccent">
            {corner.text}
          </Text>
        </View>
      );
    case 'price':
      return (
        <View style={[styles.corner, styles.price]}>
          <Coin size={CORNER_COIN_SIZE} />
          <Text variant="caption" tone="gold">
            {corner.text}
          </Text>
        </View>
      );
    case 'ad':
      return (
        <View style={[styles.corner, styles.ad]}>
          <Icon name="play" size={CORNER_ICON_SIZE} color="accent" filled />
        </View>
      );
    case 'used':
      return (
        <View style={[styles.corner, styles.used]}>
          <Icon name="check" size={CORNER_ICON_SIZE} color="textMuted" />
        </View>
      );
  }
}
