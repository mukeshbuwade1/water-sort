import {
  Coin,
  Icon,
  type IconName,
  Text,
  type Theme,
  useFeedback,
  useTheme,
  useThemedStyles,
} from '@mukeshbuwade1/game-ui';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { type HelperCorner } from '@/game-ui/helper-bar-model';
import { type HelperButtonModel } from '@/game-ui/use-game-helpers';
import { useIsShortScreen } from '@/hooks/use-is-short-screen';

type HelperBarProps = {
  onSettings: () => void;
  undo: HelperButtonModel;
  hint: HelperButtonModel;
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
/** Add bottle's icon in 24-point units: the tube's lip, its body, then the plus. */
const ADD_BOTTLE_PATH =
  'M4.25 2.5h5.5a1.25 1.25 0 0 1 0 2.5h-5.5a1.25 1.25 0 0 1 0-2.5z M4 5v13a3 3 0 0 0 6 0V5 M17.5 9.5v7 M14 13h7';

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
  });

/**
 * The helpers under the board, icon-only: Settings, Reset, Undo, Hint and Add bottle. Each paid helper's
 * corner shows what it costs now: the free undos left, a price after a coin, a play mark when an
 * ad pays for it, or a tick once used. Each button reads as one element to screen readers, such as
 * "Undo, 3 free left". On a short screen the buttons shrink so the board keeps its room.
 */
export function HelperBar({ onSettings, undo, hint, reset, addBottle }: HelperBarProps) {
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
        glyph={<IconGlyph name="hint" size={size.icon} />}
        model={hint}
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

/**
 * An empty tube with the board's ring lip, and a plus beside it: a 24-point line drawing in the
 * kit icons' style, so it sits evenly with Undo and Reset. Decorative, like the kit's `Icon`.
 */
function AddBottleGlyph({ size }: { size: number }) {
  const { colors } = useTheme();

  return (
    <View aria-hidden>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors.text}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round">
        <Path d={ADD_BOTTLE_PATH} />
      </Svg>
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
