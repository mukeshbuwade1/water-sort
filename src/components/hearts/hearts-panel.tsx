import { HeartsStatusContent } from '@/components/hearts/hearts-status-content';
import { OUT_OF_HEARTS_TITLE, OutOfHeartsContent } from '@/components/hearts/out-of-hearts-content';
import { HEARTS_PANEL_TITLE } from '@/game-ui/hearts-model';
import { KitPopup } from '@/kit/kit-popup';

/**
 * `status`: opened with at least one heart, to check them (Hearts). `outOfHearts`: opened with
 * none, on the way to a level (Out of hearts).
 */
export type HeartsMode = 'outOfHearts' | 'status';

type HeartsPanelProps = {
  visible: boolean;
  /** Chosen when the panel opens; the host keeps it while the panel fades out. */
  mode: HeartsMode;
  /** The close button, Android back, Escape, and OK on the full Hearts view. */
  onClose: () => void;
  /** Out of hearts only: after a Refill, or once a heart is back, start the current level. */
  onContinue: () => void;
};

/**
 * Home's hearts popup, in the kit's look. Hearts shows the hearts, both countdowns and Refill; Out
 * of hearts is the next-heart countdown, Refill, then Play once a heart is back.
 */
export function HeartsPanel({ visible, mode, onClose, onContinue }: HeartsPanelProps) {
  const isOutOfHearts = mode === 'outOfHearts';

  return (
    <KitPopup
      visible={visible}
      title={isOutOfHearts ? OUT_OF_HEARTS_TITLE : HEARTS_PANEL_TITLE}
      onClose={onClose}>
      {isOutOfHearts ? (
        <OutOfHeartsContent continueLabel="Play" onContinue={onContinue} />
      ) : (
        <HeartsStatusContent onClose={onClose} />
      )}
    </KitPopup>
  );
}
