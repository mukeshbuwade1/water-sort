import { useEffect, useEffectEvent } from 'react';
import { AccessibilityInfo } from 'react-native';

import { playSound } from '@/audio';
import { feedbackAnnouncement } from '@/game-ui/bottle-label';
import { type HapticKind, playHaptic } from '@/game-ui/haptics';
import { type SessionEvent } from '@/game-ui/session';

/**
 * The feedback for a session event, shared by the haptic and the sound so both fire together.
 * Putting a bottle down gives none. A completed bottle's success feedback plays when its pour
 * settles, or at once when the pour was not animated. An undo and an added bottle get the pour
 * feedback, and a reset the selection one.
 */
function feedbackFor(event: SessionEvent): HapticKind | null {
  switch (event.kind) {
    case 'select':
    case 'reset':
      return 'select';
    case 'deselect':
      return null;
    case 'invalid':
      return 'invalid';
    case 'pour':
      return !event.animated && event.completesTarget ? 'complete' : 'pour';
    case 'settled':
      return event.completesTarget ? 'complete' : null;
    case 'undo':
    case 'addBottle':
      return 'pour';
  }
}

/**
 * Plays the haptic, the sound and the screen-reader announcement for each new session event.
 * Haptics follow the current Vibration setting, read when the event arrives, so toggling it
 * mid-level applies to the next event without replaying the last one. The sound plays whatever
 * Vibration is (`playSound` applies the Sound setting itself), and so do announcements.
 */
export function useBoardFeedback(
  lastEvent: SessionEvent | null,
  { vibration }: { vibration: boolean },
): void {
  const playFeedback = useEffectEvent((event: SessionEvent) => {
    const kind = feedbackFor(event);
    if (kind !== null) {
      if (vibration) {
        playHaptic(kind);
      }
      playSound(kind);
    }
    const announcement = feedbackAnnouncement(event);
    if (announcement !== null) {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  });

  useEffect(() => {
    if (lastEvent !== null) {
      playFeedback(lastEvent);
    }
  }, [lastEvent]);
}
