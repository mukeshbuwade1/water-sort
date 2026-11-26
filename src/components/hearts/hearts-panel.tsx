import { HeartsStatusContent } from '@/components/hearts/hearts-status-content';
import { OUT_OF_HEARTS_TITLE, OutOfHeartsContent } from '@/components/hearts/out-of-hearts-content';
import { GamePanel } from '@/components/ui/game-panel';
import { HEARTS_PANEL_TITLE } from '@/game-ui/hearts-model';

/**
 * `status`: opened with at least one heart, to check them (HEARTS). `outOfHearts`: opened with
 * none, on the way to a level (OUT OF HEARTS).
 */
export type HeartsMode = 'outOfHearts' | 'status';

type HeartsPanelProps = {
  visible: boolean;
  /** Chosen when the panel opens; the host keeps it while the panel fades out. */
  mode: HeartsMode;
  /** The close button, Android back, Escape, and OK on the full HEARTS view. */
  onClose: () => void;
  /** OUT OF HEARTS only: after a REFILL, or once a heart is back, start the current level. */
  onContinue: () => void;
};

/**
 * Home's hearts panel. HEARTS shows the hearts, both countdowns and REFILL; OUT OF HEARTS is the
 * next-heart countdown, REFILL, then PLAY once a heart is back.
 */
export function HeartsPanel({ visible, mode, onClose, onContinue }: HeartsPanelProps) {
  const isOutOfHearts = mode === 'outOfHearts';

  return (
    <GamePanel
      visible={visible}
      title={isOutOfHearts ? OUT_OF_HEARTS_TITLE : HEARTS_PANEL_TITLE}
      onClose={onClose}>
      {isOutOfHearts ? (
        <OutOfHeartsContent continueLabel="PLAY" onContinue={onContinue} />
      ) : (
        <HeartsStatusContent onClose={onClose} />
      )}
    </GamePanel>
  );
}
