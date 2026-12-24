import { OUT_OF_HEARTS_TITLE, OutOfHeartsContent } from '@/components/hearts/out-of-hearts-content';
import { KitPopup } from '@/kit/kit-popup';

type HeartsPanelProps = {
  visible: boolean;
  /** The close button, Android back and Escape. */
  onClose: () => void;
  /** After a Refill, or once a heart is back, start the current level. */
  onContinue: () => void;
};

/**
 * Home's Out of hearts popup, in the kit's look, opened by Play with no heart left: the next-heart
 * countdown, Refill, then Play once a heart is back.
 */
export function HeartsPanel({ visible, onClose, onContinue }: HeartsPanelProps) {
  return (
    <KitPopup visible={visible} title={OUT_OF_HEARTS_TITLE} onClose={onClose}>
      <OutOfHeartsContent continueLabel="Play" onContinue={onContinue} />
    </KitPopup>
  );
}
