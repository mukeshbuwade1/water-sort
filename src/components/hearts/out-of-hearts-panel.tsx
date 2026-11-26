import { OUT_OF_HEARTS_TITLE, OutOfHeartsContent } from '@/components/hearts/out-of-hearts-content';
import { GamePanel } from '@/components/ui/game-panel';

type OutOfHeartsPanelProps = {
  visible: boolean;
  /** The close button, Android back and Escape. */
  onClose: () => void;
  /** After a REFILL, or once a heart is back: start the current level. */
  onContinue: () => void;
};

/** Home's OUT OF HEARTS panel: the next-heart countdown, REFILL, then PLAY once a heart is back. */
export function OutOfHeartsPanel({ visible, onClose, onContinue }: OutOfHeartsPanelProps) {
  return (
    <GamePanel visible={visible} title={OUT_OF_HEARTS_TITLE} onClose={onClose}>
      <OutOfHeartsContent continueLabel="PLAY" onContinue={onContinue} />
    </GamePanel>
  );
}
