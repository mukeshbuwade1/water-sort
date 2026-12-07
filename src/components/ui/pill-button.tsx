import { LinearGradient } from 'expo-linear-gradient';
import { type Ref } from 'react';
import { Pressable, type PressableInstance, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { playSound } from '@/audio';
import { GameIcon, type IconName } from '@/components/ui/game-icon';
import { GameText } from '@/components/ui/game-text';
import {
  GameColors,
  Gradients,
  Opacity,
  Radius,
  Shadows,
  ShopColors,
  Spacing,
} from '@/constants/theme';
import { usePressScale } from '@/hooks/use-press-scale';

type PillButtonProps = {
  label: string;
  onPress: () => void;
  accessibilityLabel: string;
  /**
   * `gold` marks something waiting (a pending purchase); `muted` is a quiet, clearly unavailable
   * button. Those two keep their look when disabled; the others dim.
   */
  variant?: PillVariant;
  /** Glyph shown left of the label. */
  icon?: IconName;
  /** Height: `md` 52, `lg` 72. */
  size?: 'md' | 'lg';
  disabled?: boolean;
  /** Shrinks a label that does not fit (down to 60%) instead of cutting it off. */
  fitLabel?: boolean;
  /** The pressable, so a screen can move focus to the button. */
  ref?: Ref<PressableInstance>;
};

type PillVariant = 'green' | 'red' | 'violet' | 'gold' | 'muted';

const MUTED_FACE = [ShopColors.mutedFace, ShopColors.mutedFace] as const;
const FACE_COLORS: Readonly<Record<PillVariant, readonly [string, string]>> = {
  green: Gradients.green,
  red: Gradients.red,
  violet: Gradients.violet,
  gold: Gradients.gold,
  muted: MUTED_FACE,
};
/** Variants that keep their look when disabled, because the look already says it. */
const UNDIMMED: ReadonlySet<PillVariant> = new Set(['gold', 'muted']);

/** Height of the darker 3D lip under the gradient face. */
const LIP_HEIGHT = 4;
const ICON_SIZE = { md: 22, lg: 30 } as const;
const FIT_LABEL_MIN_FONT_SCALE = 0.6;

/**
 * Chunky gradient pill button with a darker bottom lip, for primary game actions. Every press plays
 * the tap sound, right after `onPress`.
 */
export function PillButton({
  label,
  onPress,
  accessibilityLabel,
  variant = 'green',
  icon,
  size = 'md',
  disabled = false,
  fitLabel = false,
  ref,
}: PillButtonProps) {
  const { animatedStyle, onPressIn, onPressOut } = usePressScale();
  const isLarge = size === 'lg';
  const look = pillLook(variant);
  const isDimmed = disabled && !UNDIMMED.has(variant);
  const labelStyle = look.label;

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        onPress();
        playSound('tap');
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[
        isLarge ? styles.pressableLg : styles.pressableMd,
        isDimmed ? styles.disabled : null,
      ]}>
      <Animated.View style={[styles.edge, look.edge, animatedStyle]}>
        <LinearGradient colors={FACE_COLORS[variant]} style={[styles.face, look.face]}>
          {icon ? <GameIcon name={icon} size={ICON_SIZE[size]} color={GameColors.white} /> : null}
          {fitLabel ? (
            <GameText
              variant={isLarge ? 'heading' : 'body'}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={FIT_LABEL_MIN_FONT_SCALE}
              style={labelStyle}>
              {label}
            </GameText>
          ) : (
            <GameText variant={isLarge ? 'heading' : 'body'} numberOfLines={1} style={labelStyle}>
              {label}
            </GameText>
          )}
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

/** The edge, extra face and label styles of a variant. */
function pillLook(variant: PillVariant) {
  const isMuted = variant === 'muted';
  return {
    edge: {
      green: styles.edgeGreen,
      red: styles.edgeRed,
      violet: styles.edgeViolet,
      gold: styles.edgeGold,
      muted: styles.edgeMuted,
    }[variant],
    face: isMuted ? styles.faceMuted : null,
    label: isMuted ? styles.labelMuted : null,
  };
}

const styles = StyleSheet.create({
  pressableMd: {
    height: 52,
    minWidth: 120,
  },
  pressableLg: {
    height: 72,
    minWidth: 220,
  },
  disabled: {
    opacity: Opacity.disabled,
  },
  edge: {
    flex: 1,
    paddingBottom: LIP_HEIGHT,
    borderRadius: Radius.pill,
    boxShadow: Shadows.raised,
  },
  edgeGreen: {
    backgroundColor: GameColors.greenEdge,
  },
  edgeRed: {
    backgroundColor: GameColors.redEdge,
  },
  edgeViolet: {
    backgroundColor: GameColors.violetEdge,
  },
  edgeGold: {
    backgroundColor: ShopColors.goldEdge,
  },
  edgeMuted: {
    paddingBottom: 0,
    backgroundColor: GameColors.clear,
    boxShadow: [],
  },
  faceMuted: {
    borderWidth: 2,
    borderColor: ShopColors.mutedBorder,
  },
  labelMuted: {
    color: ShopColors.mutedText,
    textShadowColor: GameColors.clear,
  },
  face: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.pill,
  },
});
