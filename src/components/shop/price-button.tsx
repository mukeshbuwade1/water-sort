import { Button, type ButtonVariant } from '@mukeshbuwade1/game-ui';

import { type PriceButtonTone, type PriceButtonView } from '@/game-ui/shop-model';

const VARIANT_BY_TONE = {
  ready: 'primary',
  pending: 'ghost',
  off: 'ghost',
} as const satisfies Readonly<Record<PriceButtonTone, ButtonVariant>>;

type PriceButtonProps = {
  button: PriceButtonView;
  onPress: () => void;
};

/**
 * A Shop price button, the kit's Button: the game colour to buy, and the plain text button while
 * Google Play holds the purchase or while the price loads or is unavailable (dimmed, as it is
 * disabled then), which reads the same on the tinted Best value card as on the others. The label is the store's own price. The kit's Button reads its label as its
 * name, so what the press does ("Buy 500 coins for ₹99") is read as its hint.
 */
export function PriceButton({ button, onPress }: PriceButtonProps) {
  return (
    <Button
      variant={VARIANT_BY_TONE[button.tone]}
      label={button.label}
      accessibilityHint={button.accessibilityLabel}
      disabled={button.disabled}
      onPress={onPress}
    />
  );
}
