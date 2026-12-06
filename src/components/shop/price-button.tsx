import { PillButton } from '@/components/ui/pill-button';
import { type PriceButtonTone, type PriceButtonView } from '@/game-ui/shop-model';

const VARIANT_BY_TONE = {
  ready: 'green',
  pending: 'gold',
  off: 'muted',
} as const satisfies Readonly<Record<PriceButtonTone, 'green' | 'gold' | 'muted'>>;

type PriceButtonProps = {
  button: PriceButtonView;
  onPress: () => void;
};

/**
 * A Shop price button: jelly mint to buy, gold while Google Play holds the purchase, and a quiet
 * outline while the price loads or the product is unavailable, so it never looks tappable then.
 */
export function PriceButton({ button, onPress }: PriceButtonProps) {
  return (
    <PillButton
      variant={VARIANT_BY_TONE[button.tone]}
      size="md"
      fitLabel
      label={button.label}
      accessibilityLabel={button.accessibilityLabel}
      disabled={button.disabled}
      onPress={onPress}
    />
  );
}
